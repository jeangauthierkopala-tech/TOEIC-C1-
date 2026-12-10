// Vérifie la cohérence de la banque : `npm run check`
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../src/data/', import.meta.url);
const errors = [];
let questions = 0;
const ids = new Set();
const OPT_COUNT = { 1: 4, 2: 3, 3: 4, 4: 4, 5: 4, 6: 4, 7: 4 };

for (const f of readdirSync(new URL('bank/', dir))) {
  const units = JSON.parse(readFileSync(new URL(`bank/${f}`, dir), 'utf8'));
  for (const u of units) {
    if (ids.has(u.id)) errors.push(`${u.id} : identifiant en double`);
    ids.add(u.id);
    if (!u.tag) errors.push(`${u.id} : tag manquant`);
    if (u.part <= 4 && u.part !== 1 && !u.script?.length) errors.push(`${u.id} : script audio manquant`);
    if (u.part === 1 && !u.scene) errors.push(`${u.id} : scène manquante`);
    u.questions.forEach((q, i) => {
      questions += 1;
      const where = `${u.id}#${i}`;
      if (q.options.length !== OPT_COUNT[u.part]) errors.push(`${where} : ${q.options.length} options au lieu de ${OPT_COUNT[u.part]}`);
      if (q.options.filter((o) => o.ok).length !== 1) errors.push(`${where} : il faut exactement une bonne réponse`);
      q.options.forEach((o) => { if (!o.ok && !o.why) errors.push(`${where} : distracteur sans explication (${o.t})`); });
      if (!q.exp) errors.push(`${where} : explication manquante`);
      if (u.part >= 3 && u.part !== 5 && !q.q) errors.push(`${where} : énoncé manquant`);
      if (u.part === 5 && !q.q.includes('____')) errors.push(`${where} : blanc ____ manquant`);
    });
  }
}
const tpls = JSON.parse(readFileSync(new URL('templates.json', dir), 'utf8'));
for (const t of tpls) {
  const qs = t.unit ? t.unit.questions : [{ options: t.options }];
  for (const q of qs) {
    if (q.options.filter((o) => o.ok).length !== 1) errors.push(`${t.id} : il faut exactement une bonne réponse`);
    if (q.options.length !== OPT_COUNT[t.part]) errors.push(`${t.id} : ${q.options.length} options au lieu de ${OPT_COUNT[t.part]}`);
  }
  for (const m of JSON.stringify(t).matchAll(/\{([A-Z][A-Z0-9_]*)(?:\.[a-z0-9]+)?\}/g)) {
    if (!t.slots[m[1]]) errors.push(`${t.id} : slot {${m[1]}} non défini`);
  }
}
console.log(`${ids.size} unités, ${questions} questions, ${tpls.length} gabarits.`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Banque valide.');
