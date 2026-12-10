// Section « Cours & Essentiels C1 »
// Chaque chapitre : { id, title, summary, tags[], practice?, blocks[], quiz[3] }
// Types de blocs : p, tip, pitfall, warning, table (variant 'dodont'), examples,
// steps, checklist, bars, vocab (mots ajoutables au carnet).
// Le quiz réutilise le format des questions de la banque (options { t, ok | why }).
import methodology from './methodology.js';
import grammar from './grammar.js';
import vocabulary from './vocabulary.js';
import exam from './exam.js';

export const MODULES = [
  { id: 'methodologie', title: 'Méthodologie et stratégies', short: 'Méthodologie', chapters: methodology },
  { id: 'grammaire', title: 'Grammaire haute précision', short: 'Grammaire', chapters: grammar },
  { id: 'vocabulaire', title: 'Vocabulaire business et idiomes', short: 'Vocabulaire', chapters: vocabulary },
  { id: 'jour-j', title: 'Jour J et score 945+', short: 'Jour J', chapters: exam },
];

export const CHAPTERS = MODULES.flatMap((m, mi) => m.chapters.map((c) => ({ ...c, module: m.id, moduleTitle: m.title, moduleIndex: mi })));

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function blockText(b) {
  return [b.title, b.text, ...(b.items || []).map((i) => (typeof i === 'string' ? i : [i.en, i.fr, i.ex, i.label].join(' '))),
    ...(b.head || []), ...(b.rows || []).flat()].filter(Boolean).join(' ');
}

const INDEX = CHAPTERS.map((c) => ({
  id: c.id,
  head: norm([c.title, c.summary, c.moduleTitle, ...c.tags].join(' ')),
  body: norm(c.blocks.map(blockText).join(' ')),
}));

// Recherche instantanée : tous les mots doivent apparaître ; le titre et les tags pèsent plus.
export function searchChapters(query) {
  const phrase = norm(query).trim();
  const terms = phrase.split(/\s+/).filter(Boolean);
  if (!terms.length) return null;
  return INDEX
    .map((e) => {
      let score = 0;
      for (const t of terms) {
        if (e.head.includes(t)) score += 3;
        else if (e.body.includes(t)) score += 1;
        else return null;
      }
      if (terms.length > 1 && e.head.includes(phrase)) score += 5; // expression exacte (ex. « part 7 »)
      else if (terms.length > 1 && e.body.includes(phrase)) score += 2;
      return { id: e.id, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.id);
}
