import type {
  BulkStaffRowPayload,
  BulkStudentRowPayload,
} from '../types/onboardingTypes';

/**
 * Lightweight RFC-4180 CSV parser (handles quoted commas, escaped quotes, CRLF/LF).
 */
export function parseCsvText(rawText: string): Array<Record<string, string>> {
  const text = rawText.replace(/^\uFEFF/, '').trim();
  if (!text) return [];

  const matrix: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      matrix.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      matrix.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    matrix.push(row);
  }

  if (matrix.length < 2) return [];

  const headers = matrix[0]!.map((h) => h.trim().toLowerCase().replace(/[\s_-]+/g, ''));
  const records: Array<Record<string, string>> = [];

  for (let r = 1; r < matrix.length; r++) {
    const cols = matrix[r]!;
    if (cols.every((c) => c.trim() === '')) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (key) obj[key] = (cols[c] ?? '').trim();
    }
    records.push(obj);
  }

  return records;
}

function toBool(val: string | undefined, defaultVal: boolean): boolean {
  if (!val) return defaultVal;
  const v = val.toLowerCase();
  if (v === 'true' || v === 'yes' || v === '1') return true;
  if (v === 'false' || v === 'no' || v === '0') return false;
  return defaultVal;
}

export function mapCsvToStaffRows(records: Array<Record<string, string>>): {
  validRows: BulkStaffRowPayload[];
  parseErrors: string[];
} {
  const validRows: BulkStaffRowPayload[] = [];
  const parseErrors: string[] = [];

  records.forEach((rec, idx) => {
    const rowNum = idx + 2; // 1-indexed including header row
    const employeeCode = rec.employeecode || rec.code || rec.empcode || '';
    const fullName = rec.fullname || rec.name || '';
    const email = (rec.email || rec.workemail || '').toLowerCase();
    const designation = rec.designation || rec.title || 'Teacher';
    const rawRole = (rec.primaryrole || rec.role || 'SUBJECT_TEACHER').toUpperCase();
    const primaryRole: BulkStaffRowPayload['primaryRole'] =
      rawRole === 'SCHOOL_ADMIN' || rawRole === 'CLASS_TEACHER' || rawRole === 'SUBJECT_TEACHER'
        ? rawRole
        : 'SUBJECT_TEACHER';

    if (!employeeCode || !fullName || !email) {
      parseErrors.push(`Row ${rowNum}: Missing required employeeCode, fullName, or email.`);
      return;
    }

    const secondaryRaw = (rec.secondaryroles || '')
      .split(/[;|]/)
      .map((s) => s.trim().toUpperCase())
      .filter(
        (s): s is 'SCHOOL_ADMIN' | 'CLASS_TEACHER' | 'SUBJECT_TEACHER' =>
          s === 'SCHOOL_ADMIN' || s === 'CLASS_TEACHER' || s === 'SUBJECT_TEACHER',
      );

    validRows.push({
      employeeCode,
      fullName,
      email,
      phone: rec.phone || undefined,
      designation,
      primaryRole,
      secondaryRoles: secondaryRaw,
      qualification: rec.qualification || undefined,
      createLoginAccount: toBool(rec.createloginaccount, true),
      initialPassword:
        rec.initialpassword && rec.initialpassword.length >= 8 ? rec.initialpassword : undefined,
    });
  });

  return { validRows, parseErrors };
}

export function mapCsvToStudentRows(records: Array<Record<string, string>>): {
  validRows: BulkStudentRowPayload[];
  parseErrors: string[];
} {
  const validRows: BulkStudentRowPayload[] = [];
  const parseErrors: string[] = [];

  records.forEach((rec, idx) => {
    const rowNum = idx + 2;
    const admissionNumber = rec.admissionnumber || rec.admno || rec.admissionno || '';
    const fullName = rec.fullname || rec.studentname || rec.name || '';
    const parentName = rec.parentname || rec.guardianname || '';
    const parentPhone = rec.parentphone || rec.phone || '';

    if (!admissionNumber || !fullName || !parentName || !parentPhone) {
      parseErrors.push(
        `Row ${rowNum}: Missing required admissionNumber, fullName, parentName, or parentPhone.`,
      );
      return;
    }

    const rawGender = (rec.gender || '').toLowerCase();
    const gender: BulkStudentRowPayload['gender'] =
      rawGender === 'male' || rawGender === 'female' || rawGender === 'other'
        ? rawGender
        : undefined;

    const parentEmail = (rec.parentemail || '').toLowerCase() || undefined;
    const studentEmail = (rec.studentemail || '').toLowerCase() || undefined;
    const createParentLogin = Boolean(parentEmail) && toBool(rec.createparentlogin, true);
    const createStudentLogin = Boolean(studentEmail) && toBool(rec.createstudentlogin, false);

    validRows.push({
      admissionNumber,
      rollNumber: rec.rollnumber || rec.rollno || undefined,
      fullName,
      className: rec.classname || rec.class || undefined,
      dateOfBirth: rec.dateofbirth || rec.dob || undefined,
      gender,
      bloodGroup: rec.bloodgroup || undefined,
      parentName,
      parentPhone,
      parentEmail,
      studentEmail,
      address: rec.address || undefined,
      createParentLogin,
      createStudentLogin,
      parentPassword:
        rec.parentpassword && rec.parentpassword.length >= 8 ? rec.parentpassword : undefined,
      studentPassword:
        rec.studentpassword && rec.studentpassword.length >= 8 ? rec.studentpassword : undefined,
    });
  });

  return { validRows, parseErrors };
}

export const STAFF_CSV_TEMPLATE = [
  'employeeCode,fullName,email,phone,designation,primaryRole,secondaryRoles,qualification,createLoginAccount',
  'EMP-101,Meena Krishnan,meena@school.edu.in,+919876543210,Senior Maths Teacher,CLASS_TEACHER,SUBJECT_TEACHER,M.Sc B.Ed,true',
  'EMP-102,Karthik R,karthik@school.edu.in,+919876543211,Physics Lecturer,SUBJECT_TEACHER,,M.Sc Physics,true',
].join('\n');

export const STUDENTS_CSV_TEMPLATE = [
  'admissionNumber,rollNumber,fullName,className,gender,bloodGroup,parentName,parentPhone,parentEmail,studentEmail,createParentLogin,createStudentLogin',
  'ADM-2026-001,10A-01,Arjun Kumar,10-A,male,O+,Ramesh Kumar,+919876543210,ramesh@example.com,arjun.student@school.edu.in,true,true',
  'ADM-2026-002,10A-02,Divya Sharma,10-A,female,B+,Suresh Sharma,+919876543211,suresh@example.com,,true,false',
].join('\n');

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
