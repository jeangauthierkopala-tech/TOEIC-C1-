import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, ChevronDown, Plus, Target, Timer } from 'lucide-react';
import AudioPlayer from './AudioPlayer.jsx';
import Analysis from './Analysis.jsx';
import { Passage, Scene, Graphic, Transcript } from './Stimulus.jsx';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Kbd, formatTime, pct, useHotkeys } from './ui.jsx';
import { PART_INFO } from '../data/index.js';
import { timeBudget } from '../engine/generator.js';
import { stopSpeech } from '../engine/speech.js';

// Animations volontairement courtes (0,15 s) : fluides sans freiner l'enchaînement.
const FAST = { duration: 0.15, ease: 'easeOut' };
const KEYS = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 };
function useWide() {
  const q = '(min-width: 1024px)';
  const [wide, setWide] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

const flatten = (units) => units.flatMap((u, ui) => u.questions.map((_, qi) => ({ ui, qi })));

function Option({ o, i, state, hideText, onClick }) {
  // state : idle | selected | correct | wrong | muted
  const showText = !hideText || state === 'correct' || state === 'wrong' || state === 'muted';
  return (
    <motion.button type="button" whileTap={{ scale: 0.98 }} transition={FAST} onClick={onClick} role="radio" aria-checked={state === 'selected'}
      className={cn('group flex w-full items-center gap-3 rounded-2xl border-2 px-4 text-left text-[16px] leading-snug outline-none transition-colors duration-150 focus-visible:ring-[3px] focus-visible:ring-ring/50',
        showText ? 'min-h-14 py-3' : 'h-16 justify-center',
        state === 'idle' && 'border-border bg-card hover:border-indigo-400 hover:bg-indigo-50/40 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-500/5',
        state === 'selected' && 'border-primary bg-indigo-50 dark:bg-indigo-500/10',
        state === 'correct' && 'border-success bg-success-soft text-success-ink dark:bg-emerald-500/10 dark:text-emerald-200',
        state === 'wrong' && 'border-danger bg-danger-soft text-danger-ink dark:bg-red-500/10 dark:text-red-200',
        state === 'muted' && 'border-border bg-card text-muted-foreground')}>
      <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold transition-colors duration-150',
        state === 'idle' && 'bg-muted text-muted-foreground group-hover:bg-indigo-100 group-hover:text-indigo-700 dark:group-hover:bg-indigo-500/20 dark:group-hover:text-indigo-200',
        state === 'selected' && 'bg-primary text-white',
        state === 'correct' && 'bg-success text-white',
        state === 'wrong' && 'bg-danger text-white',
        state === 'muted' && 'bg-muted')}>
        {state === 'correct' ? <Check size={16} strokeWidth={3} /> : state === 'wrong' ? <X size={16} strokeWidth={3} /> : o.letter}
      </span>
      {showText && <span className="min-w-0 flex-1">{o.t}</span>}
      {showText && state === 'idle' && <Kbd className="opacity-0 transition-opacity group-hover:opacity-100">{o.letter}</Kbd>}
    </motion.button>
  );
}

function UnitTimer({ budget, resetKey }) {
  const [t, setT] = useState(0);
  useEffect(() => { setT(0); const id = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(id); }, [resetKey]);
  const r = t / budget;
  return (
    <span title={`Temps conseillé : ${formatTime(budget)}`}
      className={cn('inline-flex items-center gap-1 text-sm tabular-nums', r >= 1 ? 'text-danger' : r >= 0.8 ? 'text-warning' : 'text-muted-foreground')}>
      <Timer size={14} /> {formatTime(t)}
    </span>
  );
}

function VocabChips({ unit, vocabSet, onAddVocab }) {
  if (!unit.vocab?.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {unit.vocab.map(([en, fr]) => {
        const saved = vocabSet.has(en.toLowerCase());
        return (
          <button key={en} disabled={saved} onClick={() => onAddVocab(en, fr)} title={fr}
            className={cn('inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors',
              saved ? 'border-success/40 bg-success-soft text-success-ink dark:bg-emerald-500/10 dark:text-emerald-300' : 'border-border bg-card hover:border-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300')}>
            {saved ? <Check size={14} /> : <Plus size={14} />} <span className="font-medium">{en}</span> <span className="text-muted-foreground">· {fr}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function FocusQuiz({
  kind, title, initialUnits, generator, timeLimit, draft, onDraft, onFinish, onExit,
  settings, onSettings, vocabSet, onAddVocab,
}) {
  const practice = kind === 'practice';
  const [units, setUnits] = useState(() => {
    if (initialUnits) return initialUnits;
    const u = generator?.();
    return u ? [u] : [];
  });
  const steps = useMemo(() => flatten(units), [units]);
  const [step, setStep] = useState(() => {
    if (!draft) return 0;
    if (Number.isInteger(draft.step)) return Math.min(draft.step, steps.length - 1);
    const s = steps.findIndex((x) => x.ui === (draft.index || 0));
    return Math.max(0, s);
  });
  const [answers, setAnswers] = useState(draft?.answers || {});
  const [detail, setDetail] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'submit' | 'exit'
  const [elapsed, setElapsed] = useState(draft?.seconds || 0);
  const [tab, setTab] = useState('text');
  const advanceTimer = useRef(null);
  const wide = useWide();
  const submitted = useRef(false);

  useEffect(() => { const id = setInterval(() => setElapsed((e) => e + 1), 1000); return () => clearInterval(id); }, []);
  useEffect(() => { onDraft?.({ step, answers, seconds: elapsed }); }, [step, answers]); // eslint-disable-line
  useEffect(() => () => { clearTimeout(advanceTimer.current); stopSpeech(); }, []);

  const cur = steps[step];
  const unit = cur && units[cur.ui];
  const q = unit?.questions[cur.qi];
  const prevUnit = step > 0 ? steps[step - 1].ui : -1;
  const firstOfUnit = cur && cur.qi === 0;
  const total = steps.length;
  const answered = Object.keys(answers).length;
  const isLast = step === total - 1;
  const revealed = practice && q && answers[q.id] !== undefined;
  const split = unit && !!(unit.passage || unit.passages);
  const remaining = timeLimit ? Math.max(0, timeLimit - elapsed) : null;

  // Sur mobile, un nouveau texte s'ouvre sur l'onglet « Texte », les questions suivantes sur « Question ».
  useEffect(() => { setTab(firstOfUnit ? 'text' : 'question'); setDetail(false); }, [step]); // eslint-disable-line

  const finish = () => {
    if (submitted.current) return;
    submitted.current = true;
    clearTimeout(advanceTimer.current);
    stopSpeech();
    if (practice) {
      const done = units.filter((u) => u.questions.every((x) => answers[x.id] !== undefined));
      onFinish(done, answers, elapsed);
    } else {
      onFinish(units, answers, elapsed);
    }
  };

  useEffect(() => { if (remaining === 0) finish(); }, [remaining]); // eslint-disable-line

  const goTo = (n) => {
    clearTimeout(advanceTimer.current);
    if (n < 0) return;
    if (n >= total) {
      if (practice) {
        const u = generator();
        if (!u) { finish(); return; }
        setUnits((us) => [...us, u]);
      } else return;
    }
    setStep(n);
    window.scrollTo({ top: 0 });
  };

  const submit = () => {
    if (answered < total && confirm !== 'submit') { setConfirm('submit'); return; }
    setConfirm(null);
    finish();
  };
  const next = () => {
    if (split && !wide && tab === 'text') { setTab('question'); window.scrollTo({ top: 0 }); return; }
    if (practice) { if (revealed) goTo(step + 1); return; }
    if (isLast) submit(); else goTo(step + 1);
  };

  const select = (i) => {
    if (!q || revealed) return;
    setAnswers((a) => ({ ...a, [q.id]: i }));
    if (!practice && settings.autoAdvance && !isLast) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(() => goTo(step + 1), 180);
    }
  };

  useHotkeys((e) => {
    if (confirm) return;
    const k = e.key.toLowerCase();
    if (k in KEYS && q && KEYS[k] < q.options.length) { e.preventDefault(); select(KEYS[k]); }
    else if (e.key === 'Enter') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowRight' && (!practice || revealed)) { e.preventDefault(); if (!isLast || practice) next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(step - 1); }
    else if (e.key === 'Escape') { e.preventDefault(); kind === 'mock' ? setConfirm('exit') : exit(); }
  }, [step, answers, confirm, q?.id, revealed, total]);

  const exit = () => {
    clearTimeout(advanceTimer.current);
    stopSpeech();
    if (practice) finish(); else onExit();
  };

  if (!unit) {
    return (
      <div className="mx-auto grid min-h-dvh max-w-md place-items-center px-4">
        <Card className="w-full p-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-secondary text-primary"><Target size={22} /></span>
          <p className="mt-4 text-lg font-semibold">Rien à revoir pour l'instant</p>
          <p className="mt-1 text-sm text-muted-foreground">Vos erreurs apparaîtront ici après quelques séries.</p>
          <Button className="mt-6 w-full" variant="outline" onClick={onExit}>Retour</Button>
        </Card>
      </div>
    );
  }

  const info = PART_INFO[unit.part];
  const listening = unit.part <= 4;
  const hideText = unit.part === 1 || unit.part === 2;
  const score = practice ? steps.filter((s) => { const x = units[s.ui].questions[s.qi]; return answers[x.id] === x.answer; }).length : 0;
  const optState = (i) => {
    const sel = answers[q.id] === i;
    if (!revealed) return sel ? 'selected' : 'idle';
    if (i === q.answer) return 'correct';
    return sel ? 'wrong' : 'muted';
  };
  const ok = revealed && answers[q.id] === q.answer;
  const lastOfUnit = cur.qi === unit.questions.length - 1;

  const question = (
    <motion.div key={q.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={FAST} className="space-y-4">
        {q.q
          ? <h2 className="text-lg font-medium leading-relaxed sm:text-xl">{q.q}</h2>
          : <p className="text-[15px] text-muted-foreground">{listening ? 'Écoutez, puis choisissez la bonne proposition.' : 'Choisissez la bonne réponse.'}</p>}
        <div role="radiogroup" aria-label={`Question ${step + 1}`}
          className={cn('grid gap-2.5', hideText && !revealed && (q.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'))}>
          {q.options.map((o, i) => <Option key={i} o={o} i={i} state={optState(i)} hideText={hideText} onClick={() => select(i)} />)}
        </div>

        <AnimatePresence>
          {revealed && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={FAST}
              className={cn('rounded-2xl border p-4', ok ? 'border-success/40 bg-success-soft/60 dark:bg-emerald-500/5' : 'border-danger/30 bg-danger-soft/60 dark:bg-red-500/5')}>
              <div className={cn('flex items-center gap-2 font-semibold', ok ? 'text-success-ink dark:text-emerald-300' : 'text-danger-ink dark:text-red-300')}>
                {ok ? <CircleCheck size={19} /> : <CircleX size={19} />}
                {ok ? 'Bonne réponse' : `Réponse correcte : ${q.options[q.answer].letter}`}
              </div>
              {q.exp && <p className="mt-1.5 text-[15px] leading-relaxed text-foreground/85">{q.exp}</p>}
              <button onClick={() => setDetail((d) => !d)} aria-expanded={detail}
                className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                {detail ? 'Masquer' : 'Voir'} l'analyse des pièges <ChevronDown size={15} className={cn('transition-transform duration-150', detail && 'rotate-180')} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        {revealed && detail && (
          <div className="space-y-4">
            <Analysis q={q} selected={answers[q.id]} />
            {listening && lastOfUnit && <Transcript unit={unit} />}
          </div>
        )}
        {revealed && lastOfUnit && unit.vocab?.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-muted-foreground">Vocabulaire clé · touchez pour l'ajouter au carnet</div>
            <VocabChips unit={unit} vocabSet={vocabSet} onAddVocab={onAddVocab} />
          </div>
        )}
    </motion.div>
  );

  const passages = split && (
    <div className="space-y-4">
      {unit.passage && <Passage p={unit.passage} />}
      {unit.passages?.map((p, i) => <Passage key={i} p={p} />)}
    </div>
  );

  const readingTab = split && !wide && tab === 'text';
  const nextLabel = readingTab ? 'Voir la question' : practice ? (revealed ? 'Continuer' : 'Choisissez une réponse') : isLast ? 'Terminer' : 'Suivant';

  return (
    <div className="min-h-dvh">
      {/* Barre supérieure minimale : quitter, progression, compteur, chrono */}
      <div className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-3 sm:px-6">
          <Button variant="ghost" size="icon" aria-label="Quitter" onClick={() => (kind === 'mock' ? setConfirm('exit') : exit())}><X size={20} /></Button>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="truncate">{title} · <span className="text-foreground/80">{info.short}</span></span>
              <span className="shrink-0 tabular-nums">
                {practice ? <>Score {score}/{answered}{answered > 0 && ` · ${pct(score, answered)} %`}</> : <><span className="font-semibold text-foreground">{step + 1}</span>/{total}</>}
              </span>
            </div>
            <Progress value={practice ? (answered === 0 ? 0 : (((answered - 1) % 10) + 1) * 10) : ((step + (answers[q.id] !== undefined ? 1 : 0)) / total) * 100} className="h-1" />
          </div>
          <div className="w-16 shrink-0 text-right">
            {remaining !== null
              ? <span className={cn('inline-flex items-center gap-1 text-sm font-semibold tabular-nums', remaining <= 60 ? 'text-danger' : remaining <= 300 ? 'text-warning' : 'text-muted-foreground')}><Timer size={14} />{formatTime(remaining)}</span>
              : settings.timer && !revealed ? <UnitTimer budget={timeBudget(unit)} resetKey={unit.uid} /> : null}
          </div>
        </div>
      </div>

      <main className={cn('mx-auto px-4 pb-32 pt-5 sm:px-6', split ? 'max-w-6xl' : 'max-w-2xl')}>
        {split ? (
          wide ? (
            <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-start gap-8">
              <div className="sticky top-20 max-h-[calc(100dvh-11rem)] overflow-y-auto pr-1">{passages}</div>
              <div>
                <div className="mb-3 text-xs font-medium text-muted-foreground">Question {cur.qi + 1} sur {unit.questions.length}</div>
                {question}
              </div>
            </div>
          ) : (
            /* Mobile : onglets Texte / Question pour ne jamais faire défiler entre les deux */
            <div>
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="mb-4 grid w-full grid-cols-2">
                  <TabsTrigger value="text">{unit.passages ? `Documents (${unit.passages.length})` : 'Texte'}</TabsTrigger>
                  <TabsTrigger value="question">Question {cur.qi + 1}/{unit.questions.length}</TabsTrigger>
                </TabsList>
              </Tabs>
              {tab === 'text' ? passages : question}
            </div>
          )
        ) : (
          <div className="space-y-5">
            {(listening || unit.scene || unit.graphic) && (
              <div className="space-y-3">
                {listening && (
                  <AudioPlayer key={unit.uid} compact autoPlay={prevUnit !== cur.ui} unit={unit} rate={settings.rate}
                    onRate={(rate) => onSettings({ rate })} strict={settings.strictAudio} revealed={revealed} />
                )}
                {unit.scene && <Scene text={unit.scene} />}
                {unit.graphic && <Graphic g={unit.graphic} />}
              </div>
            )}
            {unit.questions.length > 1 && <div className="text-xs font-medium text-muted-foreground">Question {cur.qi + 1} sur {unit.questions.length}</div>}
            {question}
          </div>
        )}
      </main>

      {/* Barre d'action fixe, dans la zone du pouce */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/60 bg-background/90 pb-safe backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Button variant="outline" size="icon" className="size-12 rounded-2xl" aria-label="Question précédente" disabled={step === 0} onClick={() => goTo(step - 1)}><ArrowLeft size={20} /></Button>
          <div className="hidden flex-1 items-center justify-center gap-4 text-xs text-muted-foreground md:flex">
            <span className="inline-flex items-center gap-1"><Kbd>A</Kbd>–<Kbd>D</Kbd> répondre</span>
            <span className="inline-flex items-center gap-1"><Kbd>Entrée</Kbd> {practice ? 'continuer' : isLast ? 'terminer' : 'suivant'}</span>
            {listening && <span className="inline-flex items-center gap-1"><Kbd>Espace</Kbd> audio</span>}
          </div>
          <Button size="lg" className="h-12 flex-1 rounded-2xl md:max-w-xs md:flex-none md:px-8" variant={!practice && isLast ? 'default' : practice && revealed ? 'default' : 'dark'}
            disabled={practice && !revealed && !readingTab} onClick={next}>
            {nextLabel} {(!practice || revealed || readingTab) && (isLast && !practice ? <Check size={18} /> : <ArrowRight size={18} />)}
          </Button>
        </div>
      </div>

      <Dialog open={confirm === 'submit'} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{total - answered} question{total - answered > 1 ? 's' : ''} sans réponse</DialogTitle>
            <DialogDescription>Au TOEIC, une réponse au hasard vaut mieux qu'une case vide : il n'y a pas de pénalité.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => { setConfirm(null); goTo(steps.findIndex((s) => answers[units[s.ui].questions[s.qi].id] === undefined)); }}>Revenir aux questions</Button>
            <Button onClick={submit}>Valider quand même</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={confirm === 'exit'} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quitter le test blanc ?</DialogTitle>
            <DialogDescription>Vos réponses ne seront pas enregistrées. Vous pouvez aussi terminer maintenant pour voir la correction.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => { setConfirm(null); stopSpeech(); onExit(); }}>Quitter sans enregistrer</Button>
            <Button variant="outline" onClick={() => { setConfirm(null); finish(); }}>Terminer et corriger</Button>
            <Button onClick={() => setConfirm(null)}>Continuer le test</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
