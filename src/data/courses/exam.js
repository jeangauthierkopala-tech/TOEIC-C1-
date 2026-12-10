// Module 4 : Jour J et psychologie du score 945+
const o = (t, why) => (why ? { t, why } : { t, ok: true });

export default [
  {
    id: 'jour-j-score-945',
    title: 'Viser 945+ : combien d’erreurs ?',
    summary: 'Une estimation de la conversion des points et la marge d’erreur réelle.',
    tags: ['score', '945', '990', 'conversion', 'stratégie', 'estimation'],
    blocks: [
      { type: 'warning', title: 'À lire avant tout', text: "ETS ne publie aucune table officielle de conversion. Le score est « égalisé » : la même performance peut donner quelques points de plus ou de moins selon la difficulté de la version du jour. Les chiffres ci-dessous sont une estimation tirée de tendances couramment observées, pas une garantie." },
      { type: 'table', title: 'Estimation indicative (sur 100 questions par section)', head: ['Bonnes réponses', 'Listening (sur 495)', 'Reading (sur 495)'], rows: [
        ['97 à 100', '≈ 485 à 495', '≈ 470 à 495'],
        ['93 à 96', '≈ 455 à 485', '≈ 435 à 470'],
        ['89 à 92', '≈ 425 à 460', '≈ 405 à 440'],
        ['85 à 88', '≈ 400 à 435', '≈ 375 à 415'],
      ] },
      { type: 'bars', title: 'Exemple de profil compatible avec 945 (estimation)', unit: '/495', items: [
        { label: 'Listening · environ 96 bonnes réponses', value: 485, max: 495 },
        { label: 'Reading · environ 94 bonnes réponses', value: 460, max: 495 },
      ] },
      { type: 'p', text: "En pratique, 945 correspond souvent à environ 8 à 12 erreurs au total, avec moins de marge en Reading qu'en Listening : le barème du Reading est généralement plus sévère. Visez donc la quasi-perfection en Part 5 (où les erreurs sont évitables) pour garder de la marge en Part 7." },
      { type: 'tip', title: 'Astuce C1', text: "Dans cette app, un défi quotidien à 19/20 ou 20/20 de façon régulière est un bon signal, mais rien ne remplace un test blanc officiel complet de 2 heures pour mesurer l'endurance." },
    ],
    quiz: [
      { q: 'ETS publie-t-il une table officielle de conversion des scores ?', options: [o('Non, le score est égalisé selon la version'), o('Oui, la même pour toutes les sessions', 'Faux : il n’existe pas de table officielle publique.'), o('Oui, mais seulement pour le Reading', 'Faux.'), o('Oui, dans le guide du candidat', 'Faux.')], exp: 'Les tables qui circulent sont des estimations.' },
      { q: 'Où la marge d’erreur est-elle généralement la plus faible pour viser 945 ?', options: [o('En Reading'), o('En Listening', 'Le barème du Listening est en général plus clément.'), o('Identique partout', 'Non.'), o('En Part 1 uniquement', 'Non.')], exp: 'Le Reading est souvent plus sévère.' },
      { q: 'Combien d’erreurs au total correspondent souvent à 945 (estimation) ?', options: [o('Environ 8 à 12'), o('Aucune', '990 n’exige pas toujours 200/200, et 945 laisse de la marge.'), o('Environ 30', 'Bien trop : on serait vers 850.'), o('Environ 50', 'Trop.')], exp: 'Estimation : 8 à 12 erreurs selon la version.' },
    ],
  },
  {
    id: 'jour-j-checklist',
    title: 'Check-list Jour J et gestion de la fatigue',
    summary: 'La veille, le matin, pendant les 2 heures et les réflexes anti-blocage.',
    tags: ['jour J', 'check-list', 'fatigue', 'stress', 'anti-blocage', 'concentration'],
    blocks: [
      { type: 'checklist', title: 'La veille', items: [
        "Pièce d'identité valide et convocation imprimée ou accessible.",
        "Itinéraire vérifié, arrivée prévue 30 minutes avant l'heure.",
        "Pas de test blanc complet : une série légère (un défi du jour) suffit.",
        "Sommeil : c'est le premier facteur de concentration au Reading.",
      ] },
      { type: 'checklist', title: 'Le matin', items: [
        "Petit-déjeuner avec des sucres lents, de l'eau, pas d'excès de café.",
        "Échauffement de 10 minutes : un podcast en anglais à vitesse normale, puis 10 questions de Part 5.",
        "Montre non connectée si autorisée, pour suivre les points de contrôle du Reading.",
      ] },
      { type: 'table', title: 'Pendant les 2 heures', head: ['Moment', 'Risque', 'Réflexe'], rows: [
        ['Parts 3 et 4 (minutes 15 à 45)', 'Décrochage de l’attention', 'Relire les questions du set suivant à chaque silence'],
        ['Fin du Listening', 'Perdre du temps à regretter une réponse', 'Tourner la page mentalement : le Reading compte autant'],
        ['Part 7, après 60 minutes', 'Fatigue cognitive, relecture en boucle', 'Lire la question d’abord, ne relire que le passage ciblé'],
        ['5 dernières minutes', 'Cases vides', 'Cocher une réponse partout'],
      ] },
      { type: 'steps', title: 'Réflexes anti-blocage', items: [
        "Une question de Listening ratée est perdue : cochez votre meilleure hypothèse et concentrez-vous sur la suivante.",
        "Au Reading, au-delà de 90 secondes sur une question, cochez et notez son numéro pour y revenir.",
        "Respiration 4-4 (inspirer 4 s, expirer 4 s) entre deux sets si vous sentez la panique monter.",
        "Ne comptez pas vos erreurs pendant l'épreuve : c'est un piège mental qui coûte du temps.",
      ] },
      { type: 'tip', title: 'Astuce C1', text: "Entraînez l'endurance au moins deux fois avant l'examen avec un test complet de 2 heures sans pause. La fatigue du Reading, autour de la question 170, surprend même les très bons candidats." },
    ],
    quiz: [
      { q: 'Vous avez raté une question de Part 3. Que faire ?', options: [o('Cocher une hypothèse et passer au set suivant'), o('Essayer de la reconstituer pendant l’audio suivant', 'Vous perdriez aussi le set suivant.'), o('Laisser vide', 'Aucune pénalité : il faut cocher.'), o('Revenir dessus à la fin du test', 'Impossible au Listening.')], exp: 'Au Listening, on ne revient jamais en arrière.' },
      { q: 'Que faire la veille de l’examen ?', options: [o('Une série légère et une bonne nuit'), o('Deux tests blancs complets', 'Épuisant : contre-productif.'), o('Apprendre 200 mots nouveaux', 'Peu efficace la veille.'), o('Ne rien préparer', 'Il faut au moins vérifier papiers et itinéraire.')], exp: 'Le sommeil compte plus qu’une révision de dernière minute.' },
      { q: 'Quand la fatigue cognitive est-elle la plus forte ?', options: [o('En fin de Part 7'), o('En Part 1', 'Début de l’examen.'), o('En Part 5', 'Début du Reading.'), o('Pendant les consignes', 'Non.')], exp: 'Autour de la question 170, après 1 h 45 d’examen.' },
    ],
  },
];
