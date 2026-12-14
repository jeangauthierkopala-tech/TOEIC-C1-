// Liste les segments à synthétiser pour chaque unité d'écoute (Parts 1 à 4).
// Usage : node scripts/build-audio-jobs.mjs > /tmp/audio-jobs.json
// puis   python scripts/gen-audio.py /tmp/audio-jobs.json   (voir README, section Audio)
import { readFileSync } from 'node:fs';
import { assignVoices, segKey, LETTER_TEXT } from '../src/engine/voices.js';

const dir = new URL('../src/data/bank/', import.meta.url);
const jobs = [];
for (const part of [1, 2, 3, 4]) {
  for (const unit of JSON.parse(readFileSync(new URL(`part${part}.json`, dir), 'utf8'))) {
    const voices = assignVoices(unit);
    const segs = new Map();
    const add = (s, text) => {
      const { voice, accent } = voices[s];
      const key = segKey(voice, text);
      if (!segs.has(key)) segs.set(key, { key, text: text.trim(), voice, lang: accent === 'en-GB' ? 'en-gb' : 'en-us' });
    };
    (unit.script || []).forEach((l) => add(l.s, l.t));
    if (part <= 2) {
      unit.questions[0].options.forEach((o) => add('R', o.t));
      Object.values(LETTER_TEXT).slice(0, unit.questions[0].options.length).forEach((t) => add('R', t));
    }
    jobs.push({
      id: unit.id,
      v: Object.fromEntries(Object.entries(voices).map(([s, x]) => [s, x.accent])),
      k: Object.fromEntries(Object.entries(voices).map(([s, x]) => [s, x.voice])),
      segs: [...segs.values()],
    });
  }
}
process.stdout.write(JSON.stringify(jobs));
