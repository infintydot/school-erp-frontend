import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, Menu, Search, X } from 'lucide-react';
import { ROLE_NAV_MAP } from '@/shared/layouts/navigation';
import { topics } from './guideContent';

const names = {
  PARENT: 'Parents',
  STUDENT: 'Students',
  CLASS_TEACHER: 'Class teachers',
  SUBJECT_TEACHER: 'Subject teachers',
  SCHOOL_ADMIN: 'School admin',
  SUB_ADMIN: 'Sub admin',
  HR: 'HR',
  ACCOUNTS_STAFF: 'Accounts',
  ACADEMIC_COORDINATOR: 'Academic coordinator',
  EXAM_COORDINATOR: 'Exam coordinator',
  VAN_DRIVER: 'Bus drivers',
  SUPER_ADMIN: 'Platform owner',
} satisfies Record<keyof typeof ROLE_NAV_MAP, string>;

type Entry = { label: string; to: string };
const groups = [
  {
    id: 'start',
    name: 'Start here',
    items: [
      { label: 'Sign in', to: '/login' },
      { label: 'Join your school', to: '/join' },
      { label: 'Settings', to: '/settings' },
    ] as Entry[],
  },
  ...(Object.keys(names) as (keyof typeof names)[])
    .map((role) => {
      const items: Entry[] = [...ROLE_NAV_MAP[role]];
      if (role === 'CLASS_TEACHER') items.splice(1, 0, { label: 'A student’s page', to: '/class-teacher/my-class' });
      if (role === 'SCHOOL_ADMIN') items.splice(6, 0, { label: 'Join links and importing lists', to: '/invites' });
      return { id: role.toLowerCase(), name: names[role], items };
    })
    .filter((g) => g.items.length > 0),
];

export default function GuidePage() {
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(false);
  const group = groups.find((g) => g.id === params.get('role'));
  const index = group?.items.findIndex((item) => item.to === params.get('topic')) ?? -1;
  const article = group?.items[index];
  const sections = article ? (topics[article.to] ?? []) : [];
  const seeAlso = [group?.items[index - 1], group?.items[index + 1]].filter((item) => article && item !== undefined);
  const title = article?.label ?? group?.name ?? 'How can we help?';
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = groups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => {
        const text = [g.name, item.label, ...(topics[item.to] ?? []).flat()].join(' ').toLowerCase();
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter((g) => g.items.length);

  function url(role?: string, item?: Entry) {
    const next = new URLSearchParams(params);
    next.delete('role');
    next.delete('topic');
    if (role) next.set('role', role);
    if (item) next.set('topic', item.to);
    return '/docs?' + next.toString();
  }
  function close() {
    setMenu(false);
    setQuery('');
  }
  useEffect(() => {
    const previous = document.title;
    document.title = title + ' | User guide';
    window.scrollTo(0, 0);
    return () => {
      document.title = previous;
    };
  }, [title, group]);

  return (
    <div className="min-h-dvh bg-white text-base leading-relaxed text-slate-900">
      <header className="sticky top-0 z-30 flex h-[76px] items-center gap-3 border-b border-hairline bg-white px-4 sm:px-8">
        <button type="button" className="grid size-11 cursor-pointer place-items-center lg:hidden" aria-label={menu ? 'Close the list of topics' : 'Open the list of topics'} aria-expanded={menu} onClick={() => setMenu(!menu)}>
          {menu ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <Link to={url()} onClick={close} className="font-display text-xl font-bold whitespace-nowrap">
          User guide
        </Link>
        <label className="relative ml-auto hidden w-full max-w-[420px] sm:block">
          <Search className="pointer-events-none absolute top-3 left-3.5 size-5 text-slate-600" />
          <input
            type="search"
            aria-label="Search the guide"
            placeholder="Search the guide"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 w-full rounded-[10px] border border-slate-300 pr-3 pl-10 text-sm"
          />
        </label>
        <Link to="/" className="inline-flex h-11 shrink-0 items-center rounded-[10px] border border-slate-300 px-4 text-sm font-semibold text-brand-700 hover:bg-slate-50 max-sm:ml-auto">
          Back to the app
        </Link>
      </header>
      <div className="lg:flex">
        <aside
          className={
            (menu || query ? 'max-lg:fixed max-lg:inset-x-0 max-lg:top-[76px] max-lg:z-20 ' : 'max-lg:hidden ') +
            'h-[calc(100dvh-76px)] shrink-0 overflow-y-auto border-r border-hairline bg-white px-5 py-5 text-sm lg:sticky lg:top-[76px] lg:w-[262px]'
          }
        >
          <label className="relative mb-4 block sm:hidden">
            <Search className="pointer-events-none absolute top-3 left-3.5 size-5 text-slate-600" />
            <input
              type="search"
              aria-label="Search the guide"
              placeholder="Search the guide"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 w-full rounded-[10px] border border-slate-300 pr-3 pl-10 text-base"
            />
          </label>
          <nav aria-label="Topics">
            {!matches.length ? <p className="px-3 text-slate-600">Nothing matches. Try another word.</p> : null}
            {matches.map((g) => (
              <details key={g.id} open={!!query || (group?.id ?? 'start') === g.id} className="group mb-1">
                <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between px-3 text-slate-600 [&::-webkit-details-marker]:hidden">
                  {g.name}
                  <ChevronRight className="size-4 group-open:rotate-90" />
                </summary>
                {g.items.map((item) => (
                  <Link
                    key={item.to}
                    to={url(g.id, item)}
                    onClick={close}
                    aria-current={group?.id === g.id && article?.to === item.to ? 'page' : undefined}
                    className="flex min-h-10 items-center rounded-lg px-3 text-slate-900 hover:bg-slate-50 aria-[current=page]:bg-brand-50 aria-[current=page]:font-semibold aria-[current=page]:text-brand-700"
                  >
                    {item.label}
                  </Link>
                ))}
              </details>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 px-5 py-8 sm:px-10">
          <div className="max-w-[680px]">
            <h1 className="text-[32px] leading-tight font-bold tracking-tight sm:text-[38px]">{title}</h1>
            {group && article ? (
              <>
                {!sections.length ? <p className="mt-4 text-slate-600">There are no steps for this yet. Ask your school office.</p> : null}
                {sections.map(([heading, ...steps]) => (
                  <section key={heading} className="mt-8">
                    <h2 className="text-xl font-semibold">{heading}</h2>
                    <ol className="mt-4 space-y-4">
                      {steps.map((step, i) => (
                        <li key={step} className="flex gap-4">
                          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-700 font-semibold text-white">
                            {i + 1}
                          </span>
                          <span className="pt-1">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </section>
                ))}
                {seeAlso.length > 0 ? (
                  <nav aria-label="See also" className="mt-10">
                    <h2 className="text-xl font-semibold">See also</h2>
                    <div className="mt-1 flex flex-wrap gap-x-6">
                      {seeAlso.map((item) =>
                        item ? (
                          <Link key={item.to} to={url(group.id, item)} className="inline-flex min-h-11 items-center text-brand-700 underline">
                            {item.label}
                          </Link>
                        ) : null,
                      )}
                    </div>
                  </nav>
                ) : null}
              </>
            ) : (
              <>
                <p className="mt-2 text-lg text-slate-600">{group ? 'Choose what you want to do.' : 'Choose who you are.'}</p>
                <div className="mt-6 grid gap-x-8 sm:grid-cols-2">
                  {(group ? group.items.map((item) => ({ key: item.to, to: url(group.id, item), label: item.label })) : groups.map((g) => ({ key: g.id, to: url(g.id), label: g.name }))).map((link) => (
                    <Link key={link.key} to={link.to} className="flex min-h-14 items-center justify-between gap-3 border-b border-hairline font-semibold hover:text-brand-700">
                      {link.label}
                      <ChevronRight className="size-5 shrink-0 text-slate-600" />
                    </Link>
                  ))}
                </div>
                {group ? <p className="mt-6 text-slate-600">You may not have all of these. Your school decides what is switched on.</p> : null}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
