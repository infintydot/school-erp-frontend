import { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';
import { useBulkImportStaff, useBulkImportStudents } from '../hooks/useOnboarding';
import type {
  BulkStaffImportResult,
  BulkStaffRowPayload,
  BulkStudentRowPayload,
  BulkStudentsImportResult,
} from '../types/onboardingTypes';
import {
  downloadCsvFile,
  mapCsvToStaffRows,
  mapCsvToStudentRows,
  parseCsvText,
  STAFF_CSV_TEMPLATE,
  STUDENTS_CSV_TEMPLATE,
} from '../utils/csvParser';

export function CsvBulkImportModal({
  open,
  onOpenChange,
  defaultTab = 'students',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: 'students' | 'staff';
}) {
  const { toast } = useToast();
  const importStaff = useBulkImportStaff();
  const importStudents = useBulkImportStudents();

  const [mode, setMode] = useState<'students' | 'staff'>(defaultTab);
  const [fileName, setFileName] = useState<string | null>(null);
  const [staffRows, setStaffRows] = useState<BulkStaffRowPayload[]>([]);
  const [studentRows, setStudentRows] = useState<BulkStudentRowPayload[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [submitErr, setSubmitErr] = useState<string | null>(null);
  const [staffResult, setStaffResult] = useState<BulkStaffImportResult | null>(null);
  const [studentResult, setStudentResult] = useState<BulkStudentsImportResult | null>(null);

  const resetState = (nextMode: 'students' | 'staff') => {
    setMode(nextMode);
    setFileName(null);
    setStaffRows([]);
    setStudentRows([]);
    setParseErrors([]);
    setSubmitErr(null);
    setStaffResult(null);
    setStudentResult(null);
  };

  const handleFileSelect = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setSubmitErr(null);
    setStaffResult(null);
    setStudentResult(null);

    const text = await file.text();
    const records = parseCsvText(text);
    if (records.length === 0) {
      setParseErrors(['CSV file is empty or missing a header row.']);
      setStaffRows([]);
      setStudentRows([]);
      return;
    }

    if (mode === 'staff') {
      const mapped = mapCsvToStaffRows(records);
      setStaffRows(mapped.validRows);
      setStudentRows([]);
      setParseErrors(mapped.parseErrors);
    } else {
      const mapped = mapCsvToStudentRows(records);
      setStudentRows(mapped.validRows);
      setStaffRows([]);
      setParseErrors(mapped.parseErrors);
    }
  };

  const handleImport = async () => {
    setSubmitErr(null);
    try {
      if (mode === 'staff') {
        const res = await importStaff.mutateAsync(staffRows);
        setStaffResult(res);
        toast({
          title: 'Staff CSV Imported',
          description: `${res.createdCount} of ${res.total} staff accounts provisioned.`,
          variant: res.failedCount > 0 ? 'warning' : 'success',
        });
      } else {
        const res = await importStudents.mutateAsync(studentRows);
        setStudentResult(res);
        toast({
          title: 'Students CSV Imported',
          description: `${res.createdCount} of ${res.total} students admitted.`,
          variant: res.failedCount > 0 ? 'warning' : 'success',
        });
      }
    } catch (err) {
      setSubmitErr(getSafeErrorMessage(err));
    }
  };

  const handleDownloadCredentials = () => {
    if (staffResult) {
      const lines = [
        'rowNumber,employeeCode,fullName,email,temporaryPassword',
        ...staffResult.created.map(
          (r) =>
            `${r.rowNumber},"${r.employeeCode}","${r.fullName}","${r.email}","${r.temporaryPassword ?? ''}"`,
        ),
      ];
      downloadCsvFile('staff-credentials.csv', lines.join('\n'));
    } else if (studentResult) {
      const lines = ['rowNumber,admissionNumber,fullName,role,email,temporaryPassword'];
      for (const item of studentResult.created) {
        if (item.credentials.length === 0) {
          lines.push(`${item.rowNumber},"${item.admissionNumber}","${item.fullName}",,,`);
        } else {
          for (const cred of item.credentials) {
            lines.push(
              `${item.rowNumber},"${item.admissionNumber}","${item.fullName}","${cred.role}","${cred.email}","${cred.temporaryPassword}"`,
            );
          }
        }
      }
      downloadCsvFile('student-parent-credentials.csv', lines.join('\n'));
    }
  };

  const readyCount = mode === 'staff' ? staffRows.length : studentRows.length;
  const activeResult = mode === 'staff' ? staffResult : studentResult;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Bulk Import via CSV"
      description="Upload hundreds of students or staff in seconds with automatic login provisioning."
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => resetState('students')}
            className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'students' ? 'bg-white text-teal-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Import Students &amp; Parents
          </button>
          <button
            type="button"
            onClick={() => resetState('staff')}
            className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'staff' ? 'bg-white text-teal-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Import Staff &amp; Teachers
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <FileSpreadsheet className="h-4 w-4 text-teal-700" />
            <span>
              Step 1: Download the sample{' '}
              <strong>{mode === 'staff' ? 'Staff' : 'Students'}</strong> CSV template.
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              downloadCsvFile(
                mode === 'staff' ? 'staff-import-template.csv' : 'students-import-template.csv',
                mode === 'staff' ? STAFF_CSV_TEMPLATE : STUDENTS_CSV_TEMPLATE,
              )
            }
          >
            <Download className="h-3.5 w-3.5" /> Download Template
          </Button>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-teal-300 bg-teal-50/30 p-6 text-center transition hover:bg-teal-50/60">
          <Upload className="h-6 w-6 text-teal-700" />
          <span className="text-sm font-semibold text-teal-950">
            {fileName ? `Selected: ${fileName}` : `Click to choose a ${mode} .csv file`}
          </span>
          <span className="text-xs text-slate-500">
            Supports up to {mode === 'staff' ? '200 staff' : '300 students'} per upload. Classes
            like &quot;10-A&quot; auto-match existing class sections.
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => void handleFileSelect(e.target.files?.[0])}
          />
        </label>

        {submitErr ? <AlertBanner variant="error" message={submitErr} /> : null}

        {parseErrors.length > 0 ? (
          <AlertBanner
            variant="warning"
            title={`${parseErrors.length} row(s) skipped during parsing`}
            message={parseErrors.slice(0, 3).join(' ')}
          />
        ) : null}

        {readyCount > 0 && !activeResult ? (
          <div className="space-y-2 rounded-xl border border-slate-200 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">
                Preview ({readyCount} valid rows ready to import)
              </span>
              <Badge tone="teal">Validated</Badge>
            </div>
            <div className="max-h-40 overflow-y-auto divide-y divide-slate-100">
              {mode === 'staff'
                ? staffRows.slice(0, 8).map((r, i) => (
                    <div key={i} className="flex justify-between py-1.5 text-slate-600">
                      <span>
                        <strong className="text-slate-900">{r.fullName}</strong> ({r.employeeCode})
                      </span>
                      <span className="font-mono">{r.email}</span>
                    </div>
                  ))
                : studentRows.slice(0, 8).map((r, i) => (
                    <div key={i} className="flex justify-between py-1.5 text-slate-600">
                      <span>
                        <strong className="text-slate-900">{r.fullName}</strong> ({r.admissionNumber})
                      </span>
                      <span>
                        {r.className || 'Unassigned'} • {r.parentName}
                      </span>
                    </div>
                  ))}
            </div>
            <Button
              className="mt-2 w-full"
              isLoading={importStaff.isPending || importStudents.isPending}
              onClick={() => void handleImport()}
            >
              Import {readyCount} {mode === 'staff' ? 'Staff Members' : 'Students'} Now
            </Button>
          </div>
        ) : null}

        {activeResult ? (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Imported {activeResult.createdCount} of {activeResult.total} rows
              </span>
              {activeResult.createdCount > 0 ? (
                <Button size="sm" variant="outline" onClick={handleDownloadCredentials}>
                  <Download className="h-3.5 w-3.5" /> Download Credentials CSV
                </Button>
              ) : null}
            </div>
            {activeResult.errors.length > 0 ? (
              <div className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-rose-200 bg-white p-2.5 text-rose-700">
                {activeResult.errors.map((e, i) => (
                  <p key={i}>
                    Row {e.rowNumber} ({e.identifier}): {e.message}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
