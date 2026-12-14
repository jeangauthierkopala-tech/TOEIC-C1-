# TOEIC Daily C1

Application de révision quotidienne du TOEIC Listening & Reading, calibrée niveau C1 (objectif 945+).
React 18 + Vite + Tailwind CSS 4 + Lucide. Aucun backend : tout tourne dans le navigateur.

## Démarrer

```bash
npm install
npm run dev          # http://localhost:5173
npm run check        # valide la banque de questions
npm run build        # build statique dans dist/ (Vercel, Netlify)
npm run build:single # un seul index.html autonome dans dist-single/
```

## Déployer

- **Vercel** : importer le dépôt, rien à configurer (`vercel.json` fourni).
- **Netlify** : importer le dépôt ou glisser `dist/` sur app.netlify.com/drop (`netlify.toml` fourni).
- Facultatif : définir `VITE_SHARE_URL` (URL publique) pour le texte de partage. Par défaut, l'URL de la page.

## Design system

- Clair : fond `slate-50`, cartes blanches bordées `slate-200`, action `indigo-600`, titres `slate-900`.
- Sombre : fond `#0B0F19`, cartes `#111827`, bordures `#1F2937` (jetons `ink-*` dans `src/index.css`).
- Sémantique : juste `#ECFDF5 / #10B981 / #065F46`, faux `#FEF2F2 / #EF4444 / #991B1B`, C1 et série `#D97706 / #FFFBEB`.
- Typographie : Inter pour l'interface, Source Serif 4 (17 px, interlignage 1.75, 65ch max) pour les textes de lecture. Chiffres en `tabular-nums`.
- Clavier : `A`–`D` ou `1`–`4` pour répondre, `↑ ↓` pour changer de question, `Entrée` pour valider ou continuer, `Espace` pour l'audio (et retourner une flashcard, `1`/`2` pour la noter).

## Architecture

```
src/
├── data/
│   ├── bank/part1.json … part7.json   Questions rédigées (format JSON extensible)
│   ├── templates.json                 Gabarits combinatoires Part 5 (slots → milliers de variantes)
│   └── index.js                       Agrégation + métadonnées des 7 parties
├── engine/
│   ├── rng.js         PRNG déterministe (mulberry32), clé de date locale, n° du défi
│   ├── generator.js   Défi du jour (seed = date), entraînement infini, budget du chronomètre
│   ├── speech.js      Web Speech API : voix US/UK/AU/CA par locuteur, lecture phrase par phrase
│   └── storage.js     localStorage : streak, historique, erreurs, stats par partie, Leitner
├── components/        Header, Home, DailyQuiz, PracticeRun, UnitView, QuestionBlock,
│                      AudioPlayer, Stimulus, TimerBadge, Results, ShareButton, Vocab, Stats
└── App.jsx            Navigation (hash : #practice, #vocab, #stats) et état global
```

### Défi du jour

- Graine = date locale `AAAA-MM-JJ` → même série pour tous ceux qui jouent le même jour.
- Composition fixe de 20 questions : P1×1, P2×3 (2 rédigées + 1 générée), P3×3 (1 conversation), P4×3 (1 exposé), P5×4 (2 rédigées + 2 générées), P6×3 (1 texte), P7×3 (simple, double ou triple selon le jour).
- Sélection **sans remise** par partie : chaque unité passe une fois avant de revenir (rotation par cycles).
- Les options sont mélangées et les accents attribués de façon déterministe.

### Ajouter du contenu

> **Ne pas changer le défi en cours :** ajoutez `"from": "AAAA-MM-JJ"` (le lendemain) à chaque nouvelle unité.
> Elle sera disponible tout de suite en entraînement et en test blanc, mais n'entrera dans le défi du jour qu'à partir de cette date.

Une unité = un support (script audio, scène, texte(s)) + 1 à n questions :

```json
{
  "id": "p5-013", "part": 5, "tag": "Inversion (Seldom)",
  "questions": [{
    "q": "Seldom ____ such a sharp decline in quarterly revenue.",
    "options": [
      { "t": "has the firm experienced", "ok": true },
      { "t": "the firm has experienced", "why": "Pas d'inversion après Seldom." }
    ],
    "exp": "Explication en français."
  }],
  "vocab": [["decline", "baisse"]]
}
```

Règles vérifiées par `npm run check` : 4 options (3 en Part 2), une seule `ok`, chaque distracteur a un `why`.
Le `tag` alimente les statistiques d'« erreurs fréquentes ».

Gabarits (`templates.json`) : `{SLOT}` ou `{SLOT.clé}` sont remplacés par une valeur tirée au sort dans `slots`. Un gabarit Part 5 utilise `frame` + `options` ; un gabarit d'unité complète (Part 2…) utilise `unit`, interpolé en entier.
La bonne réponse doit rester juste quelle que soit la combinaison.

## Audio (voix neuronales pré-générées)

Les Parts 1 à 4 de la banque sont lues à partir de MP3 générés avec **Kokoro** (TTS neuronal open source, licence Apache 2.0), un fichier par unité dans `public/audio/`, et `src/data/audio-manifest.json` qui donne la voix et la position de chaque segment (phrase du script, proposition, lettre). L'app enchaîne les segments dans l'ordre mélangé des options ; la vitesse (0.9× / 1× / 1.15×) ne change pas la hauteur de la voix.

Repli automatique sur la synthèse du navigateur pour tout ce qui n'a pas de MP3 : unités générées par template (Part 2), nouvelles questions, ou phrase modifiée (la clé d'un segment dépend du texte exact).

Après avoir ajouté ou modifié des questions d'écoute :

```bash
pip install kokoro-onnx soundfile          # + ffmpeg
# modèles : kokoro-v1.0.onnx et voices-v1.0.bin (releases GitHub de thewh1teagle/kokoro-onnx, « model-files-v1.0 »)
node scripts/build-audio-jobs.mjs > /tmp/audio-jobs.json
python scripts/gen-audio.py /tmp/audio-jobs.json kokoro-v1.0.onnx voices-v1.0.bin
```

Le script est incrémental (seules les unités modifiées sont régénérées). Voix utilisées : `src/engine/voices.js`.

## Limites connues

- **Audio** : voix américaines (US), britanniques (UK) et nord-américaines étiquetées CA ; Kokoro n'a pas de voix australienne de qualité, donc pas d'accent AU dans les MP3. Pas de bruit d'ambiance ni d'hésitations comme à l'examen. Les contenus sans MP3 utilisent les voix du navigateur (qualité variable).
- **Part 1** : pas de photos ; la scène est décrite par écrit, ce qui la rend plus facile que le vrai test.
- **Classement entre amis** : par partage du texte (style Wordle). Un vrai classement nécessiterait un backend.
- **Fuseaux horaires** : le défi change à minuit heure locale.
- Contenu original au format TOEIC, non affilié à ETS.

## Cours & Essentiels C1

Onglet « Cours & Essentiels » (hash `#cours`, chaque chapitre a son lien direct, ex. `#grammaire-subjonctif`).

```
src/data/courses/
  methodology.js   Module 1 · Méthodologie (5 chapitres)
  grammar.js       Module 2 · Grammaire haute précision (7)
  vocabulary.js    Module 3 · Vocabulaire business et faux amis (6)
  exam.js          Module 4 · Jour J et score 945+ (2)
  index.js         MODULES, CHAPTERS, searchChapters() (recherche sans accents, titre/tags pondérés)
src/components/courses/
  CoursesPage.jsx  Sommaire sticky (desktop) / menu déroulant (mobile), recherche, progression globale
  ChapterView.jsx  Fiche, mini-quiz, « Marquer comme maîtrisé », passerelle vers l'entraînement
  Blocks.jsx       Rendu des blocs de contenu
  MiniQuiz.jsx     « Tester cette règle (3 questions) », réutilise QuestionBlock + Analysis
```

Chapitre : `{ id, title, summary, tags[], practice?, blocks[], quiz[3] }`.
Blocs : `p`, `tip` (Astuce C1), `pitfall`, `warning`, `table` (`variant: 'dodont'` = À faire vs Piège), `examples`, `steps`, `checklist`, `bars`, `vocab` (chaque mot a un bouton « Carnet »).
`practice` = id d'un mode de `PRACTICE_MODES` (bouton « S'entraîner »).
Progression stockée dans `toeic.v1` → `courses: { mastered: {id: timestamp}, quiz: {id: meilleur score} }`.
Les cours n'utilisent pas la banque de questions : en ajouter ne modifie pas le défi du jour.
La courbe de conversion du module 4 est une estimation : ETS ne publie pas de table officielle.


## Interface « Zéro friction » (shadcn/ui + framer-motion)

- Composants shadcn/ui copiés dans `src/components/ui/` (button, card, badge, progress, dialog, switch, tabs), jetons CSS dans `src/index.css`, alias `@/` (voir `components.json`, `jsconfig.json`). `src/components/ui.jsx` garde l'ancienne API (Button, Card, Badge…) mais délègue à shadcn.
- Navigation : 4 onglets (`AppNav.jsx`) : S'entraîner, Cours, Vocabulaire, Progrès. Barre en haut sur ordinateur, en bas sur mobile.
- `FocusQuiz.jsx` : un seul moteur pour le défi du jour, l'entraînement et le test blanc. Une question par écran, aucune navigation pendant l'exercice, animations de 0,15 à 0,2 s. Sur mobile, les textes Part 6/7 passent par des onglets Texte / Question.
- Test blanc : `buildMock()` dans `generator.js` (31 questions, 25 min, tirage aléatoire, sans effet sur le défi du jour).
- Progrès › Paramètres et Sauvegarde (export / import JSON de toute la progression).
- « Mes erreurs » : un bloc entièrement réussi sort de la liste à revoir.
