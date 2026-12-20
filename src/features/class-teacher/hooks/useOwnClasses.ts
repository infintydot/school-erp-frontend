import { useAuth } from '@/app/providers/AuthContext';
import { useClasses } from '@/features/school-admin/hooks/useSchoolAdmin';

/** The classes this person is the class teacher of. The server allows messages and ratings only there. */
export function useOwnClasses() {
  const { user } = useAuth();
  const classes = useClasses();
  const own = (classes.data ?? []).filter((c) => c.id === user?.assignedClassId || (Boolean(user?.staffId) && c.classTeacherStaffId === user?.staffId));
  return { own, isLoading: classes.isLoading, isSuccess: classes.isSuccess };
}
