import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AttendanceSheetCard } from '@/shared/components/AttendanceSheetCard';

export function ClassAttendancePage() {
  const { classId = '' } = useParams();
  return (
    <div className="space-y-6">
      <Link to="/subject-teacher" className="inline-flex items-center gap-1.5 text-sm text-brand-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> My classes
      </Link>
      <AttendanceSheetCard key={classId} classId={classId} />
    </div>
  );
}
