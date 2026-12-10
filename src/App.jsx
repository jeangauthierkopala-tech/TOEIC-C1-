import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { TopBar, BottomTabs } from './components/AppNav.jsx';
import FocusQuiz from './components/FocusQuiz.jsx';
import { pct } from './components/ui.jsx';
import Home from './components/Home.jsx';
import PracticeMenu from './components/PracticeMenu.jsx';
import Results from './components/Results.jsx';
import Vocab from './components/Vocab.jsx';
import Stats from './components/Stats.jsx';
import CoursesPage from './components/courses/CoursesPage.jsx';
import { CHAPTERS } from './data/courses/index.js';
import { buildShareText } from './components/ShareButton.jsx';
import { buildDaily, buildMock, makePracticeGenerator, PRACTICE_MODES, MOCK_MINUTES } from './engine/generator.js';
import { localDateKey, dailyNumber } from './engine/rng.js';
import { loadState, saveState, computeStreak, bestStreak, recordResults, storageAvailable } from './engine/storage.js';
import { stopSpeech } from './engine/speech.js';

const HASH_VIEWS = ['practice', 'vocab', 'stats'];
const CHAPTER_IDS = new Set(CHAPTERS.map((c) => c.id));
// #cours = sommaire des cours ; #<id-de-chapitre> = chapitre (ex. #grammaire-subjonctif)
const viewFromHash = () => {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'cours' || CHAPTER_IDS.has(h)) return 'courses';
  return HASH_VIEWS.includes(h) ? h : 'home';
};
const chapterFromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); return CHAPTER_IDS.has(h) ? h : null; };

export default function App() {
  const [state, setState] = useState(loadState);
  const [view, setView] = useState(viewFromHash);
  const [chapterId, setChapterId] = useState(chapterFromHash);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [practice, setPractice] = useState(null);       // mode en cours
  const [practiceResult, setPracticeResult] = useState(null);
  const [mock, setMock] = useState(null);               // { units, key }
  const [mockResult, setMockResult] = useState(null);
  const [canStore] = useState(storageAvailable);

  const today = localDateKey();
  const number = dailyNumber(today);
  const dailyUnits = useMemo(() => buildDaily(today), [today]);
  const todayRecord = state.daily[today];
  const streak = computeStreak(state.daily, today);
  const best = bestStreak(state.daily);
  const vocabSet = useMemo(() => new Set(state.vocab.map((v) => v.en.toLowerCase())), [state.vocab]);
  const dueCards = state.vocab.filter((c) => (c.due || 0) <= Date.now()).length;

  useEffect(() => { saveState(state); }, [state]);
  useEffect(() => {
    const onHash = () => { setView(viewFromHash()); setChapterId(chapterFromHash()); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const nav = useCallback((v, chapter = null) => {
    stopSpeech();
    setView(v);
    if (v === 'courses') setChapterId(chapter);
    const hash = v === 'courses' ? `#${chapter || 'cours'}` : HASH_VIEWS.includes(v) ? `#${v}` : ' ';
    try { history.replaceState(null, '', hash === ' ' ? location.pathname + location.search : hash); } catch { /* iframe */ }
    window.scrollTo({ top: 0 });
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('toeic.theme', next ? 'dark' : 'light'); } catch { /* */ }
  };

  const updateSettings = (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const addVocab = (en, fr) => setState((s) => (s.vocab.some((v) => v.en.toLowerCase() === en.toLowerCase())
    ? s : { ...s, vocab: [{ en, fr, box: 1, due: Date.now(), added: Date.now() }, ...s.vocab] }));

  const submitDaily = (answers, seconds) => {
    setState((s) => {
      const { state: next } = recordResults(s, dailyUnits, answers, { mode: 'daily', dateKey: today, seconds });
      return { ...next, draft: null };
    });
    nav('daily-results');
  };

  const startPractice = (mode) => { setPractice({ ...mode, key: Date.now() }); nav('practice-run'); };
  const startMock = () => { setMock({ units: buildMock(), key: Date.now() }); nav('mock-run'); };
  const finishMock = (units, answers, seconds) => {
    setState((s) => recordResults(s, units, answers, { mode: 'mock', seconds }).state);
    const total = units.reduce((n, u) => n + u.questions.length, 0);
    const correct = units.reduce((n, u) => n + u.questions.filter((q) => answers[q.id] === q.answer).length, 0);
    setMockResult({ units, answers, record: { correct, total, seconds } });
    nav('mock-results');
  };
  const finishPractice = (units, answers, seconds) => {
    if (!units.length) { nav(practice?.errorsOnly ? 'home' : 'practice'); return; }
    setState((s) => recordResults(s, units, answers, { mode: `practice:${practice.id}`, seconds }).state);
    setPracticeResult({ units, answers, seconds, mode: practice });
    nav('practice-results');
  };

  const courses = state.courses || { mastered: {}, quiz: {} };
  const setMastered = (id, on) => setState((s) => {
    const mastered = { ...s.courses.mastered };
    if (on) mastered[id] = Date.now(); else delete mastered[id];
    return { ...s, courses: { ...s.courses, mastered } };
  });
  const setQuizResult = (id, score) => setState((s) => ({
    ...s, courses: { ...s.courses, quiz: { ...s.courses.quiz, [id]: Math.max(score, s.courses.quiz[id] ?? 0) } },
  }));

  const errorIds = useMemo(() => {
    const keys = Object.keys(state.errors.units);
    return { errorUnitIds: keys.filter((k) => !/^t\d-/.test(k)), errorTemplateIds: keys.filter((k) => /^t\d-/.test(k)) };
  }, [state.errors.units]);

  const draft = state.draft?.date === today ? state.draft : null;
  const dateLabel = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const commonUnitProps = { settings: state.settings, onSettings: updateSettings, vocabSet, onAddVocab: addVocab };
  const allDaily = Object.values(state.daily);
  const average = allDaily.length ? pct(allDaily.reduce((s, r) => s + r.correct, 0), allDaily.reduce((s, r) => s + r.total, 0)) : null;

  const practiceGen = useMemo(() => (practice ? makePracticeGenerator(practice, errorIds) : null), [practice?.key]); // eslint-disable-line
  const focus = (view === 'daily' && !todayRecord) || (view === 'practice-run' && practice) || (view === 'mock-run' && mock);
  const errorCount = Object.keys(state.errors.units).length;
  const errorsMode = PRACTICE_MODES.find((m) => m.errorsOnly);

  let page;
  if (view === 'daily' && !todayRecord) {
    page = <FocusQuiz kind="daily" title={`Défi #${number}`} initialUnits={dailyUnits} draft={draft}
      onDraft={(d) => setState((s) => ({ ...s, draft: { ...d, date: today } }))}
      onFinish={(units, answers, seconds) => submitDaily(answers, seconds)} onExit={() => nav('home')} {...commonUnitProps} />;
  } else if ((view === 'daily-results' || view === 'daily') && todayRecord) {
    page = <Results title={`Défi #${number} · ${dateLabel}`} units={todayRecord.units || dailyUnits} answers={todayRecord.answers} record={todayRecord}
      shareText={buildShareText({ number, record: todayRecord, streak })} onHome={() => nav('home')} {...commonUnitProps} />;
  } else if (view === 'practice-run' && practice) {
    page = <FocusQuiz key={practice.key} kind="practice" title={practice.errorsOnly ? 'Mes erreurs' : (practice.label.split(' · ')[1] || practice.label)}
      generator={practiceGen} onFinish={finishPractice} onExit={() => nav('home')} {...commonUnitProps} />;
  } else if (view === 'practice-results' && practiceResult) {
    const { units, answers, seconds, mode } = practiceResult;
    const total = units.reduce((s, u) => s + u.questions.length, 0);
    const correct = units.reduce((s, u) => s + u.questions.filter((q) => answers[q.id] === q.answer).length, 0);
    page = <Results title={`Entraînement · ${mode.label}`} units={units} answers={answers} record={{ correct, total, seconds }} onHome={() => nav('home')} backLabel="Retour à l'accueil" {...commonUnitProps} />;
  } else if (view === 'mock-run' && mock) {
    page = <FocusQuiz key={mock.key} kind="mock" title="Test blanc" initialUnits={mock.units} timeLimit={MOCK_MINUTES * 60}
      onFinish={finishMock} onExit={() => nav('home')} {...commonUnitProps} />;
  } else if (view === 'mock-results' && mockResult) {
    page = <Results title={`Test blanc · ${MOCK_MINUTES} min`} units={mockResult.units} answers={mockResult.answers} record={mockResult.record} onHome={() => nav('home')} {...commonUnitProps} />;
  } else if (view === 'practice') {
    page = <PracticeMenu partStats={state.partStats} errorCount={errorCount} onPick={startPractice} onBack={() => nav('home')} />;
  } else if (view === 'courses') {
    page = <CoursesPage chapterId={chapterId} onOpen={(id) => nav('courses', id)} progress={courses}
      onMaster={setMastered} onQuizResult={setQuizResult} onPractice={startPractice} vocabSet={vocabSet} onAddVocab={addVocab} />;
  } else if (view === 'vocab') {
    page = <Vocab vocab={state.vocab} onUpdate={(vocab) => setState((s) => ({ ...s, vocab }))} />;
  } else if (view === 'stats') {
    page = <Stats state={state} streak={streak} best={best} onPracticeErrors={() => startPractice(errorsMode)} onSettings={updateSettings}
      onImport={(next) => setState(next)} />;
  } else {
    page = <Home dateLabel={dateLabel} number={number} todayRecord={todayRecord} hasDraft={!!draft && Object.keys(draft.answers || {}).length > 0}
      streak={streak} errorCount={errorCount} onStartDaily={() => nav('daily')} onViewDaily={() => nav('daily-results')}
      onPractice={() => nav('practice')} onMock={startMock} onErrors={() => startPractice(errorsMode)} />;
  }

  if (focus) return <div className="min-h-dvh">{page}</div>;

  return (
    <div className="min-h-screen">
      <TopBar view={view} onNav={nav} dark={dark} onToggleTheme={toggleTheme} streak={streak} dueCards={dueCards} />
      {!canStore && (
        <div className="border-b border-[#D97706]/20 bg-[#FFFBEB] px-4 py-2 text-center text-xs text-[#92400E] dark:bg-amber-500/10 dark:text-amber-200">
          Le stockage local est bloqué dans ce navigateur : votre progression ne sera pas conservée après fermeture.
        </div>
      )}
      <main className="pb-20 md:pb-0">{page}</main>
      <BottomTabs view={view} onNav={nav} dueCards={dueCards} />
    </div>
  );
}
