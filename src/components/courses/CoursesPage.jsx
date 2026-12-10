import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, CircleCheck, Circle, ChevronDown, GraduationCap, X, ArrowRight } from 'lucide-react';
import ChapterView from './ChapterView.jsx';
import { MODULES, CHAPTERS, searchChapters } from '../../data/courses/index.js';
import { Card, Badge, ProgressBar, cx, T, pct } from '../ui.jsx';

function Sidebar({ query, setQuery, results, current, progress, onOpen, inputRef }) {
  const total = CHAPTERS.length;
  const mastered = CHAPTERS.filter((c) => progress.mastered[c.id]).length;
  return (
    <div className="space-y-5">
      <div className={cx(T.card, 'p-4')}>
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">Progression du programme</span>
          <span className="tabular-nums text-slate-500">{mastered}/{total}</span>
        </div>
        <ProgressBar value={mastered / total} tone={mastered === total ? 'green' : 'indigo'} className="mt-2.5" />
        <div className={cx('mt-1.5 text-xs tabular-nums', T.muted)}>{pct(mastered, total)} % des chapitres maîtrisés</div>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher : subjonctif, Part 7…" aria-label="Rechercher dans les cours"
          className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-[15px] shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-ink-800 dark:bg-ink-900" />
        {query && <button aria-label="Effacer" onClick={() => setQuery('')} className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-slate-400 hover:text-slate-700 dark:hover:text-white"><X size={14} /></button>}
      </div>

      <nav className="space-y-5" aria-label="Sommaire">
        {results && results.length === 0 && <p className={cx('px-1 text-sm', T.muted)}>Aucun chapitre ne correspond.</p>}
        {MODULES.map((m, mi) => {
          const chs = m.chapters.filter((c) => !results || results.includes(c.id));
          if (!chs.length) return null;
          return (
            <div key={m.id}>
              <div className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{mi + 1}. {m.short}</div>
              <ul className="space-y-0.5">
                {chs.map((c) => {
                  const done = !!progress.mastered[c.id];
                  const active = c.id === current;
                  return (
                    <li key={c.id}>
                      <button onClick={() => onOpen(c.id)} aria-current={active ? 'page' : undefined}
                        className={cx('flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors', T.focus,
                          active ? 'bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-ink-850 dark:hover:text-white')}>
                        {done ? <CircleCheck size={15} className="mt-0.5 shrink-0 text-[#10B981]" /> : <Circle size={15} className="mt-0.5 shrink-0 text-slate-300 dark:text-ink-700" />}
                        <span className="leading-snug">{c.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </div>
  );
}

function Overview({ progress, onOpen, results }) {
  const list = results ? CHAPTERS.filter((c) => results.includes(c.id)) : null;
  return (
    <div className="fade-in min-w-0">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-sm shadow-indigo-600/30"><GraduationCap size={21} /></span>
        <Badge tone="amber">Niveau C1 · 945+</Badge>
      </div>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-[38px] sm:leading-[1.1]">Cours & Essentiels C1</h1>
      <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-slate-600 dark:text-slate-300">
        {CHAPTERS.length} fiches synthétiques pour les pièges du niveau C1, chacune suivie d'un mini-quiz de 3 questions. Marquez les chapitres maîtrisés pour suivre votre programme.
      </p>

      {list ? (
        <div className="mt-8 space-y-3">
          <div className={cx('text-sm', T.muted)}>{list.length} résultat{list.length > 1 ? 's' : ''}</div>
          {list.map((c) => (
            <button key={c.id} onClick={() => onOpen(c.id)} className={cx(T.card, T.focus, 'block w-full p-4 text-left transition-colors hover:border-indigo-300 dark:hover:border-indigo-500/40')}>
              <div className={cx('text-xs', T.muted)}>{c.moduleTitle}</div>
              <div className="mt-0.5 font-semibold">{c.title}</div>
              <div className={cx('mt-0.5 text-sm', T.muted)}>{c.summary}</div>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {MODULES.map((m, mi) => {
            const done = m.chapters.filter((c) => progress.mastered[c.id]).length;
            return (
              <Card key={m.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className={cx('text-xs font-medium', T.muted)}>Module {mi + 1}</div>
                    <h2 className="mt-0.5 text-lg font-semibold tracking-tight">{m.title}</h2>
                  </div>
                  <span className="text-sm tabular-nums text-slate-500">{done}/{m.chapters.length}</span>
                </div>
                <ProgressBar value={done / m.chapters.length} tone={done === m.chapters.length ? 'green' : 'indigo'} className="mt-3" />
                <ul className="mt-4 flex-1 space-y-1">
                  {m.chapters.map((c) => (
                    <li key={c.id}>
                      <button onClick={() => onOpen(c.id)} className={cx('group flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left text-sm transition-colors hover:bg-slate-50 dark:hover:bg-ink-850', T.focus)}>
                        {progress.mastered[c.id] ? <CircleCheck size={15} className="shrink-0 text-[#10B981]" /> : <Circle size={15} className="shrink-0 text-slate-300 dark:text-ink-700" />}
                        <span className="flex-1 leading-snug">{c.title}</span>
                        <ArrowRight size={14} className="shrink-0 text-slate-300 opacity-0 transition group-hover:opacity-100" />
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function CoursesPage({ chapterId, onOpen, progress, onMaster, onQuizResult, onPractice, vocabSet, onAddVocab }) {
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(false);
  const inputRef = useRef(null);
  const results = useMemo(() => searchChapters(query), [query]);
  const chapter = CHAPTERS.find((c) => c.id === chapterId);

  useEffect(() => { setMenu(false); window.scrollTo({ top: 0 }); }, [chapterId]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); inputRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const open = (id) => { onOpen(id); };
  const sidebar = <Sidebar query={query} setQuery={setQuery} results={results} current={chapterId} progress={progress} onOpen={open} inputRef={inputRef} />;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10">
      {/* Mobile : sommaire déroulant */}
      <div className="mb-6 lg:hidden">
        <button onClick={() => setMenu((v) => !v)} aria-expanded={menu}
          className={cx(T.card, T.focus, 'flex w-full items-center gap-3 px-4 py-3 text-left')}>
          <span className="min-w-0 flex-1">
            <span className={cx('block text-xs', T.muted)}>Sommaire · {CHAPTERS.filter((c) => progress.mastered[c.id]).length}/{CHAPTERS.length} maîtrisés</span>
            <span className="block truncate text-sm font-semibold">{chapter ? chapter.title : 'Tous les chapitres'}</span>
          </span>
          <ChevronDown size={18} className={cx('shrink-0 text-slate-400 transition-transform', menu && 'rotate-180')} />
        </button>
        {menu && <div className="fade-in mt-3">{sidebar}</div>}
      </div>

      <div className="grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6 pr-1">
            <button onClick={() => onOpen(null)} className={cx('mb-4 text-sm font-semibold hover:text-indigo-600 dark:hover:text-indigo-400', T.focus)}>Cours & Essentiels C1</button>
            {sidebar}
          </div>
        </aside>
        <main className="min-w-0">
          {chapter
            ? <ChapterView chapter={chapter} progress={progress} onOpen={open} onMaster={onMaster} onQuizResult={onQuizResult} onPractice={onPractice} vocabSet={vocabSet} onAddVocab={onAddVocab} />
            : <Overview progress={progress} onOpen={open} results={results} />}
        </main>
      </div>
    </div>
  );
}
