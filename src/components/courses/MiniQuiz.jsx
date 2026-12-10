import React, { useMemo, useState } from 'react';
import { FlaskConical, RotateCcw, Check, ChevronDown } from 'lucide-react';
import QuestionBlock from '../QuestionBlock.jsx';
import { Button, Badge, cx, T } from '../ui.jsx';
import { makeRng, shuffle } from '../../engine/rng.js';

const LETTERS = ['A', 'B', 'C', 'D'];

function prepare(chapter, round) {
  const rand = makeRng(`course:${chapter.id}:${round}`);
  return chapter.quiz.map((q, i) => {
    const opts = shuffle(rand, q.options).map((op, k) => ({ ...op, letter: LETTERS[k] }));
    return { ...q, id: `${chapter.id}#${i}`, tag: q.tag || chapter.title, options: opts, answer: opts.findIndex((x) => x.ok) };
  });
}

export default function MiniQuiz({ chapter, best, onResult }) {
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  const [answers, setAnswers] = useState({});
  const [revealed, setRevealed] = useState(false);
  const qs = useMemo(() => prepare(chapter, round), [chapter, round]);
  const done = qs.every((q) => answers[q.id] !== undefined);
  const score = qs.filter((q) => answers[q.id] === q.answer).length;

  const check = () => { setRevealed(true); onResult(score); };
  const retry = () => { setRound((r) => r + 1); setAnswers({}); setRevealed(false); };

  return (
    <section className={cx(T.card, 'overflow-hidden')}>
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className={cx('flex w-full items-center gap-4 p-5 text-left transition-colors hover:bg-slate-50/60 dark:hover:bg-ink-850/50', T.focus)}>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30"><FlaskConical size={18} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Tester cette règle (3 questions)</span>
          <span className={cx('block text-sm', T.muted)}>Mini-quiz immédiat avec correction expliquée</span>
        </span>
        {best !== undefined && <Badge tone={best === 3 ? 'green' : 'slate'}>Meilleur : <span className="tabular-nums">{best}/3</span></Badge>}
        <ChevronDown size={18} className={cx('shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="fade-in space-y-8 border-t border-slate-100 p-5 sm:p-6 dark:border-ink-800">
          {qs.map((q, i) => (
            <QuestionBlock key={q.id} q={q} index={i + 1} selected={answers[q.id]} revealed={revealed}
              onSelect={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-ink-800">
            {revealed ? (
              <>
                <span className="text-sm font-semibold">
                  Score : <span className={cx('tabular-nums', score === 3 ? 'text-[#065F46] dark:text-emerald-300' : '')}>{score}/3</span>
                  <span className={cx('ml-2 font-normal', T.muted)}>{score === 3 ? 'Règle maîtrisée.' : 'Relisez la fiche et réessayez.'}</span>
                </span>
                <Button variant="secondary" onClick={retry}><RotateCcw size={16} /> Recommencer</Button>
              </>
            ) : (
              <>
                <span className={cx('text-sm tabular-nums', T.muted)}>{Object.keys(answers).length}/3 répondues</span>
                <Button disabled={!done} onClick={check}><Check size={17} /> Vérifier mes réponses</Button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
