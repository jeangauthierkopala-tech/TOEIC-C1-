// Moteur de génération : défi du jour (déterministe) et entraînement libre (aléatoire).
import { BANK, TEMPLATES } from '../data/index.js';
import { makeRng, shuffle, pick, dailyNumber } from './rng.js';

export const ACCENTS = ['en-US', 'en-GB', 'en-AU', 'en-CA'];
const LETTERS = ['A', 'B', 'C', 'D'];

// Composition du défi du jour : 10 questions Listening + 10 Reading = 20.
export const DAILY_PLAN = [
  { part: 1, units: 1 }, { part: 2, units: 3 }, { part: 3, units: 1 }, { part: 4, units: 1 },
  { part: 5, units: 4 }, { part: 6, units: 1 }, { part: 7, units: 1 },
];

// ---------- Templates (Part 5 combinatoire) ----------
const TOKEN = /\{([A-Z][A-Z0-9_]*)(?:\.([a-z0-9]+))?\}/g;

function interpolate(str, values) {
  if (typeof str !== 'string') return str;
  let out = str;
  for (let i = 0; i < 3 && TOKEN.test(out); i++) {
    TOKEN.lastIndex = 0;
    out = out.replace(TOKEN, (m, slot, key) => {
      const v = values[slot];
      if (v === undefined) return m;
      return key ? (v[key] ?? m) : typeof v === 'string' ? v : m;
    });
  }
  TOKEN.lastIndex = 0;
  return out;
}

function capitalizeFirst(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function deepInterpolate(node, values) {
  if (typeof node === 'string') return interpolate(node, values);
  if (Array.isArray(node)) return node.map((n) => deepInterpolate(n, values));
  if (node && typeof node === 'object') {
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, deepInterpolate(v, values)]));
  }
  return node;
}

export function fillTemplate(tpl, rand) {
  const values = {};
  const idx = [];
  for (const [slot, list] of Object.entries(tpl.slots)) {
    const i = Math.floor(rand() * list.length);
    values[slot] = list[i];
    idx.push(i);
  }
  // Gabarit « unité complète » (Part 2…) : toute la structure est interpolée.
  if (tpl.unit) {
    const u = deepInterpolate(tpl.unit, values);
    return { ...u, id: `${tpl.id}~${idx.join('')}`, templateId: tpl.id, part: tpl.part, tag: tpl.tag, generated: true, vocab: u.vocab || [] };
  }
  const startsWithBlank = tpl.frame.startsWith('____');
  const q = interpolate(tpl.frame, values);
  const vocab = (tpl.vocab || []).map(([en, fr]) => {
    const e = interpolate(en, values);
    if (fr) return [e, interpolate(fr, values)];
    const [a, b] = e.split(' = ');
    return [a, b || ''];
  });
  return {
    id: `${tpl.id}~${idx.join('')}`,
    templateId: tpl.id,
    part: 5,
    tag: tpl.tag,
    generated: true,
    questions: [{
      q: capitalizeFirst(q),
      options: tpl.options.map((o) => ({
        ...o,
        t: startsWithBlank ? interpolate(o.t, values) : interpolate(o.t, values),
        why: o.why ? interpolate(o.why, values) : undefined,
      })),
      exp: interpolate(tpl.exp, values),
    }],
    vocab,
  };
}

// ---------- Matérialisation d'une unité (mélange des options, voix) ----------
export function materialize(unit, rand, uidPrefix = '') {
  const speakers = [...new Set((unit.script || []).map((l) => l.s))];
  const accents = shuffle(rand, ACCENTS);
  const voices = {};
  speakers.forEach((s, i) => { voices[s] = accents[i % accents.length]; });
  // Part 1 / 2 : la voix qui lit les options
  if (unit.part === 1 || unit.part === 2) voices.R = accents[speakers.length % accents.length];

  return {
    ...unit,
    uid: `${uidPrefix}${unit.id}`,
    voices,
    questions: unit.questions.map((q, qi) => {
      const opts = shuffle(rand, q.options);
      return {
        ...q,
        id: `${uidPrefix}${unit.id}#${qi}`,
        tag: q.tag || unit.tag,
        options: opts.map((o, i) => ({ ...o, letter: LETTERS[i] })),
        answer: opts.findIndex((o) => o.ok),
      };
    }),
  };
}

// ---------- Défi du jour ----------
// Rotation sans remise : chaque unité de la banque passe une fois avant de revenir.
function rotationPick(list, part, day, perDay, salt) {
  const n = list.length;
  const out = [];
  const seen = new Set();
  for (let j = 0; out.length < perDay && j < perDay * 3; j++) {
    const g = day * perDay + j;
    const cycle = Math.floor(g / n);
    const perm = shuffle(makeRng(`${salt}:${part}:${cycle}`), list);
    const item = perm[g % n];
    if (!seen.has(item.id)) { seen.add(item.id); out.push(item); }
  }
  return out;
}

// Une unité ajoutée avec `from: 'AAAA-MM-JJ'` n'entre dans le défi qu'à partir de cette date :
// enrichir la banque ne modifie jamais le défi du jour en cours (ni ceux des jours passés).
const availableOn = (list, dateKey) => list.filter((u) => !u.from || u.from <= dateKey);

export function buildDaily(dateKey) {
  const rand = makeRng(`daily:${dateKey}`);
  const day = dailyNumber(dateKey);
  const BANK_D = Object.fromEntries(Object.entries(BANK).map(([p, l]) => [p, availableOn(l, dateKey)]));
  const TEMPLATES_D = availableOn(TEMPLATES, dateKey);
  const units = [];
  for (const { part, units: k } of DAILY_PLAN) {
    if (part === 2) {
      const fixed = rotationPick(BANK_D[2], 2, day, 2, 'bank');
      const tpl = rotationPick(TEMPLATES_D.filter((t) => t.part === 2), 't2', day, 1, 'p2tpl').map((t) => fillTemplate(t, rand));
      shuffle(rand, [...fixed, ...tpl]).forEach((u) => units.push(materialize(u, rand, `d${day}:`)));
    } else if (part === 5) {
      const fixed = rotationPick(BANK_D[5], 5, day, 2, 'p5bank');
      const tpls = rotationPick(TEMPLATES_D.filter((t) => t.part === 5), 't', day, 2, 'p5tpl');
      const generated = tpls.map((t) => fillTemplate(t, rand));
      shuffle(rand, [...fixed, ...generated]).forEach((u) => units.push(materialize(u, rand, `d${day}:`)));
    } else if (part === 7) {
      const formats = ['single', 'double', 'triple'];
      const fmt = formats[day % 3];
      const pool = BANK_D[7].filter((u) => u.format === fmt);
      rotationPick(pool.length ? pool : BANK_D[7], `7${fmt}`, day, 1, 'p7').forEach((u) => units.push(materialize(u, rand, `d${day}:`)));
    } else {
      rotationPick(BANK_D[part], part, day, k, 'bank').forEach((u) => units.push(materialize(u, rand, `d${day}:`)));
    }
  }
  return units;
}

// ---------- Entraînement libre ----------
export const PRACTICE_MODES = [
  { id: 'p1', label: 'Part 1 · Photographies', parts: [1] },
  { id: 'p2', label: 'Part 2 · Questions-réponses', parts: [2], templates: true },
  { id: 'p3', label: 'Part 3 · Conversations', parts: [3] },
  { id: 'p4', label: 'Part 4 · Exposés', parts: [4] },
  { id: 'p5', label: 'Part 5 · Grammaire avancée', parts: [5], templates: true },
  { id: 'p6', label: 'Part 6 · Textes à compléter', parts: [6] },
  { id: 'p7', label: 'Part 7 · Tous les passages', parts: [7] },
  { id: 'p7m', label: 'Part 7 · Doubles et triples passages', parts: [7], formats: ['double', 'triple'] },
  { id: 'listening', label: 'Mix Listening', parts: [1, 2, 3, 4], templates: true },
  { id: 'reading', label: 'Mix Reading', parts: [5, 6, 7], templates: true },
  { id: 'errors', label: 'Mes erreurs', parts: [1, 2, 3, 4, 5, 6, 7], errorsOnly: true },
];

export function makePracticeGenerator(mode, { errorUnitIds = [], errorTemplateIds = [] } = {}) {
  const rand = makeRng(`practice:${Date.now()}:${Math.random()}`);
  const recent = [];
  let count = 0;
  return function next() {
    let pool = mode.parts.flatMap((p) => BANK[p]);
    if (mode.formats) pool = pool.filter((u) => mode.formats.includes(u.format));
    let tpls = mode.templates ? TEMPLATES.filter((t) => mode.parts.includes(t.part)) : [];
    if (mode.errorsOnly) {
      pool = pool.filter((u) => errorUnitIds.includes(u.id));
      tpls = TEMPLATES.filter((t) => errorTemplateIds.includes(t.id));
      if (!pool.length && !tpls.length) return null;
    }
    const candidates = [...pool.map((u) => ({ u })), ...tpls.map((t) => ({ t }))];
    if (!candidates.length) return null;
    const fresh = candidates.filter((c) => !recent.includes((c.u || c.t).id));
    const choice = pick(rand, fresh.length ? fresh : candidates);
    const id = (choice.u || choice.t).id;
    recent.push(id);
    if (recent.length > Math.max(1, Math.floor(candidates.length * 0.6))) recent.shift();
    const unit = choice.t ? fillTemplate(choice.t, rand) : choice.u;
    count += 1;
    return materialize(unit, rand, `x${count}:`);
  };
}

// ---------- Chronomètre ----------
const words = (s) => (s || '').split(/\s+/).filter(Boolean).length;

export function timeBudget(unit) {
  const n = unit.questions.length;
  switch (unit.part) {
    case 1: case 2: {
      const audio = words((unit.script || []).map((l) => l.t).join(' ')) +
        unit.questions[0].options.reduce((s, o) => s + words(o.t), 0);
      return Math.round(audio / 2.4) + 8;
    }
    case 3: case 4: {
      const audio = words((unit.script || []).map((l) => l.t).join(' '));
      return Math.round(audio / 2.4) + 8 * n + 10;
    }
    case 5: return 30 * n;
    case 6: return 40 * n;
    case 7: return 60 * n;
    default: return 60 * n;
  }
}

// ---------- Test blanc express (25 min) ----------
// Format réduit et proportionné du vrai test (200 questions en 2 h) :
// 14 questions Listening + 17 Reading = 31 questions, tirage aléatoire à chaque session.
// N'a aucun effet sur le défi du jour (tirage indépendant).
export const MOCK_MINUTES = 25;
export const MOCK_PLAN = [
  { part: 1, units: 1 }, { part: 2, units: 4, templates: 2 }, { part: 3, units: 2 }, { part: 4, units: 1 },
  { part: 5, units: 8, templates: 4 }, { part: 6, units: 1 }, { part: 7, units: 1, formats: ['single'] }, { part: 7, units: 1, formats: ['double', 'triple'] },
];

export function buildMock(seed = `mock:${Date.now()}:${Math.random()}`) {
  const rand = makeRng(seed);
  const units = [];
  for (const { part, units: k, templates = 0, formats } of MOCK_PLAN) {
    let pool = BANK[part];
    if (formats) pool = pool.filter((u) => formats.includes(u.format));
    const fixed = shuffle(rand, pool).slice(0, k - templates);
    const tpls = shuffle(rand, TEMPLATES.filter((t) => t.part === part)).slice(0, templates).map((t) => fillTemplate(t, rand));
    shuffle(rand, [...fixed, ...tpls]).forEach((u) => units.push(materialize(u, rand, 'm:')));
  }
  return units;
}
