import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Menu, Search, X } from 'lucide-react';
import { ROLE_NAV_MAP } from '@/shared/layouts/navigation';
import { topics } from './guideContent';

const names = {
  PARENT: 'Parent', STUDENT: 'Student', CLASS_TEACHER: 'Class Teacher',
  SUBJECT_TEACHER: 'Subject Teacher', SCHOOL_ADMIN: 'School Admin',
  SUB_ADMIN: 'Sub-Admin', HR: 'Human Resources (HR)', ACCOUNTS_STAFF: 'Accounts Staff',
  ACADEMIC_COORDINATOR: 'Academic Coordinator', EXAM_COORDINATOR: 'Exam Coordinator',
  VAN_DRIVER: 'Van Driver',
  SUPER_ADMIN: 'Platform Owner',
} satisfies Record<keyof typeof ROLE_NAV_MAP, string>;

type Entry = { label: string; to: string };
const groups = [
  { id: 'start', name: 'Getting started', items: [
    { label: 'Sign in', to: '/login' }, { label: 'Join a school', to: '/join' },
    { label: 'Profile & Permissions', to: '/profile' }, { label: 'Settings', to: '/settings' },
  ] as Entry[] },
  ...(Object.keys(names) as (keyof typeof names)[]).map(role => {
    const items: Entry[] = [...ROLE_NAV_MAP[role]];
    if (role === 'CLASS_TEACHER') items.splice(1, 0, { label: 'My Class & Student Profiles', to: '/class-teacher/my-class' });
    if (role === 'SCHOOL_ADMIN') items.splice(4, 0, { label: 'Invitations, Approvals & CSV Import', to: '/invites' });
    return { id: role.toLowerCase(), name: names[role], items };
  }),
];

export default function GuidePage() {
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(false);
  const group = groups.find(g => g.id === params.get('role'));
  const index = group?.items.findIndex(item => item.to === params.get('topic')) ?? -1;
  const article = group?.items[index];
  const sections = article ? topics[article.to] ?? [] : [];
  const previousItem = group?.items[index - 1];
  const nextItem = group?.items[index + 1];
  const title = article?.label ?? group?.name ?? 'School ERP documentation';
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = groups.map(g => ({
    ...g, items: g.items.filter(item => {
      const text = [g.name, item.label, ...(topics[item.to] ?? []).flat()].join(' ').toLowerCase();
      return words.every(word => text.includes(word));
    }),
  })).filter(g => g.items.length);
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
    return () => { document.title = previous; };
  }, [title, group]);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:px-8">
        <button className="p-1 lg:hidden" aria-label="Toggle topics" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          {menu ? <X /> : <Menu />}
        </button>
        <Link to={url()} onClick={close} className="flex items-center gap-2 font-semibold">
          <BookOpen className="text-teal-700" /> School ERP <span className="font-normal text-slate-500">Docs</span>
        </Link>
        <Link to="/" className="ml-auto flex items-center gap-1 text-sm font-medium text-teal-800">Portal <ArrowRight size={16} /></Link>
      </header>
      <div className="mx-auto max-w-[1500px] lg:flex">
        <aside className={(menu ? 'fixed inset-x-0 top-16 z-20 ' : 'hidden ') + 'h-[calc(100dvh-4rem)] overflow-y-auto border-r border-slate-200 bg-white px-5 pb-10 lg:sticky lg:top-16 lg:block lg:w-72 lg:shrink-0'}>
          <label className="sticky top-0 block bg-white py-5">
            <Search size={16} className="absolute left-3 top-8 text-slate-500" />
            <input type="search" aria-label="Search documentation" placeholder="Search documentation" value={query} onChange={e => setQuery(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-2 text-sm focus:outline-teal-600" />
          </label>
          <nav aria-label="Documentation" className="text-sm">
            {!matches.length && <p>No matches. Try a role or feature name.</p>}
            {matches.map(g => (
              <details key={g.id} open={!!query || (group?.id ?? 'start') === g.id} className="group mb-1">
                <summary className="flex cursor-pointer list-none items-center justify-between py-2 font-semibold">
                  {g.name}<ChevronRight size={15} className="group-open:rotate-90" />
                </summary>
                {g.items.map(item => (
                  <Link key={item.to} to={url(g.id, item)} onClick={close}
                    aria-current={group?.id === g.id && article?.to === item.to ? 'page' : undefined}
                    className="block rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-50 aria-[current=page]:bg-teal-50 aria-[current=page]:font-medium aria-[current=page]:text-teal-800">
                    {item.label}
                  </Link>
                ))}
              </details>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 px-5 py-9 sm:px-10 lg:px-14 lg:py-14">
          <div className="mb-5 flex items-center gap-2 text-sm font-medium text-teal-700">
            <Link to={url()}>User guide</Link>
            {group && <><ChevronRight size={14} /><Link to={url(group.id)}>{group.name}</Link></>}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
          {group && article ? (
            <>
              <p className="mt-5 text-slate-600">Open <strong>{article.to === '/invites' ? 'Students, Staff & Roles' : article.label}</strong>{group.id === 'start' ? '.' : ' in the ' + group.name + ' workspace.'}</p>
              {!sections.length && <p>Instructions for this feature are not available yet.</p>}
              {sections.map(([heading, ...steps], i) => (
                <section key={heading} id={'step-' + i} className="mt-10 scroll-mt-24">
                  <h2 className="text-xl font-semibold tracking-tight">{heading}</h2>
                  <ol className="mt-5 list-decimal space-y-4 pl-6 leading-7 text-slate-700 marker:font-semibold marker:text-teal-700">
                    {steps.map(step => <li key={step} className="pl-2">{step}</li>)}
                  </ol>
                </section>
              ))}
              <nav aria-label="Related topics" className="mt-12 flex justify-between gap-5 border-t border-slate-200 pt-6 text-sm font-medium text-teal-800">
                {previousItem && <Link to={url(group.id, previousItem)}><ArrowLeft size={17} />{previousItem.label}</Link>}
                {nextItem && <Link className="ml-auto text-right" to={url(group.id, nextItem)}><ArrowRight className="ml-auto" size={17} />{nextItem.label}</Link>}
              </nav>
            </>
          ) : (
            <>
              <p className="mt-4 max-w-2xl leading-7 text-slate-600">{group ? 'Choose a feature to see the steps. Your school’s modules and your permissions determine which options appear.' : 'Choose your role to find instructions for each menu in your portal.'}</p>
              {!group && <div className="mt-6 flex flex-wrap gap-3 text-sm font-medium text-teal-800">
                {groups[0]?.items.map(item => <Link key={item.to} className="rounded-full bg-teal-50 px-4 py-2 hover:bg-teal-100" to={url('start', item)}>{item.label}</Link>)}
              </div>}
              <div className="mt-9 grid gap-4 sm:grid-cols-2">
                {group ? group.items.map(item => (
                  <Link key={item.to} to={url(group.id, item)} className="rounded-xl border border-slate-200 p-5 hover:border-teal-600">
                    <strong>{item.label}</strong>
                    <p className="mt-2 text-sm text-slate-600">{topics[item.to]?.[0]?.[0]}</p>
                  </Link>
                )) : groups.slice(1).map(g => {
                  const Icon = Object.values(ROLE_NAV_MAP).flat().find(item => item.to === g.items[0]?.to)?.icon ?? BookOpen;
                  return <Link key={g.id} to={url(g.id)} className="rounded-xl border border-slate-200 p-5 hover:border-teal-600 hover:shadow-sm">
                    <div className="flex items-center gap-3 font-semibold"><Icon size={20} className="text-teal-700" />{g.name}<ChevronRight size={17} className="ml-auto" /></div>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{g.items.slice(0, 3).map(item => item.label).join(' · ')}</p>
                  </Link>;
                })}
              </div>
            </>
          )}
        </main>
        {article && <nav aria-label="On this page" className="sticky top-28 mt-14 hidden h-fit w-56 shrink-0 space-y-3 border-l border-slate-200 px-5 text-sm xl:block">
          <strong>On this page</strong>
          {sections.map(([heading], i) => <a key={heading} className="block text-slate-600 hover:text-teal-700" href={'#step-' + i}>{heading}</a>)}
        </nav>}
      </div>
    </div>
  );
}
