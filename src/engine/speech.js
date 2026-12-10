// Audio TOEIC simulé avec l'API Web Speech (SpeechSynthesis).
// La qualité et la variété des voix dépendent du navigateur et du système :
// Chrome et Edge en proposent beaucoup, Firefox sous Linux très peu.

const FEMALE = /(female|samantha|karen|moira|tessa|victoria|serena|kate|susan|zira|hazel|libby|sonia|natasha|jenny|aria|clara|catherine|allison|ava|joanna|kendra|salli|olivia|amy|emma|nicole|linda|heather|michelle|sara|ana|jane)/i;
const MALE = /(male|daniel|alex|fred|tom|oliver|thomas|george|ryan|guy|liam|william|david|mark|james|aaron|arthur|gordon|lee|russell|brian|matthew|joey|justin|eric|christopher|roger|steffan)/i;

export const ACCENT_LABEL = { 'en-US': 'US', 'en-GB': 'UK', 'en-AU': 'AU', 'en-CA': 'CA' };
export const ACCENT_FLAG = { 'en-US': '🇺🇸', 'en-GB': '🇬🇧', 'en-AU': '🇦🇺', 'en-CA': '🇨🇦' };

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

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
    unit.questions[0].options.forEach((o) => q.push({ s: 'R', t: `${o.letter}. ${o.t}`, pause: 700 }));
  } else if (unit.part === 2) {
    unit.script.forEach((l) => q.push({ s: l.s, t: l.t, pause: 900 }));
    unit.questions[0].options.forEach((o) => q.push({ s: 'R', t: `${o.letter}. ${o.t}`, pause: 700 }));
  } else {
    (unit.script || []).forEach((l) => q.push({ s: l.s, t: l.t, pause: 450 }));
  }
  return q;
}

// Découpe en phrases : contourne la coupure des longs énoncés dans Chrome.
const sentences = (t) => t.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) || [t];

export function play(unit, { rate = 0.95, onLine, onProgress, onEnd } = {}) {
  let cancelled = false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const run = async () => {
    const voices = await loadVoices();
    const queue = buildQueue(unit);
    const total = queue.reduce((n, it) => n + it.t.length, 0) || 1;
    let done = 0;
    const readerGender = unit.part === 2 && genderOf(unit.script?.[0]?.s) === 'W' ? 'M' : 'W';
    onProgress?.(0);
    for (let i = 0; i < queue.length && !cancelled; i++) {
      const item = queue[i];
      const accent = unit.voices?.[item.s] || 'en-US';
      const gender = item.s === 'R' ? readerGender : genderOf(item.s);
      const { voice } = chooseVoice(voices, accent, gender);
      onLine?.(i, item.s);
      for (const part of sentences(item.t)) {
        if (cancelled) break;
        const base = done;
        await speakOne(part, {
          voice, lang: accent, rate, pitch: gender === 'W' ? 1.05 : gender === 'M' ? 0.92 : 1,
          onBoundary: (ci) => onProgress?.(Math.min(1, (base + ci) / total)),
        });
        done += part.length + 1;
        onProgress?.(Math.min(1, done / total));
      }
      if (!cancelled) await new Promise((r) => setTimeout(r, item.pause));
    }
    if (!cancelled) { onProgress?.(1); onEnd?.(); }
  };
  run();
  return { cancel: () => { cancelled = true; synth.cancel(); } };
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
