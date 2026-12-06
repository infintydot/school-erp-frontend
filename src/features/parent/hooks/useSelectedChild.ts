import { useSearchParams } from 'react-router-dom';
import { useParentChildren } from './useParent';

export function useSelectedChild() {
  const [searchParams, setSearchParams] = useSearchParams();
  const childrenQuery = useParentChildren();
  const list = childrenQuery.data ?? [];

  const paramId = searchParams.get('child');
  const validParam = list.find((c) => c.studentId === paramId)?.studentId;
  const selectedChildId = validParam ?? list[0]?.studentId ?? null;

  const setSelectedChildId = (studentId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('child', studentId);
    setSearchParams(next, { replace: true });
  };

  return {
    childrenQuery,
    childrenList: list,
    selectedChildId,
    setSelectedChildId,
  };
}
