import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, AlertTriangle, Lock } from 'lucide-react';
import { play, stopSpeech, speechSupported, hasMp3, unitVoices, ACCENT_LABEL, ACCENT_FLAG, loadVoices } from '../engine/speech.js';
import { Badge, Kbd, Segmented, cx, T, useHotkeys } from './ui.jsx';
import { PART_INFO } from '../data/index.js';

const SPEEDS = [{ value: 0.9, label: '0.9×' }, { value: 1, label: '1.0×' }, { value: 1.15, label: '1.15×' }];
const SPEAKER = { M: 'Homme', W: 'Femme', M2: 'Homme 2', W2: 'Femme 2', N: 'Narrateur', R: 'Propositions' };

function Wave({ active }) {
  return (
    <div className="flex h-7 items-center gap-[3px]" aria-hidden>
      {Array.from({ length: 18 }, (_, i) => (
        <span key={i}
          className={cx('w-[3px] origin-center rounded-full transition-colors', active ? 'animate-wave bg-indigo-500' : 'bg-slate-300 dark:bg-ink-700')}
          style={{ height: `${10 + ((i * 7) % 18)}px`, animationDelay: `${(i % 6) * 0.11}s`, transform: active ? undefined : 'scaleY(.45)' }} />
      ))}
    </div>
  );
}

export default function AudioPlayer({ unit, rate, onRate, strict, revealed, hotkey = true, compact = false, autoPlay = false }) {
  const [state, setState] = useState('idle'); // idle | playing | done
  const [plays, setPlays] = useState(0);
  const [progress, setProgress] = useState(0);
  const [speaker, setSpeaker] = useState(null);
  const [voiceCount, setVoiceCount] = useState(null);
  const ctrl = useRef(null);

  useEffect(() => { loadVoices().then((v) => setVoiceCount(v.length)); }, []);
  useEffect(() => { setState('idle'); setPlays(0); setProgress(0); setSpeaker(null); return () => { ctrl.current?.cancel(); stopSpeech(); }; }, [unit.uid]);

  const mp3 = hasMp3(unit);
  const supported = mp3 || speechSupported();
  // Lecture automatique à l'arrivée sur un nouveau bloc (si l'utilisateur a déjà interagi avec la page).
  useEffect(() => {
    if (!autoPlay || !supported || revealed) return undefined;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return undefined;
    const id = setTimeout(() => start(), 250);
    return () => clearTimeout(id);
  }, [unit.uid, autoPlay]); // eslint-disable-line
  const locked = strict && plays >= 1 && !revealed && state !== 'playing';
  const start = () => {
    if (locked) return;
    ctrl.current?.cancel();
    setState('playing');
    setPlays((p) => p + 1);
    ctrl.current = play(unit, {
      rate,
      onProgress: setProgress,
      onLine: (_, s) => setSpeaker(s),
      onEnd: () => { setState('done'); setSpeaker(null); },
      // Lecture automatique refusée par le navigateur : on revient à l'état initial.
      onError: () => { setState('idle'); setSpeaker(null); setPlays((p) => Math.max(0, p - 1)); },
    });
  };
  const stop = () => { ctrl.current?.cancel(); setState('done'); setSpeaker(null); };
  const toggle = () => (state === 'playing' ? stop() : start());

  useHotkeys((e) => { if (hotkey && e.code === 'Space' && supported) { e.preventDefault(); toggle(); } }, [state, locked, rate, unit.uid, hotkey]);

  if (!supported) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-[#D97706]/30 bg-[#FFFBEB] p-4 text-sm text-[#92400E] dark:bg-amber-500/10 dark:text-amber-200">
        <AlertTriangle size={16} /> Ce navigateur ne gère pas la synthèse vocale. Le script s'affichera à la correction.
      </div>
    );
  }

  const voices = unitVoices(unit);
  const accents = [...new Set(Object.values(voices))];
  const status = state === 'playing'
    ? `${SPEAKER[speaker] || 'Lecture'}${speaker && voices[speaker] ? ` · ${ACCENT_LABEL[voices[speaker]]}` : ''}`
    : locked ? 'Écoute unique utilisée' : plays ? 'Écoute terminée' : 'Prêt à écouter';

  if (compact) {
    return (
      <div className={cx(T.card, 'flex items-center gap-3 p-3')}>
        <button onClick={toggle} disabled={locked} aria-label={state === 'playing' ? 'Pause' : plays ? 'Réécouter' : 'Écouter'}
          className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-full text-white shadow-md transition-all duration-150 disabled:opacity-40', T.focus,
            state === 'playing' ? 'bg-slate-900 dark:bg-white dark:text-slate-900' : 'bg-primary shadow-indigo-600/30 hover:bg-primary/90')}>
          {locked ? <Lock size={17} /> : state === 'playing' ? <Pause size={18} fill="currentColor" /> : plays ? <RotateCcw size={17} /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs">
            <span className="truncate font-medium">{status}</span>
            <span className="ml-auto shrink-0 text-sm leading-none" title={accents.map((a) => ACCENT_LABEL[a]).join(', ')}>{accents.map((a) => ACCENT_FLAG[a]).join(' ')}</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-linear" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        </div>
        <Segmented size="sm" value={rate} options={SPEEDS} onChange={onRate} className="hidden sm:inline-flex" />
      </div>
    );
  }

  return (
    <div className={cx(T.card, 'p-4 sm:p-5')}>
      <div className="flex items-center gap-4">
        <button onClick={toggle} disabled={locked} aria-label={state === 'playing' ? 'Pause' : plays ? 'Réécouter' : 'Écouter'}
          className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-full text-white shadow-md transition-all disabled:opacity-40', T.focus,
            state === 'playing' ? 'bg-slate-900 dark:bg-white dark:text-slate-900' : 'bg-indigo-600 shadow-indigo-600/30 hover:scale-105 hover:bg-indigo-500')}>
          {locked ? <Lock size={18} /> : state === 'playing' ? <Pause size={20} fill="currentColor" /> : plays ? <RotateCcw size={19} /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">Audio · {PART_INFO[unit.part].short}</div>
              <div className={cx('truncate text-xs', T.muted)}>{status}</div>
            </div>
            <div className="hidden sm:block"><Wave active={state === 'playing'} /></div>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/70 dark:bg-ink-800">
              <div className="h-full rounded-full bg-indigo-600 transition-[width] duration-300 ease-linear dark:bg-indigo-500" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
            <span className={cx('w-9 text-right text-xs tabular-nums', T.muted)}>{Math.round(progress * 100)}%</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-ink-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {accents.map((a) => <Badge key={a}><span className="text-sm leading-none">{ACCENT_FLAG[a]}</span> {ACCENT_LABEL[a]} Accent</Badge>)}
          {mp3 ? <Badge>Voix naturelles</Badge> : voiceCount === 0 && <Badge tone="amber">Aucune voix anglaise installée</Badge>}
          {plays > 0 && <span className={cx('ml-1 text-xs tabular-nums', T.muted)}>{plays} écoute{plays > 1 ? 's' : ''}</span>}
        </div>
        <div className="flex items-center gap-2">
          {hotkey && <span className={cx('hidden items-center gap-1 text-xs sm:flex', T.muted)}><Kbd>Espace</Kbd></span>}
          <Segmented size="sm" value={rate} options={SPEEDS} onChange={onRate} />
        </div>
      </div>
    </div>
  );
}
