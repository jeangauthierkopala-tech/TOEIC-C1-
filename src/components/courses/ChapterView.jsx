import React from 'react';
import { ArrowLeft, ArrowRight, CircleCheck, Circle, Dumbbell } from 'lucide-react';
import Block from './Blocks.jsx';
import MiniQuiz from './MiniQuiz.jsx';
import { Button, Badge, cx, T } from '../ui.jsx';
import { CHAPTERS } from '../../data/courses/index.js';
import { PRACTICE_MODES } from '../../engine/generator.js';

export default function ChapterView({ chapter, progress, onOpen, onMaster, onQuizResult, onPractice, vocabSet, onAddVocab }) {
  const i = CHAPTERS.findIndex((c) => c.id === chapter.id);
  const prev = CHAPTERS[i - 1];
  const next = CHAPTERS[i + 1];
  const mastered = !!progress.mastered[chapter.id];
  const mode = PRACTICE_MODES.find((m) => m.id === chapter.practice);

  return (
    <article className="fade-in min-w-0" key={chapter.id}>
      <div className={cx('text-xs font-medium', T.muted)}>Module {chapter.moduleIndex + 1} · {chapter.moduleTitle}</div>
      <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-[34px] dark:text-white">{chapter.title}</h1>
      <p className="mt-3 max-w-[65ch] text-[17px] leading-relaxed text-slate-600 dark:text-slate-300">{chapter.summary}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {mastered && <Badge tone="green"><CircleCheck size={12} /> Maîtrisé</Badge>}
        {chapter.tags.slice(0, 6).map((t) => <Badge key={t}>{t}</Badge>)}
      </div>

      <div className="mt-10 space-y-8">
        {chapter.blocks.map((b, k) => <Block key={k} b={b} vocabSet={vocabSet} onAddVocab={onAddVocab} />)}
      </div>

      <div className="mt-12 space-y-4">
        <MiniQuiz chapter={chapter} best={progress.quiz[chapter.id]} onResult={(s) => onQuizResult(chapter.id, s)} />

        <div className={cx(T.card, 'flex flex-wrap items-center gap-3 p-5')}>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{mastered ? 'Chapitre maîtrisé' : 'Vous avez bien assimilé cette fiche ?'}</div>
            <div className={cx('text-sm', T.muted)}>{mastered ? 'Il compte dans votre progression globale.' : 'Marquez-le pour suivre votre programme de révision.'}</div>
          </div>
          {mode && (
            <Button variant="secondary" onClick={() => onPractice(mode)}><Dumbbell size={16} /> S'entraîner ({mode.label.split(' · ')[0]})</Button>
          )}
          <Button variant={mastered ? 'secondary' : 'primary'} onClick={() => onMaster(chapter.id, !mastered)}>
            {mastered ? <><Circle size={16} /> Retirer « maîtrisé »</> : <><CircleCheck size={16} /> Marquer comme maîtrisé</>}
          </Button>
        </div>
      </div>

      <nav className="mt-10 grid gap-3 sm:grid-cols-2" aria-label="Chapitres voisins">
        {prev ? (
          <button onClick={() => onOpen(prev.id)} className={cx(T.card, T.focus, 'p-4 text-left transition-colors hover:border-indigo-300 dark:hover:border-indigo-500/40')}>
            <span className={cx('inline-flex items-center gap-1 text-xs', T.muted)}><ArrowLeft size={13} /> Précédent</span>
            <span className="mt-1 block text-sm font-semibold">{prev.title}</span>
          </button>
        ) : <span />}
        {next && (
          <button onClick={() => onOpen(next.id)} className={cx(T.card, T.focus, 'p-4 text-right transition-colors hover:border-indigo-300 dark:hover:border-indigo-500/40')}>
            <span className={cx('inline-flex items-center gap-1 text-xs', T.muted)}>Suivant <ArrowRight size={13} /></span>
            <span className="mt-1 block text-sm font-semibold">{next.title}</span>
          </button>
        )}
      </nav>
    </article>
  );
}
