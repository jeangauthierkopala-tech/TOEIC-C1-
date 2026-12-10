import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, CircleCheck, Dumbbell, Timer, Target, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Kbd, pct, useHotkeys } from './ui.jsx';
import { MOCK_MINUTES } from '../engine/generator.js';

const FAST = { duration: 0.18, ease: 'easeOut' };

function ModeCard({ icon: Icon, title, desc, meta, onClick, tone = 'slate', disabled }) {
  return (
    <motion.button whileHover={disabled ? undefined : { y: -2 }} whileTap={disabled ? undefined : { scale: 0.98 }} transition={FAST}
      onClick={onClick} disabled={disabled}
      className="group flex w-full items-center gap-4 rounded-2xl border border-border bg-card p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition-colors duration-150 hover:border-indigo-300 focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60 sm:flex-col sm:items-start sm:p-5 dark:shadow-none dark:hover:border-indigo-500/40">
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl',
        tone === 'red' ? 'bg-danger-soft text-danger dark:bg-red-500/10' : tone === 'amber' ? 'bg-warning-soft text-warning dark:bg-amber-500/10' : 'bg-secondary text-primary')}>
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[15px] font-semibold">{title}{meta}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{desc}</span>
      </span>
      <ArrowRight size={18} className="shrink-0 text-muted-foreground/60 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary sm:hidden" />
    </motion.button>
  );
}

export default function Home({ dateLabel, number, todayRecord, hasDraft, streak, errorCount, onStartDaily, onViewDaily, onPractice, onMock, onErrors }) {
  const start = todayRecord ? onViewDaily : onStartDaily;
  useHotkeys((e) => { if (e.key === 'Enter') { e.preventDefault(); start(); } }, [todayRecord]);

  return (
    <div className="mx-auto max-w-3xl px-4 pb-28 pt-6 sm:px-6 sm:pt-12 md:pb-16">
      {/* Action principale unique */}
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={FAST}>
        <Card className="relative overflow-hidden p-6 sm:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground"><span className="inline-block first-letter:uppercase">{dateLabel}</span></span>
              <Badge variant="amber" className="text-[13px]"><Flame size={14} /> {streak > 0 ? `${streak} jour${streak > 1 ? 's' : ''} de suite` : 'Lancez votre série'}</Badge>
            </div>
            <h1 className="mt-5 text-[32px] font-semibold leading-tight tracking-tight sm:text-5xl">
              Défi du jour <span className="tabular-nums text-primary">#{number}</span>
            </h1>
            <p className="mt-2 text-base text-muted-foreground sm:text-lg">20 questions · environ 15 minutes · les mêmes pour tout le monde</p>

            {todayRecord ? (
              <div className="mt-8 space-y-4">
                <div className="flex items-center gap-2 text-base font-medium text-success-ink dark:text-emerald-300">
                  <CircleCheck size={20} /> Terminé : <span className="tabular-nums">{todayRecord.correct}/{todayRecord.total}</span>
                  <span className="tabular-nums text-muted-foreground">({pct(todayRecord.correct, todayRecord.total)} %)</span>
                </div>
                <Button size="xl" variant="outline" className="w-full sm:w-auto" onClick={onViewDaily}>Voir la correction et partager <ArrowRight size={18} /></Button>
                <p className="text-sm text-muted-foreground">Prochain défi à minuit.</p>
              </div>
            ) : (
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button size="xl" className="w-full text-[17px] sm:w-auto" onClick={onStartDaily}>
                  <Play size={18} fill="currentColor" /> {hasDraft ? 'Reprendre le défi du jour' : 'Commencer le défi du jour'}
                </Button>
                <span className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:inline-flex"><Kbd>Entrée</Kbd></span>
              </div>
            )}
          </div>
        </Card>
      </motion.div>

      {/* Modes secondaires */}
      <div className="mt-4 grid gap-3 sm:mt-6 sm:grid-cols-3">
        <ModeCard icon={Dumbbell} title="Entraînement libre" desc="Une partie au choix, correction immédiate" onClick={onPractice} />
        <ModeCard icon={Timer} tone="amber" title="Test blanc" desc={`31 questions · ${MOCK_MINUTES} min chrono`} onClick={onMock} />
        <ModeCard icon={Target} tone="red" title="Mes erreurs" onClick={onErrors} disabled={!errorCount}
          desc={errorCount ? 'Refaire les questions ratées' : 'Rien à revoir pour le moment'}
          meta={errorCount > 0 && <span className="rounded-full bg-danger px-2 py-0.5 text-xs font-semibold tabular-nums text-white">{errorCount}</span>} />
      </div>

      <p className="mt-10 text-center text-xs text-muted-foreground">Questions originales au format TOEIC · non affilié à ETS</p>
    </div>
  );
}
