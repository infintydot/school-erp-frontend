import { useAuth } from '@/app/providers/AuthContext';
import { TimetableEditor } from '@/features/school-admin/components/TimetableEditor';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader } from '@/shared/components/ui/DataDisplay';

export function ClassTimetablePage() {
  const { user } = useAuth();
  const title = user?.assignedClassName ? `Timetable for ${user.assignedClassName}` : 'Class timetable';
  if (user?.assignedClassId) return <TimetableEditor classId={user.assignedClassId} title={title} />;
  return (
    <div className="space-y-5">
      <PageHeader title={title} />
      <AlertBanner
        variant="warning"
        title="No class assigned yet"
        message="Your school admin or academic coordinator needs to assign you to a class before you can edit its timetable."
      />
    </div>
  );
}
