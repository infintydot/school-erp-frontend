import { Award, BookOpen } from 'lucide-react';
import { useTenant } from '@/app/providers/TenantContext';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { formatDateShort } from '@/shared/lib/formatters';
import { useStudentBadges, useStudentLibrary } from '../hooks/useStudent';

export function StudentLibraryPage() {
  const { hasFeature } = useTenant();
  const badges = useStudentBadges(hasFeature('gamification'));
  const library = useStudentLibrary(hasFeature('digital_library'));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Achievements & Digital Library"
        subtitle="Earn punctual & homework star badges and track your borrowed school library books."
      />

      {hasFeature('gamification') ? (
        <Card>
          <CardHeader title="Earned Gamification Badges" action={<Award className="h-4 w-4 text-amber-500" />} />
          <CardContent>
            {badges.isLoading ? (
              <SkeletonBlock className="h-20" />
            ) : (badges.data ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">Complete homework on time to unlock your first badge.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(badges.data ?? []).map((b) => (
                  <div key={b.id} className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5">
                    <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
                      <Award className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{b.name}</p>
                      <p className="text-xs text-slate-600">{b.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {hasFeature('digital_library') ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader title="My Borrowed Books" action={<BookOpen className="h-4 w-4 text-teal-700" />} />
            <CardContent className="divide-y divide-slate-100 p-0">
              {(library.data?.borrowedBooks ?? []).length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">No books currently borrowed.</p>
              ) : (
                (library.data?.borrowedBooks ?? []).map((book) => (
                  <div key={book.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{book.title}</p>
                      <p className="text-xs text-slate-500">{book.author}</p>
                    </div>
                    <Badge tone={book.isOverdue ? 'rose' : 'teal'}>
                      Due {formatDateShort(book.dueDate)}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader title="School Library Catalog" />
            <CardContent className="divide-y divide-slate-100 p-0">
              {(library.data?.catalog ?? []).length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">Library catalog is empty.</p>
              ) : (
                (library.data?.catalog ?? []).map((item) => (
                  <div key={item.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">
                        {item.author} • {item.category}
                      </p>
                    </div>
                    <Badge tone={item.availableCopies > 0 ? 'emerald' : 'slate'}>
                      {item.availableCopies} available
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
