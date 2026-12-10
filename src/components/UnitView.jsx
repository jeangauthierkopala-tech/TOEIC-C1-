import React, { useEffect, useState } from 'react';
import { Plus, Check, Headphones, BookOpen, Sparkles, Languages } from 'lucide-react';
import AudioPlayer from './AudioPlayer.jsx';
import QuestionBlock from './QuestionBlock.jsx';
import { Passage, Scene, Graphic, Transcript } from './Stimulus.jsx';
import { PART_INFO } from '../data/index.js';
import { Badge, cx, T, useHotkeys } from './ui.jsx';

const KEYS = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };
export const isSplit = (unit) => !!(unit.passage || unit.passages);

export default function UnitView({ unit, answers, onAnswer, revealed, settings, onSettings, startIndex = 1, vocabSet, onAddVocab, keyboard = true }) {
  const listening = unit.part <= 4;
  const hideText = unit.part === 1 || unit.part === 2;
  const info = PART_INFO[unit.part];
  const firstOpen = () => Math.max(0, unit.questions.findIndex((q) => answers[q.id] === undefined));
  const [active, setActive] = useState(firstOpen);
  useEffect(() => { setActive(firstOpen()); }, [unit.uid]); // eslint-disable-line

  const select = (qi, v) => {
    onAnswer(unit.questions[qi].id, v);
    const next = unit.questions.findIndex((q, i) => i > qi && answers[q.id] === undefined);
    if (next > -1) setActive(next);
  };

  useHotkeys((e) => {
    if (!keyboard || revealed) return;
    const k = e.key.toLowerCase();
    if (k in KEYS) {
      const q = unit.questions[active];
      if (q && KEYS[k] < q.options.length) { e.preventDefault(); select(active, KEYS[k]); }
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.min(unit.questions.length - 1, Math.max(0, a + (e.key === 'ArrowDown' ? 1 : -1))));
    }
  }, [unit.uid, active, answers, revealed, keyboard]);

  const header = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <span className={cx('grid h-7 w-7 place-items-center rounded-lg', listening ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300' : 'bg-slate-100 text-slate-600 dark:bg-ink-850 dark:text-slate-300')}>
          {listening ? <Headphones size={15} /> : <BookOpen size={15} />}
        </span>
        {info.short} · {info.name}
      </span>
      {unit.format && <Badge>{unit.format === 'single' ? 'Passage simple' : unit.format === 'double' ? 'Double passage' : 'Triple passage'}</Badge>}
      {unit.generated && <Badge tone="indigo"><Sparkles size={11} /> Généré</Badge>}
    </div>
  );

  const stimulus = (
    <>
      {listening && <AudioPlayer hotkey={keyboard} unit={unit} rate={settings.rate} onRate={(rate) => onSettings?.({ rate })} strict={settings.strictAudio} revealed={revealed} />}
      {unit.scene && <Scene text={unit.scene} />}
      {unit.graphic && <Graphic g={unit.graphic} />}
      {unit.passage && <Passage p={unit.passage} />}
      {unit.passages && unit.passages.map((p, i) => <Passage key={i} p={p} />)}
      {listening && revealed && <Transcript unit={unit} />}
    </>
  );

  const questions = (
    <div className="space-y-8">
      {unit.questions.map((q, i) => (
        <QuestionBlock key={q.id} q={q} index={startIndex + i} selected={answers[q.id]} revealed={revealed} hideText={hideText}
          active={keyboard && i === active} onFocus={() => setActive(i)} onSelect={(v) => select(i, v)} />
      ))}
    </div>
  );

  const vocab = revealed && unit.vocab?.length > 0 && (
    <div className={cx(T.card, 'p-5')}>
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><Languages size={16} className="text-indigo-600 dark:text-indigo-400" /> Vocabulaire clé</div>
      <ul className="divide-y divide-slate-100 dark:divide-ink-800">
        {unit.vocab.map(([en, fr]) => {
          const saved = vocabSet.has(en.toLowerCase());
          return (
            <li key={en} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="min-w-0 flex-1"><span className="font-medium">{en}</span> <span className={T.muted}>· {fr}</span></span>
              <button disabled={saved} onClick={() => onAddVocab(en, fr)}
                className={cx('inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors', T.focus,
                  saved ? 'text-[#065F46] dark:text-emerald-300' : 'border border-slate-200 text-slate-600 hover:border-indigo-400 hover:text-indigo-700 dark:border-ink-700 dark:text-slate-300 dark:hover:text-indigo-300')}>
                {saved ? <><Check size={13} /> Dans le carnet</> : <><Plus size={13} /> Ajouter au carnet</>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  if (isSplit(unit)) {
    return (
      <div className="space-y-5">
        {header}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-1">{stimulus}</div>
          <div className="space-y-6">{questions}{vocab}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      {header}
      {stimulus}
      <div className="pt-1">{questions}</div>
      {vocab}
    </div>
  );
}
