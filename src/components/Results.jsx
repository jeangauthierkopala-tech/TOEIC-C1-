import React, { useMemo } from 'react';
import { Headphones, BookOpen, Clock, ArrowLeft } from 'lucide-react';
import UnitView from './UnitView.jsx';
import ShareButton from './ShareButton.jsx';
import { Button, Card, Badge, SectionTitle, pct, formatTime, cx, T } from './ui.jsx';
import { PART_INFO } from '../data/index.js';

function ScoreRing({ value }) {
  const r = 52, c = 2 * Math.PI * r;
  const color = value >= 90 ? '#10B981' : value >= 70 ? '#4F46E5' : value >= 50 ? '#D97706' : '#EF4444';
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
      <circle cx="60" cy="60" r={r} fill="none" strokeWidth="9" className="stroke-slate-200 dark:stroke-ink-800" />
      <circle cx="60" cy="60" r={r} fill="none" strokeWidth="9" strokeLinecap="round" stroke={color}
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} style={{ transition: 'stroke-dashoffset .8s ease-out' }} />
    </svg>
  );
}

export default function Results({ title, units, answers, record, shareText, onHome, backLabel = "Retour à l'accueil", settings, onSettings, vocabSet, onAddVocab }) {
  const byPart = useMemo(() => {
    const m = {};
    units.forEach((u) => u.questions.forEach((q) => {
      m[u.part] = m[u.part] || { c: 0, t: 0 };
      m[u.part].t += 1; if (answers[q.id] === q.answer) m[u.part].c += 1;
    }));
    return m;
  }, [units, answers]);
  const skill = (a, b) => Object.entries(byPart).filter(([p]) => p >= a && p <= b).reduce((s, [, v]) => ({ c: s.c + v.c, t: s.t + v.t }), { c: 0, t: 0 });
  const L = skill(1, 4), R = skill(5, 7);
  const p = pct(record.correct, record.total);
  const verdict = p >= 90 ? { t: 'Niveau C1 solide', d: 'Visez la régularité : c\'est elle qui sécurise un 945+.', tone: 'green' }
    : p >= 75 ? { t: 'Bon niveau', d: 'Chaque erreur ci-dessous est un point à gagner vers 945.', tone: 'indigo' }
      : { t: 'Des lacunes ciblées', d: 'Relisez chaque analyse : les pièges reviennent toujours.', tone: 'amber' };
  let n = 1;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <div className="relative grid place-items-center">
            <ScoreRing value={p} />
            <div className="absolute text-center">
              <div className="text-3xl font-semibold tabular-nums tracking-tight">{record.correct}<span className="text-lg text-slate-400">/{record.total}</span></div>
              <div className="text-xs font-medium tabular-nums text-slate-500">{p} %</div>
            </div>
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className={cx('text-xs font-medium', T.muted)}>{title}</div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{verdict.t}</h1>
            <p className={cx('mt-1', T.muted)}>{verdict.d}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
              <Badge><Headphones size={12} /> Listening <span className="tabular-nums">{L.c}/{L.t}</span></Badge>
              <Badge><BookOpen size={12} /> Reading <span className="tabular-nums">{R.c}/{R.t}</span></Badge>
              <Badge><Clock size={12} /> <span className="tabular-nums">{formatTime(record.seconds || 0)}</span></Badge>
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-3 border-t border-slate-100 pt-6 dark:border-ink-800">
          {Object.entries(byPart).map(([part, v]) => (
            <div key={part} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_3rem] items-center gap-3 text-sm sm:grid-cols-[13rem_minmax(0,1fr)_3rem]">
              <span className="truncate text-slate-600 dark:text-slate-300">{PART_INFO[part].short} · {PART_INFO[part].name}</span>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-ink-800">
                <div className={cx('h-full rounded-full', v.c === v.t ? 'bg-[#10B981]' : v.c / v.t >= 0.5 ? 'bg-indigo-600 dark:bg-indigo-500' : 'bg-[#EF4444]')} style={{ width: `${Math.max(4, pct(v.c, v.t))}%` }} />
              </div>
              <span className="text-right tabular-nums text-slate-500">{v.c}/{v.t}</span>
            </div>
          ))}
        </div>
      </Card>

      {shareText && (
        <Card className="mt-6 p-6">
          <SectionTitle>Partager avec vos amis</SectionTitle>
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <pre className="overflow-x-auto rounded-xl bg-slate-50 p-4 text-sm leading-6 dark:bg-ink-850">{shareText}</pre>
            <ShareButton text={shareText} />
          </div>
        </Card>
      )}

      <div className="mt-12"><SectionTitle>Correction détaillée</SectionTitle></div>
      <div className="space-y-6">
        {units.map((u) => {
          const start = n; n += u.questions.length;
          return (
            <div key={u.uid} className="rounded-3xl border border-slate-200/70 bg-slate-100/40 p-4 sm:p-6 dark:border-ink-800 dark:bg-ink-900/40">
              <UnitView unit={u} answers={answers} onAnswer={() => {}} revealed keyboard={false} settings={settings} onSettings={onSettings} startIndex={start} vocabSet={vocabSet} onAddVocab={onAddVocab} />
            </div>
          );
        })}
      </div>

      <div className="mt-12 flex justify-center">
        <Button variant="secondary" onClick={onHome}><ArrowLeft size={16} /> {backLabel}</Button>
      </div>
    </div>
  );
}
