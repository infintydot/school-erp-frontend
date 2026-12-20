import { useState } from 'react';
import { Award } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useTenant } from '@/app/providers/TenantContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Input } from '@/shared/components/ui/FormControls';
import { Chip } from '@/shared/components/ui/Kit';
import { formatDateShort } from '@/shared/lib/formatters';
import { useStudentBadges, useStudentLibrary } from '../hooks/useStudent';

const COVERS = ['bg-[#0b6f86]', 'bg-highlight', 'bg-amber-600', 'bg-brand-700'];

function Book({ title, author, children }: { title: string; author: string; children: React.ReactNode }) {
  // The same book always has the same colour.
  const colour = COVERS[[...title].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % COVERS.length];
  return (
    <li className="flex min-h-[72px] items-center gap-3.5 border-b border-hairline py-2">
      <span aria-hidden="true" className={`h-[54px] w-10 shrink-0 rounded-l rounded-r-lg border-l-[5px] border-black/35 ${colour}`} />
      <span className="min-w-0 flex-1">
        <strong className="block font-semibold">{title}</strong>
        <span className="text-sm text-slate-600">{author}</span>
      </span>
      {children}
    </li>
  );
}

export function StudentLibraryPage() {
  const { hasFeature } = useTenant();
  const showBadges = hasFeature('gamification');
  const showLibrary = hasFeature('digital_library');
  const badges = useStudentBadges(showBadges);
  const library = useStudentLibrary(showLibrary);
  const [search, setSearch] = useState('');
  const text = search.trim().toLowerCase();
  const borrowed = library.data?.borrowedBooks ?? [];
  const catalog = (library.data?.catalog ?? []).filter((b) => `${b.title} ${b.author} ${b.category}`.toLowerCase().includes(text));

  return (
    <div className="mx-auto max-w-2xl space-y-6 text-[15px]">
      <PageHeader title={showBadges && showLibrary ? 'Badges & library' : showBadges ? 'Badges' : 'Library'} />
      {showBadges ? (
        <section>
          <h2 className="mb-2.5 text-lg font-semibold">Your badges</h2>
          {badges.error ? <AlertBanner variant="error" message={getSafeErrorMessage(badges.error)} /> : null}
          {badges.isLoading ? <SkeletonBlock className="h-28" /> : null}
          {badges.data?.length === 0 ? <p className="rounded-[14px] bg-slate-100 px-4 py-5 text-slate-700">No badges yet. Hand in homework on time to get your first one.</p> : null}
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {(badges.data ?? []).map((b) => (
              <li key={b.id} className="rounded-2xl bg-amber-100 px-3 py-4 text-center text-amber-900">
                <Award className="mx-auto size-8" />
                <strong className="mt-1.5 block text-sm font-semibold">{b.name}</strong>
                <span className="text-[13px]">{b.description}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {showLibrary ? (
        <>
          {library.error ? <AlertBanner variant="error" message={getSafeErrorMessage(library.error)} /> : null}
          {library.isLoading ? <SkeletonBlock className="h-48" /> : null}
          {library.data ? (
            <>
              <section>
                <h2 className="text-lg font-semibold">Books you have</h2>
                {borrowed.length === 0 ? <p className="py-2 text-slate-600">You have no library books.</p> : null}
                <ul>
                  {borrowed.map((b) => (
                    <Book key={b.id} title={b.title} author={b.author}>
                      <Chip tone={b.isOverdue ? 'alert' : 'grey'}>
                        {b.isOverdue ? 'Was due' : 'Due'} {formatDateShort(b.dueDate)}
                      </Chip>
                    </Book>
                  ))}
                </ul>
              </section>
              <section>
                <h2 className="mb-2 text-lg font-semibold">In the school library</h2>
                <Input type="search" aria-label="Find a book" placeholder="Find a book" className="h-11" value={search} onChange={(e) => setSearch(e.target.value)} />
                {catalog.length === 0 ? <p className="py-3 text-slate-600">{text ? 'No book matches this search.' : 'The library has no books listed yet.'}</p> : null}
                <ul>
                  {catalog.map((b) => (
                    <Book key={b.id} title={b.title} author={`${b.author}, ${b.category}`}>
                      <Chip tone={b.availableCopies > 0 ? 'blue' : 'grey'}>{b.availableCopies > 0 ? `${b.availableCopies} on the shelf` : 'All taken'}</Chip>
                    </Book>
                  ))}
                </ul>
              </section>
            </>
          ) : null}
        </>
      ) : null}
      {!showBadges && !showLibrary ? <p className="rounded-[14px] bg-slate-100 px-4 py-5 text-slate-700">Your school has not switched this on.</p> : null}
    </div>
  );
}
