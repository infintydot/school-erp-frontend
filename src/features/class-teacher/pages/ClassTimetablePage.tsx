import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { TimetableManager } from '@/features/school-admin/components/TimetableManager';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { PageHeader } from '@/shared/components/ui/DataDisplay';

export function ClassTimetablePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        title={user?.assignedClassName ? `Class Timetable — ${user.assignedClassName}` : 'My Class Timetable'}
        subtitle="Create, update, and organize weekly subject periods for your assigned class."
        badge={
          <Badge tone={user?.assignedClassName ? 'emerald' : 'amber'}>
            <ShieldCheck className="h-3 w-3" />{' '}
            {user?.assignedClassName ? `In-Charge: ${user.assignedClassName}` : 'Class Teacher Access'}
          </Badge>
        }
      />
      {!user?.assignedClassId ? (
        <AlertBanner
          variant="warning"
          title="No Class Assigned Yet"
          message="Your School Admin or Academic Coordinator needs to assign you to a class before your dedicated timetable is locked in."
        />
      ) : null}
      <TimetableManager
        defaultClassId={user?.assignedClassId ?? null}
        lockToClassId={user?.assignedClassId ?? null}
      />
    </div>
  );
}
