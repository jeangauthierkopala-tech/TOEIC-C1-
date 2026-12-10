import React from 'react';
import { Headphones, BookOpen, Shuffle, Target, ArrowRight, ArrowLeft, Sparkles } from 'lucide-react';
import { PRACTICE_MODES } from '../engine/generator.js';
import { PART_INFO } from '../data/index.js';
import { Badge, SectionTitle, pct, cx, T } from './ui.jsx';

function ModeCard({ m, stat, onPick, icon: Icon, extra }) {
  const p = stat && stat.answered ? pct(stat.correct, stat.answered) : null;
  return (
    <button onClick={() => onPick(m)} className={cx(T.card, T.focus, 'group flex items-start gap-4 p-4 text-left transition-all hover:border-indigo-300 hover:shadow-md hover:shadow-indigo-500/5 dark:hover:border-indigo-500/40')}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 transition-colors group-hover:bg-indigo-50 group-hover:text-indigo-600 dark:bg-ink-850 dark:text-slate-300 dark:group-hover:bg-indigo-500/10 dark:group-hover:text-indigo-300"><Icon size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-semibold">{m.label}</span>
          {m.templates && <Badge tone="indigo"><Sparkles size={11} /> Génératif</Badge>}
        </span>
        <span className={cx('mt-0.5 block text-xs', T.muted)}>{extra || (m.parts.length === 1 ? PART_INFO[m.parts[0]].desc : m.parts.map((x) => PART_INFO[x].short).join(', '))}</span>
        {p !== null && (
          <span className="mt-3 flex items-center gap-2">
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-ink-800"><span className="block h-full rounded-full bg-indigo-600 dark:bg-indigo-500" style={{ width: `${p}%` }} /></span>
            <span className={cx('text-xs tabular-nums', T.muted)}>{p} % · {stat.answered}</span>
          </span>
        )}
      </span>
      <ArrowRight size={16} className="mt-1 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500 dark:text-slate-600" />
    </button>
  );
}

export default function PracticeMenu({ partStats, errorCount, onPick, onBack }) {
  const single = PRACTICE_MODES.filter((m) => m.parts.length === 1);
  const mixes = PRACTICE_MODES.filter((m) => m.parts.length > 1);
  return (
    <div className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:px-6 sm:pt-10 md:pb-20">
      {onBack && <button onClick={onBack} className="mb-4 inline-flex h-10 items-center gap-1.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft size={16} /> Accueil</button>}
      <h1 className="text-3xl font-semibold tracking-tight">Entraînement libre</h1>
      <p className={cx('mt-2 max-w-2xl', T.muted)}>Tirage renouvelé à l'infini, correction immédiate après chaque réponse. Les modes génératifs produisent des questions inédites à chaque tirage.</p>

      <div className="mt-10"><SectionTitle>Listening</SectionTitle></div>
      <div className="grid gap-3 sm:grid-cols-2">
        {single.filter((m) => m.parts[0] <= 4).map((m) => <ModeCard key={m.id} m={m} stat={partStats[m.parts[0]]} onPick={onPick} icon={Headphones} />)}
      </div>
      <div className="mt-8"><SectionTitle>Reading</SectionTitle></div>
      <div className="grid gap-3 sm:grid-cols-2">
        {single.filter((m) => m.parts[0] >= 5).map((m) => <ModeCard key={m.id} m={m} stat={m.id === 'p7m' ? null : partStats[m.parts[0]]} onPick={onPick} icon={BookOpen} />)}
      </div>
      <div className="mt-8"><SectionTitle>Séries mixtes</SectionTitle></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {mixes.map((m) => <ModeCard key={m.id} m={m} onPick={onPick} icon={m.errorsOnly ? Target : Shuffle}
          extra={m.errorsOnly ? `${errorCount} bloc${errorCount > 1 ? 's' : ''} à retravailler` : undefined} />)}
      </div>
    </div>
  );
}
