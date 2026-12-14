// Audio TOEIC : MP3 pré-générés avec des voix neuronales (public/audio, voir scripts/gen-audio.py),
// avec repli sur l'API Web Speech (SpeechSynthesis) pour les contenus sans MP3
// (unités générées par template, nouvelles questions pas encore enregistrées, texte modifié).
import AUDIO from '../data/audio-manifest.json';
import { segKey, LETTER_TEXT } from './voices.js';

const FEMALE = /(female|samantha|karen|moira|tessa|victoria|serena|kate|susan|zira|hazel|libby|sonia|natasha|jenny|aria|clara|catherine|allison|ava|joanna|kendra|salli|olivia|amy|emma|nicole|linda|heather|michelle|sara|ana|jane)/i;
const MALE = /(male|daniel|alex|fred|tom|oliver|thomas|george|ryan|guy|liam|william|david|mark|james|aaron|arthur|gordon|lee|russell|brian|matthew|joey|justin|eric|christopher|roger|steffan)/i;

export const ACCENT_LABEL = { 'en-US': 'US', 'en-GB': 'UK', 'en-AU': 'AU', 'en-CA': 'CA' };
export const ACCENT_FLAG = { 'en-US': '🇺🇸', 'en-GB': '🇬🇧', 'en-AU': '🇦🇺', 'en-CA': '🇨🇦' };

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
const audioSupported = () => typeof window !== 'undefined' && typeof window.Audio === 'function';
export const hasMp3 = (unit) => Boolean(AUDIO[unit?.id]) && audioSupported();
// Accents réellement entendus : ceux des MP3 quand ils existent.
export const unitVoices = (unit) => AUDIO[unit?.id]?.v || unit?.voices || {};

let voicesPromise = null;
export function loadVoices() {
  if (!speechSupported()) return Promise.resolve([]);
  if (voicesPromise) return voicesPromise;
  voicesPromise = new Promise((resolve) => {
    const get = () => window.speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
    const now = get();
    if (now.length) return resolve(now);
    const done = () => resolve(get());
    window.speechSynthesis.addEventListener?.('voiceschanged', done, { once: true });
    setTimeout(done, 1500);
  });
  return voicesPromise;
}

const norm = (lang) => lang.replace('_', '-').toLowerCase();

// Choisit une voix pour un accent et un genre supposé (M/W) ; repli sur toute voix anglaise.
export function chooseVoice(voices, accent, gender) {
  const byAccent = voices.filter((v) => norm(v.lang) === accent.toLowerCase());
  const pool = byAccent.length ? byAccent : voices;
  const re = gender === 'W' ? FEMALE : gender === 'M' ? MALE : null;
  const gendered = re ? pool.filter((v) => re.test(v.name) && !(gender === 'M' && FEMALE.test(v.name))) : [];
  const ranked = (gendered.length ? gendered : pool).slice().sort((a, b) => score(b) - score(a));
  return { voice: ranked[0] || null, exact: byAccent.length > 0 };
}

// Les voix « naturelles » / en ligne sonnent nettement mieux.
function score(v) {
  let s = 0;
  if (/natural|neural|online|premium|enhanced/i.test(v.name)) s += 3;
  if (/google/i.test(v.name)) s += 2;
  if (v.localService === false) s += 1;
  return s;
}

const genderOf = (speaker) => (speaker?.startsWith('W') ? 'W' : speaker?.startsWith('M') ? 'M' : null);

// Construit la file d'énoncés d'une unité (script + options lues pour Parts 1 et 2).
export function buildQueue(unit) {
  const q = [];
  if (unit.part === 1) {
    unit.questions[0].options.forEach((o) => q.push({ s: 'R', t: `${o.letter}. ${o.t}`, segs: [LETTER_TEXT[o.letter], o.t], pause: 700 }));
  } else if (unit.part === 2) {
    unit.script.forEach((l) => q.push({ s: l.s, t: l.t, pause: 900 }));
    unit.questions[0].options.forEach((o) => q.push({ s: 'R', t: `${o.letter}. ${o.t}`, segs: [LETTER_TEXT[o.letter], o.t], pause: 700 }));
  } else {
    (unit.script || []).forEach((l) => q.push({ s: l.s, t: l.t, pause: 450 }));
  }
  return q;
}

// Découpe en phrases : contourne la coupure des longs énoncés dans Chrome.
const sentences = (t) => t.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) || [t];

export function play(unit, { rate = 0.95, onLine, onProgress, onEnd, onError } = {}) {
  let cancelled = false;
  const synth = speechSupported() ? window.speechSynthesis : null;
  synth?.cancel();
  const meta = hasMp3(unit) ? AUDIO[unit.id] : null;
  let el = null;
  let unlocked = Promise.resolve(false);
  if (meta) {
    // play() est appelé tout de suite (dans le geste de l'utilisateur, exigé par iOS) ;
    // le fichier commence par un silence, puis on se positionne sur chaque segment.
    el = new Audio(`audio/${unit.id}.mp3`);
    el.preload = 'auto';
    el.preservesPitch = true;
    unlocked = el.play().then(() => true, (e) => (e?.name === 'NotAllowedError' ? 'blocked' : false));
  }

  // Lecture TTS d'un énoncé (repli).
  const speakTts = async (item, base, total) => {
    if (!synth) return;
    const voices = await loadVoices();
    const readerGender = unit.part === 2 && genderOf(unit.script?.[0]?.s) === 'W' ? 'M' : 'W';
    const accent = unitVoices(unit)[item.s] || 'en-US';
    const gender = item.s === 'R' ? readerGender : genderOf(item.s);
    const { voice } = chooseVoice(voices, accent, gender);
    let done = base;
    for (const part of sentences(item.t)) {
      if (cancelled) break;
      const b = done;
      await speakOne(part, {
        voice, lang: accent, rate, pitch: gender === 'W' ? 1.05 : gender === 'M' ? 0.92 : 1,
        onBoundary: (ci) => onProgress?.(Math.min(1, (b + ci) / total)),
      });
      done += part.length + 1;
    }
  };

  const run = async () => {
    const queue = buildQueue(unit);
    const total = queue.reduce((n, it) => n + it.t.length, 0) || 1;
    let useMp3 = false;
    if (meta) {
      const ok = await unlocked;
      if (ok === 'blocked') { onError?.('blocked'); return; }
      useMp3 = ok && !cancelled;
      if (useMp3) el.pause();
    }
    let done = 0;
    onProgress?.(0);
    for (let i = 0; i < queue.length && !cancelled; i++) {
      const item = queue[i];
      onLine?.(i, item.s);
      const ranges = useMp3 ? (item.segs || [item.t]).map((t) => meta.seg[segKey(meta.k[item.s] || '', t)]) : [];
      if (useMp3 && ranges.every(Boolean)) {
        const base = done;
        const len = ranges.reduce((n, [a, b]) => n + (b - a), 0) || 1;
        let acc = 0;
        for (const r of ranges) {
          if (cancelled) break;
          const a0 = acc;
          await playRange(el, r, rate, () => cancelled,
            (f) => onProgress?.(Math.min(1, (base + ((a0 + f * (r[1] - r[0])) / len) * item.t.length) / total)));
          acc += r[1] - r[0];
        }
      } else {
        await speakTts(item, done, total);
      }
      done += item.t.length;
      onProgress?.(Math.min(1, done / total));
      if (!cancelled) await new Promise((r) => setTimeout(r, item.pause));
    }
    if (!cancelled) { onProgress?.(1); onEnd?.(); }
  };
  run();
  return {
    cancel: () => {
      cancelled = true;
      synth?.cancel();
      if (el) { el.pause(); el.removeAttribute('src'); el.load(); }
    },
  };
}

// Joue l'intervalle [start, end] (secondes) du MP3, à la vitesse donnée, sans changer la hauteur.
function playRange(el, [start, end], rate, isCancelled, onFrac) {
  return new Promise((resolve) => {
    let finished = false;
    let iv = null;
    let guard = null;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearInterval(iv);
      clearTimeout(guard);
      el.pause();
      resolve();
    };
    el.playbackRate = rate;
    try { el.currentTime = Math.max(0, start - 0.02); } catch { /* seek impossible : on lit depuis la position courante */ }
    el.play().catch(finish);
    iv = setInterval(() => {
      if (isCancelled()) return finish();
      const t = el.currentTime;
      onFrac(Math.max(0, Math.min(1, (t - start) / (end - start || 1))));
      if (t >= end + 0.05 || el.ended) finish();
    }, 25);
    guard = setTimeout(finish, ((end - start) / rate) * 1000 + 10000);
  });
}

function speakOne(text, { voice, lang, rate, pitch, onBoundary }) {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice?.lang || lang;
    u.rate = rate;
    u.pitch = pitch;
    u.onend = resolve;
    u.onerror = resolve;
    u.onboundary = (e) => onBoundary?.(e.charIndex || 0);
    window.speechSynthesis.speak(u);
    // Sécurité : certains navigateurs n'émettent jamais onend.
    setTimeout(resolve, 2000 + (text.length * 120) / rate);
  });
}

export function stopSpeech() {
  if (speechSupported()) window.speechSynthesis.cancel();
}
