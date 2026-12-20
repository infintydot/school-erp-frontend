import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { AttendanceSheetCard } from '@/shared/components/AttendanceSheetCard';
import { CoverLessonsCard } from '@/shared/components/CoverLessonsCard';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { useTeachingDay } from '@/shared/lib/teaching';

export function AttendancePage() {
  const { user } = useAuth();
  const day = useTeachingDay();
  // Set while the teacher takes attendance for a class they cover today.
  const [coverClassId, setCoverClassId] = useState<string | null>(null);
  const classId = coverClassId ?? user?.assignedClassId;

  return (
    <div className="space-y-6">
      {coverClassId && user?.assignedClassId ? (
        <Button variant="outline" onClick={() => setCoverClassId(null)}>
          Back to my class
        </Button>
      ) : null}
      {classId ? (
        <AttendanceSheetCard key={classId} classId={classId} />
      ) : (
        <AlertBanner variant="info" message="You are not the class teacher of any class yet." />
      )}
      {day.data ? (
        <div className="sm:mx-auto sm:max-w-2xl">
          <CoverLessonsCard
            today={day.data.today}
            upcoming={day.data.upcomingCovers}
            onTakeAttendance={(period) => setCoverClassId(period.classId)}
          />
        </div>
      ) : null}
    </div>
  );
}
