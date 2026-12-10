import React from 'react';
import { ScanSearch, CircleCheck, CircleX, CircleDashed } from 'lucide-react';
import { Badge, cx, T } from './ui.jsx';

// Déduit l'étiquette du piège à partir de l'explication rédigée.
const TRAPS = [
  [/paronyme|homonyme|jeu de mots/i, 'Paronyme'],
  [/polysémie|au sens|sens littéral|sens figuré/i, 'Polysémie'],
  [/faux ami|calque/i, 'Faux ami'],
  [/répond à (where|when|who|how|why)/i, 'Mauvaise question'],
  [/r[ée]p[èée]t/i, 'Répétition'],
  [/yes|oui ou non|oui\/non/i, 'Yes/No interdit'],
  [/because/i, 'Piège Because'],
  [/inversion/i, 'Inversion'],
  [/négation/i, 'Double négation'],
  [/subjonctif|indicatif/i, 'Mode verbal'],
  [/passif|voix active/i, 'Voix'],
  [/futur|prétérit|present perfect|plus-que-parfait|concordance|présent|temps|passé/i, 'Temps'],
  [/préposition|collocation/i, 'Préposition'],
  [/nom|adjectif|adverbe|participe|gérondif|-ing|infinitif|base verbale|forme verbale|verbe conjugué/i, 'Nature du mot'],
  [/accord|singulier|pluriel/i, 'Accord'],
  [/relatif|antécédent|whom|which|who/i, 'Relatif'],
  [/non mentionné|aucun|aucune|jamais mentionné|rien ne/i, 'Non mentionné'],
  [/contresens|sens inverse|contradiction|faux :|faux\./i, 'Contresens'],
  [/hors sujet|hors image|sans lien|sans rapport/i, 'Hors sujet'],
  [/personne n|n'est visible/i, 'Action absente'],
];
export function trapLabel(why = '') {
  for (const [re, label] of TRAPS) if (re.test(why)) return label;
  return 'Distracteur';
}

export default function Analysis({ q, selected }) {
  const status = selected === undefined ? 'none' : selected === q.answer ? 'ok' : 'ko';
  const ans = q.options[q.answer];
  return (
    <div className={cx(T.card, 'fade-in overflow-hidden')}>
      <header className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3 dark:border-ink-800 dark:bg-ink-850/60">
        <ScanSearch size={16} className="text-indigo-600 dark:text-indigo-400" />
        <span className="text-sm font-semibold">Analyse du correcteur</span>
        <span className="flex-1" />
        <Badge tone="indigo">{q.tag}</Badge>
        {status === 'ok' && <Badge tone="green"><CircleCheck size={12} /> Juste</Badge>}
        {status === 'ko' && <Badge tone="red"><CircleX size={12} /> Faux</Badge>}
        {status === 'none' && <Badge tone="amber"><CircleDashed size={12} /> Sans réponse</Badge>}
      </header>

      <div className="space-y-5 p-5">
        <div className="rounded-xl border border-[#10B981]/40 bg-[#ECFDF5] p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#065F46] dark:text-emerald-300">
            <span className="grid h-5 w-5 place-items-center rounded bg-[#10B981] text-[11px] text-white">{ans.letter}</span>
            Bonne réponse
          </div>
          <p className="mt-2 font-medium text-[#065F46] dark:text-emerald-200">{ans.t}</p>
          <p className="mt-2 text-sm leading-relaxed text-[#065F46]/90 dark:text-emerald-100/80">{q.exp}</p>
        </div>

        {status === 'ko' && (
          <div className="flex items-start gap-3 rounded-xl border border-[#EF4444]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded bg-[#EF4444] text-[11px] font-semibold text-white">{q.options[selected].letter}</span>
            <span>Votre réponse : <span className="font-medium">{q.options[selected].t}</span></span>
          </div>
        )}

        <div>
          <div className={cx('mb-2 text-xs font-semibold', T.muted)}>Distracteurs éliminés</div>
          <ul className="divide-y divide-slate-100 dark:divide-ink-800">
            {q.options.map((o, i) => i !== q.answer && (
              <li key={i} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 gap-y-1 py-3 first:pt-1">
                <span className={cx('grid h-6 w-6 place-items-center rounded-md border text-[11px] font-semibold',
                  i === selected ? 'border-[#EF4444] bg-[#FEF2F2] text-[#991B1B] dark:bg-red-500/10 dark:text-red-300' : 'border-slate-200 text-slate-400 dark:border-ink-700 dark:text-slate-500')}>{o.letter}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-700 line-through decoration-slate-300 dark:text-slate-300 dark:decoration-slate-600">{o.t}</span>
                    <Badge tone="red">{trapLabel(o.why)}</Badge>
                  </div>
                  <p className={cx('mt-1 text-sm leading-relaxed', T.muted)}>{o.why}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
