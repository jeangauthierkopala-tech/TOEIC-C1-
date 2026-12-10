// Point d'entrée de la banque de contenu.
// Pour enrichir l'app : ajoutez des unités dans bank/partX.json ou des templates
// dans templates.json (même format), puis lancez `npm run check`.
import part1 from './bank/part1.json';
import part2 from './bank/part2.json';
import part3 from './bank/part3.json';
import part4 from './bank/part4.json';
import part5 from './bank/part5.json';
import part6 from './bank/part6.json';
import part7 from './bank/part7.json';
import templates from './templates.json';

export const BANK = { 1: part1, 2: part2, 3: part3, 4: part4, 5: part5, 6: part6, 7: part7 };
export const TEMPLATES = templates;

export const PART_INFO = {
  1: { name: 'Photographies', short: 'Part 1', skill: 'listening', desc: 'Décrire une scène' },
  2: { name: 'Questions-réponses', short: 'Part 2', skill: 'listening', desc: 'Réagir à une question' },
  3: { name: 'Conversations', short: 'Part 3', skill: 'listening', desc: 'Dialogues à 2 ou 3 voix' },
  4: { name: 'Exposés', short: 'Part 4', skill: 'listening', desc: 'Monologues et annonces' },
  5: { name: 'Phrases à compléter', short: 'Part 5', skill: 'reading', desc: 'Grammaire et lexique' },
  6: { name: 'Textes à compléter', short: 'Part 6', skill: 'reading', desc: 'Cohésion et insertion' },
  7: { name: 'Compréhension écrite', short: 'Part 7', skill: 'reading', desc: 'Simples, doubles, triples' },
};

export function bankStats() {
  const fixed = Object.values(BANK).flat().reduce((n, u) => n + u.questions.length, 0);
  const combos = TEMPLATES.reduce((n, t) => n + Object.values(t.slots).reduce((m, v) => m * v.length, 1), 0);
  return { fixed, templates: TEMPLATES.length, combos };
}
