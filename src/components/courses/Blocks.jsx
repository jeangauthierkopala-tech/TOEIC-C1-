import React from 'react';
import { Lightbulb, TriangleAlert, Info, Check, X, Plus, CircleCheck } from 'lucide-react';
import { cx, T } from '../ui.jsx';

function Title({ children }) {
  return children ? <h3 className="mb-3 text-[15px] font-semibold text-slate-900 dark:text-white">{children}</h3> : null;
}

function Callout({ tone, icon: Icon, title, text }) {
  const tones = {
    tip: 'border-indigo-200 bg-indigo-50/70 text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-100',
    pitfall: 'border-[#EF4444]/25 bg-[#FEF2F2] text-[#7F1D1D] dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-100',
    warning: 'border-[#D97706]/30 bg-[#FFFBEB] text-[#78350F] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100',
  };
  const iconTone = { tip: 'text-indigo-600 dark:text-indigo-300', pitfall: 'text-[#EF4444]', warning: 'text-[#D97706]' };
  return (
    <aside className={cx('flex gap-3 rounded-2xl border p-4 sm:p-5', tones[tone])}>
      <Icon size={18} className={cx('mt-0.5 shrink-0', iconTone[tone])} />
      <div>
        {title && <div className="mb-1 text-sm font-semibold">{title}</div>}
        <p className="text-[15px] leading-relaxed">{text}</p>
      </div>
    </aside>
  );
}

function Table({ b }) {
  const dd = b.variant === 'dodont';
  return (
    <div>
      <Title>{b.title}</Title>
      <div className={cx(T.card, 'overflow-x-auto')}>
        <table className="w-full min-w-[480px] border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-ink-850/60">
              {b.head.map((h, i) => (
                <th key={h} className={cx('border-b border-slate-200 px-4 py-2.5 text-left text-xs font-semibold dark:border-ink-800',
                  dd && i === 0 ? 'text-[#065F46] dark:text-emerald-300' : dd && i === 1 ? 'text-[#991B1B] dark:text-red-300' : 'text-slate-500 dark:text-slate-400')}>
                  <span className="inline-flex items-center gap-1.5">{dd && (i === 0 ? <Check size={13} /> : <X size={13} />)}{h}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.map((r, ri) => (
              <tr key={ri} className="align-top">
                {r.map((c, ci) => (
                  <td key={ci} className={cx('border-b border-slate-100 px-4 py-3 leading-relaxed dark:border-ink-800/70', ri === b.rows.length - 1 && 'border-b-0',
                    ci === 0 && !dd && 'font-medium text-slate-900 dark:text-slate-100',
                    dd && ci === 1 && 'text-slate-500 line-through decoration-[#EF4444]/40 dark:text-slate-400')}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Vocab({ b, vocabSet, onAddVocab }) {
  return (
    <div>
      <Title>{b.title}</Title>
      <div className={cx(T.card, 'divide-y divide-slate-100 overflow-hidden dark:divide-ink-800')}>
        {b.items.map((it) => {
          const saved = vocabSet.has(it.en.toLowerCase());
          return (
            <div key={it.en} className="grid gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_auto] sm:items-center">
              <div><span className="font-semibold">{it.en}</span><span className={cx('block text-sm', T.muted)}>{it.fr}</span></div>
              <p className="font-serif text-[15px] italic leading-relaxed text-slate-600 dark:text-slate-300">{it.ex}</p>
              <button disabled={saved} onClick={() => onAddVocab(it.en, it.fr)} title={saved ? 'Déjà dans le carnet' : 'Ajouter au carnet'}
                className={cx('inline-flex h-8 items-center gap-1.5 justify-self-start rounded-lg px-2.5 text-xs font-medium transition-colors sm:justify-self-end', T.focus,
                  saved ? 'text-[#065F46] dark:text-emerald-300' : 'border border-slate-200 text-slate-600 hover:border-indigo-400 hover:text-indigo-700 dark:border-ink-700 dark:text-slate-300 dark:hover:text-indigo-300')}>
                {saved ? <><Check size={13} /> Dans le carnet</> : <><Plus size={13} /> Carnet</>}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Block({ b, vocabSet, onAddVocab }) {
  switch (b.type) {
    case 'p':
      return <p className="max-w-[70ch] text-[16px] leading-[1.75] text-slate-700 dark:text-slate-300">{b.text}</p>;
    case 'tip':
      return <Callout tone="tip" icon={Lightbulb} title={b.title || 'Astuce C1'} text={b.text} />;
    case 'pitfall':
      return <Callout tone="pitfall" icon={TriangleAlert} title={b.title || 'Piège classique'} text={b.text} />;
    case 'warning':
      return <Callout tone="warning" icon={Info} title={b.title} text={b.text} />;
    case 'table':
      return <Table b={b} />;
    case 'vocab':
      return <Vocab b={b} vocabSet={vocabSet} onAddVocab={onAddVocab} />;
    case 'examples':
      return (
        <div>
          <Title>{b.title}</Title>
          <ul className="space-y-2.5">
            {b.items.map((it, i) => (
              <li key={i} className="rounded-xl border-l-[3px] border-indigo-400 bg-white py-2.5 pl-4 pr-3 dark:border-indigo-500/70 dark:bg-ink-900">
                <p className="font-serif text-[16px] leading-relaxed text-slate-900 dark:text-slate-100">{it.en}</p>
                {it.fr && <p className={cx('mt-0.5 text-sm', T.muted)}>{it.fr}</p>}
              </li>
            ))}
          </ul>
        </div>
      );
    case 'steps':
      return (
        <div>
          <Title>{b.title}</Title>
          <ol className="space-y-3">
            {b.items.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-600 text-xs font-semibold tabular-nums text-white">{i + 1}</span>
                <span className="pt-0.5 text-[15px] leading-relaxed">{s}</span>
              </li>
            ))}
          </ol>
        </div>
      );
    case 'checklist':
      return (
        <div className={cx(T.card, 'p-5')}>
          <Title>{b.title}</Title>
          <ul className="space-y-2.5">
            {b.items.map((s, i) => (
              <li key={i} className="flex gap-3 text-[15px] leading-relaxed"><CircleCheck size={18} className="mt-0.5 shrink-0 text-[#10B981]" /> {s}</li>
            ))}
          </ul>
        </div>
      );
    case 'bars': {
      const total = b.items.reduce((sum, i) => sum + i.value, 0);
      return (
        <div className={cx(T.card, 'p-5')}>
          <Title>{b.title}</Title>
          <div className="space-y-3">
            {b.items.map((it) => {
              const w = it.max ? it.value / it.max : it.value / total;
              return (
                <div key={it.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[14rem_minmax(0,1fr)_4.5rem]">
                  <span className="text-slate-600 dark:text-slate-300">{it.label}</span>
                  <span className="text-right font-semibold tabular-nums sm:order-last">{it.value} {b.unit}</span>
                  <div className="col-span-2 h-2.5 overflow-hidden rounded-full bg-slate-100 sm:col-span-1 dark:bg-ink-800">
                    <div className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500" style={{ width: `${Math.round(w * 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    default:
      return null;
  }
}

