// Persistance locale (localStorage), tolérante aux navigateurs qui la bloquent.
import { localDateKey, previousDateKey } from './rng.js';

const KEY = 'toeic.v1';

export const DEFAULT_STATE = {
  settings: { timer: true, rate: 1, strictAudio: false, autoAdvance: true },
  daily: {},          // { 'AAAA-MM-JJ': { correct, total, marks, byPart, seconds, answers } }
  history: [],        // [{ at, date, mode, correct, total }]
  errors: { tags: {}, units: {} },
  partStats: {},      // { [part]: { answered, correct } }
  vocab: [],          // [{ en, fr, box, due, added }]
  courses: { mastered: {}, quiz: {} }, // Cours & Essentiels : { mastered: {id: ts}, quiz: {id: meilleur score /3} }
};

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATE;
    const s = JSON.parse(raw);
    const settings = { ...DEFAULT_STATE.settings, ...s.settings };
    if (![0.9, 1, 1.15].includes(settings.rate)) settings.rate = 1; // anciennes valeurs libres
    return { ...DEFAULT_STATE, ...s, settings, errors: { ...DEFAULT_STATE.errors, ...s.errors },
      courses: { mastered: {}, quiz: {}, ...s.courses } };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* stockage indisponible */ }
}

export function storageAvailable() {
  try { localStorage.setItem('toeic.t', '1'); localStorage.removeItem('toeic.t'); return true; } catch { return false; }
}

export function computeStreak(daily, today = localDateKey()) {
  let d = daily[today] ? today : previousDateKey(today);
  let n = 0;
  while (daily[d]) { n += 1; d = previousDateKey(d); }
  return n;
}

export function bestStreak(daily) {
  const keys = Object.keys(daily).sort();
  let best = 0, cur = 0, prev = null;
  for (const k of keys) {
    cur = prev && previousDateKey(k) === prev ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = k;
  }
  return best;
}

// Enregistre les résultats d'une série de questions corrigées.
export function recordResults(state, units, answers, { mode, dateKey, seconds }) {
  const s = structuredClone(state);
  let correct = 0, total = 0;
  const byPart = {};
  const marks = [];
  for (const u of units) {
    const key = u.templateId || u.id;
    const unitOk = u.questions.every((q) => answers[q.id] === q.answer);
    // Révision des erreurs : un bloc entièrement réussi sort de la liste « à revoir ».
    if (unitOk && s.errors.units[key]) delete s.errors.units[key];
    for (const q of u.questions) {
      const ok = answers[q.id] === q.answer;
      total += 1; if (ok) correct += 1;
      marks.push({ part: u.part, ok });
      byPart[u.part] = byPart[u.part] || { answered: 0, correct: 0 };
      byPart[u.part].answered += 1; if (ok) byPart[u.part].correct += 1;
      const ps = (s.partStats[u.part] = s.partStats[u.part] || { answered: 0, correct: 0 });
      ps.answered += 1; if (ok) ps.correct += 1;
      if (!ok) {
        const t = (s.errors.tags[q.tag] = s.errors.tags[q.tag] || { count: 0, part: u.part });
        t.count += 1; t.last = Date.now();
        s.errors.units[key] = (s.errors.units[key] || 0) + 1;
      }
    }
  }
  if (mode === 'daily' && dateKey && !s.daily[dateKey]) {
    // On garde une copie des questions du jour (et seulement du jour) pour que la
    // correction reste lisible même si la banque évolue entre-temps.
    Object.values(s.daily).forEach((r) => { delete r.units; });
    s.daily[dateKey] = { correct, total, marks, byPart, seconds, answers, units };
  }
  s.history = [...s.history, { at: Date.now(), date: dateKey || localDateKey(), mode, correct, total }].slice(-300);
  return { state: s, correct, total };
}

// Répétition espacée simple (système de Leitner à 5 boîtes).
const INTERVALS = [0, 1, 3, 7, 16, 35];
export function reviewCard(card, knew) {
  const box = knew ? Math.min(5, (card.box || 1) + 1) : 1;
  const due = Date.now() + INTERVALS[box] * 86400000;
  return { ...card, box, due };
}

// ---------- Sauvegarde JSON (export / import) ----------
export function exportState(state) {
  return JSON.stringify({ app: 'toeic-daily-c1', version: 1, exportedAt: new Date().toISOString(), state }, null, 2);
}

export function parseBackup(text) {
  const data = JSON.parse(text);
  const s = data?.app === 'toeic-daily-c1' ? data.state : data;
  if (!s || typeof s !== 'object' || typeof s.daily !== 'object' || !Array.isArray(s.vocab)) {
    throw new Error('Fichier non reconnu : ce n\'est pas une sauvegarde TOEIC Daily.');
  }
  return {
    ...DEFAULT_STATE, ...s,
    settings: { ...DEFAULT_STATE.settings, ...s.settings },
    errors: { ...DEFAULT_STATE.errors, ...s.errors },
    courses: { mastered: {}, quiz: {}, ...s.courses },
  };
}
