import React from 'react';
import { Check, X } from 'lucide-react';
import Analysis from './Analysis.jsx';
import { Kbd, cx, T } from './ui.jsx';

// hideText : en Parts 1 et 2 les propositions sont seulement entendues.
export default function QuestionBlock({ q, index, selected, onSelect, revealed, hideText, active, onFocus }) {
  return (
    <section onClick={onFocus} className={cx('space-y-3 rounded-2xl transition-colors', !revealed && active && 'relative')}>
      <div className="flex items-start gap-3">
        <span className={cx('mt-0.5 grid h-7 min-w-7 place-items-center rounded-lg px-1.5 text-xs font-semibold tabular-nums transition-colors',
          active && !revealed ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-ink-850 dark:text-slate-300')}>{index}</span>
        <div className="min-w-0 flex-1 pt-0.5">
          {q.q && <p className="text-[15px] font-medium leading-relaxed text-slate-900 sm:text-base dark:text-slate-100">{q.q}</p>}
          {!q.q && hideText && <p className={cx('text-sm', T.muted)}>Écoutez, puis choisissez la proposition correcte.</p>}
        </div>
      </div>

      <div className={cx('grid gap-2', hideText && !revealed && (q.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'))} role="radiogroup">
        {q.options.map((o, i) => {
          const isSel = selected === i;
          const isAns = q.answer === i;
          const showText = !hideText || revealed;
          return (
            <button key={i} disabled={revealed} role="radio" aria-checked={isSel} onClick={(e) => { e.stopPropagation(); onFocus?.(); onSelect(i); }}
              className={cx('group flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-[15px] transition-all duration-150 disabled:cursor-default', T.focus,
                !revealed && !isSel && 'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-ink-800 dark:bg-ink-900 dark:text-slate-200 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-500/5',
                !revealed && isSel && 'border-indigo-600 bg-indigo-50/60 text-slate-900 ring-1 ring-indigo-600 dark:border-indigo-500 dark:bg-indigo-500/10 dark:text-white dark:ring-indigo-500',
                revealed && isAns && 'border-[#10B981] bg-[#ECFDF5] text-[#065F46] dark:border-emerald-500/60 dark:bg-emerald-500/10 dark:text-emerald-200',
                revealed && isSel && !isAns && 'border-[#EF4444] bg-[#FEF2F2] text-[#991B1B] dark:border-red-500/60 dark:bg-red-500/10 dark:text-red-200',
                revealed && !isAns && !isSel && 'border-slate-200 bg-white text-slate-400 dark:border-ink-800 dark:bg-ink-900 dark:text-slate-500',
                !showText && 'justify-center py-3.5')}>
              <span className={cx('grid h-7 w-7 shrink-0 place-items-center rounded-lg border text-xs font-bold transition-colors',
                !revealed && isSel && 'border-indigo-600 bg-indigo-600 text-white',
                !revealed && !isSel && 'border-slate-300 bg-slate-50 text-slate-500 group-hover:border-indigo-400 group-hover:text-indigo-600 dark:border-ink-700 dark:bg-ink-850 dark:text-slate-400',
                revealed && isAns && 'border-[#10B981] bg-[#10B981] text-white',
                revealed && isSel && !isAns && 'border-[#EF4444] bg-[#EF4444] text-white',
                revealed && !isAns && !isSel && 'border-slate-200 text-slate-400 dark:border-ink-700')}>
                {revealed && isAns ? <Check size={14} strokeWidth={3} /> : revealed && isSel ? <X size={14} strokeWidth={3} /> : o.letter}
              </span>
              {showText && <span className="min-w-0 flex-1 leading-relaxed">{o.t}</span>}
              {!revealed && showText && active && <Kbd className="opacity-0 transition-opacity group-hover:opacity-100">{o.letter}</Kbd>}
            </button>
          );
        })}
      </div>

      {revealed && <Analysis q={q} selected={selected} />}
    </section>
  );
}
