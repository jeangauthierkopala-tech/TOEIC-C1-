import React from 'react';
import { Image as ImageIcon, FileText } from 'lucide-react';
import { ACCENT_LABEL, ACCENT_FLAG, unitVoices } from '../engine/speech.js';
import { cx, T } from './ui.jsx';

function Table({ table, title }) {
  return (
    <div className="overflow-x-auto">
      {title && <div className="mb-3 text-sm font-semibold">{title}</div>}
      <table className="w-full min-w-[320px] border-collapse text-sm">
        <thead>
          <tr>{table.head.map((h) => <th key={h} className="border-b border-slate-200 py-2 pr-4 text-left text-xs font-semibold text-slate-500 dark:border-ink-800 dark:text-slate-400">{h}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i} className="last:[&>td]:border-0">
              {r.map((c, j) => <td key={j} className="border-b border-slate-100 py-2 pr-4 tabular-nums dark:border-ink-800/70">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Typographie de lecture : serif, 17 px, interlignage généreux, 65 caractères max.
function Body({ text }) {
  return (
    <div className="reading max-w-[65ch] font-serif text-[17px] leading-[1.75] text-slate-800 dark:text-slate-200">
      {text.split('\n\n').map((para, i) => (
        <p key={i} className="whitespace-pre-line">
          {para.split(/(\[\d\])/g).map((chunk, j) => /^\[\d\]$/.test(chunk)
            ? <span key={j} className="mx-0.5 inline-flex h-6 min-w-[3.5rem] items-center justify-center rounded-md border border-dashed border-indigo-400 bg-indigo-50 px-2 align-middle font-sans text-xs font-semibold text-indigo-700 dark:border-indigo-400/60 dark:bg-indigo-500/10 dark:text-indigo-300">{chunk.slice(1, -1)}</span>
            : chunk)}
        </p>
      ))}
    </div>
  );
}

export function Passage({ p }) {
  return (
    <article className={cx(T.card, 'overflow-hidden')}>
      <header className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-3.5 dark:border-ink-800 dark:bg-ink-850/60">
        <div className="flex min-w-0 items-start gap-2.5">
          <FileText size={16} className="mt-0.5 shrink-0 text-slate-400" />
          <h4 className="text-sm font-semibold leading-snug text-slate-800 dark:text-slate-100">{p.title}</h4>
        </div>
        {p.kind && <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200 dark:bg-ink-900 dark:text-slate-400 dark:ring-ink-800">{p.kind}</span>}
      </header>
      <div className="px-5 py-5 sm:px-7 sm:py-6">
        {p.table && <div className="mb-5"><Table table={p.table} /></div>}
        <Body text={p.body} />
      </div>
    </article>
  );
}

export function Scene({ text }) {
  return (
    <div className={cx(T.card, 'flex gap-4 p-5')}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500 dark:bg-ink-850 dark:text-slate-400"><ImageIcon size={18} /></span>
      <div>
        <div className={cx('mb-1 text-xs font-medium', T.muted)}>Photo (décrite par écrit)</div>
        <p className="text-[15px] leading-relaxed">{text}</p>
      </div>
    </div>
  );
}

export function Graphic({ g }) {
  return <div className={cx(T.card, 'p-5')}><Table table={g} title={g.title} /></div>;
}

const SPEAKER = { M: 'Homme', W: 'Femme', M2: 'Homme 2', W2: 'Femme 2', N: 'Narrateur', R: 'Propositions' };

export function Transcript({ unit }) {
  const lines = [...(unit.script || [])];
  if (unit.part === 1 || unit.part === 2) {
    unit.questions[0].options.forEach((o) => lines.push({ s: 'R', t: `(${o.letter}) ${o.t}` }));
  }
  return (
    <div className={cx(T.card, 'p-5')}>
      <div className={cx('mb-3 text-xs font-semibold', T.muted)}>Script audio</div>
      <div className="space-y-3">
        {lines.map((l, i) => {
          const a = unitVoices(unit)[l.s];
          return (
            <div key={i} className="grid gap-1 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-4">
              <span className={cx('text-xs font-medium sm:pt-1', T.muted)}>{SPEAKER[l.s] || l.s}{a ? ` · ${ACCENT_FLAG[a]} ${ACCENT_LABEL[a]}` : ''}</span>
              <p className="font-serif text-[16px] leading-relaxed">{l.t}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
