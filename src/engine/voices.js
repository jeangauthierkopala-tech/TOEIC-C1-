// Voix neuronales pré-générées (Kokoro, licence Apache 2.0) : attribution déterministe
// d'une voix par locuteur et par unité. Utilisé à la fois par l'app (lecture des MP3)
// et par scripts/build-audio-jobs.mjs (génération des MP3).
import { makeRng, shuffle, pick, hashString } from './rng.js';

// Kokoro propose des voix américaines et britanniques de bonne qualité. Les voix « CA »
// sont des voix nord-américaines distinctes (l'accent canadien standard en est très proche).
// Pas de voix australienne de qualité suffisante : l'accent AU reste en synthèse navigateur.
export const VOICE_POOLS = {
  'en-US': { W: ['af_heart', 'af_bella'], M: ['am_michael', 'am_puck'] },
  'en-GB': { W: ['bf_emma', 'bf_isabella'], M: ['bm_george', 'bm_fable'] },
  'en-CA': { W: ['af_sarah', 'af_aoede'], M: ['am_fenrir', 'am_puck'] },
};
const AUDIO_ACCENTS = Object.keys(VOICE_POOLS);

export const LETTER_TEXT = { A: 'A.', B: 'B.', C: 'C.', D: 'D.' };

export function speakersOf(unit) {
  const s = [...new Set((unit.script || []).map((l) => l.s))];
  if (unit.part === 1 || unit.part === 2) s.push('R');
  return s;
}

// { s: { accent, voice } } pour chaque locuteur de l'unité (R = voix qui lit les options).
export function assignVoices(unit) {
  const rand = makeRng(`voices:${unit.id}`);
  const speakers = speakersOf(unit);
  const accents = shuffle(rand, AUDIO_ACCENTS);
  const first = unit.script?.[0]?.s || '';
  const used = new Set();
  const out = {};
  speakers.forEach((s, i) => {
    const accent = accents[i % accents.length];
    let g = s[0];
    if (s === 'N') g = pick(rand, ['W', 'M']);
    if (s === 'R') g = unit.part === 2 ? (first.startsWith('W') ? 'M' : 'W') : pick(rand, ['W', 'M']);
    const pool = shuffle(rand, VOICE_POOLS[accent][g]);
    const voice = pool.find((v) => !used.has(v)) || pool[0];
    used.add(voice);
    out[s] = { accent, voice };
  });
  return out;
}

// Clé d'un segment audio : dépend de la voix et du texte exact (un texte modifié → plus de MP3, repli TTS).
export const segKey = (voice, text) => {
  const s = `${voice}|${text.trim()}`;
  return hashString(s).toString(36) + hashString(`k${s}`).toString(36);
};
