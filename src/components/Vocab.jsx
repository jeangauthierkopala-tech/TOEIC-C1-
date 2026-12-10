import React, { useMemo, useState } from 'react';
import { Trash2, Search, Check, RotateCcw, Layers, BookMarked } from 'lucide-react';
import { Button, Card, Kbd, ProgressBar, cx, T, useHotkeys } from './ui.jsx';
import { reviewCard } from '../engine/storage.js';

function Flashcards({ cards, onReview, onExit }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const card = cards[i];
  const answer = (knew) => { if (!card) return; onReview(card, knew); if (knew) setKnown((k) => k + 1); setFlipped(false); setI((x) => x + 1); };
  useHotkeys((e) => {
    if (!card) { if (e.key === 'Enter') onExit(); return; }
    if (e.code === 'Space') { e.preventDefault(); setFlipped((f) => !f); }
    if (e.key === '1' || e.key === 'ArrowLeft') answer(false);
    if (e.key === '2' || e.key === 'ArrowRight') answer(true);
  }, [i, card]);

  if (!card) {
    return (
      <Card className="p-10 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ECFDF5] text-[#10B981] dark:bg-emerald-500/10"><Check size={22} /></span>
        <p className="mt-4 text-lg font-semibold">Session terminée</p>
        <p className={cx('mt-1 text-sm', T.muted)}><span className="tabular-nums">{known}/{cards.length}</span> cartes connues. Les autres reviendront plus tôt, selon la répétition espacée.</p>
        <Button className="mt-6" variant="secondary" onClick={onExit}>Retour au carnet</Button>
      </Card>
    );
  }
  return (
    <div>
      <div className="mb-4 flex items-center gap-4 text-sm">
        <span className="tabular-nums font-medium">{i + 1}<span className="text-slate-400">/{cards.length}</span></span>
        <ProgressBar value={i / cards.length} className="flex-1" />
        <button onClick={onExit} className={cx('text-sm hover:text-slate-900 dark:hover:text-white', T.muted)}>Quitter</button>
      </div>
      <button onClick={() => setFlipped((f) => !f)} className={cx('flip block h-72 w-full rounded-3xl text-left', T.focus)} aria-label="Retourner la carte">
        <div className={cx('flip-inner relative h-full w-full', flipped && 'is-flipped')}>
          <div className={cx(T.card, 'flip-face absolute inset-0 grid place-items-center rounded-3xl p-8 text-center')}>
            <div>
              <div className={cx('mb-3 text-xs font-medium', T.muted)}>Anglais</div>
              <div className="font-serif text-3xl font-semibold sm:text-4xl">{card.en}</div>
              <div className={cx('mt-6 inline-flex items-center gap-1.5 text-xs', T.muted)}><Kbd>Espace</Kbd> ou touchez pour retourner</div>
            </div>
          </div>
          <div className="flip-face flip-back absolute inset-0 grid place-items-center rounded-3xl border border-indigo-200 bg-indigo-50 p-8 text-center dark:border-indigo-500/30 dark:bg-indigo-500/10">
            <div>
              <div className="mb-3 text-xs font-medium text-indigo-600 dark:text-indigo-300">{card.en}</div>
              <div className="text-2xl font-semibold sm:text-3xl">{card.fr}</div>
            </div>
          </div>
        </div>
      </button>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Button variant="secondary" size="lg" onClick={() => answer(false)}><RotateCcw size={17} /> À revoir <Kbd>1</Kbd></Button>
        <Button size="lg" onClick={() => answer(true)}><Check size={17} /> Je savais <Kbd className="border-indigo-400 bg-indigo-500 text-indigo-100 dark:border-indigo-400 dark:bg-indigo-500 dark:text-indigo-100">2</Kbd></Button>
      </div>
    </div>
  );
}

export default function Vocab({ vocab, onUpdate }) {
  const [q, setQ] = useState('');
  const [mode, setMode] = useState('list');
  const due = useMemo(() => vocab.filter((c) => (c.due || 0) <= Date.now()), [vocab, mode]); // eslint-disable-line
  const filtered = vocab.filter((c) => (c.en + ' ' + c.fr).toLowerCase().includes(q.toLowerCase()));
  const review = (card, knew) => onUpdate(vocab.map((c) => (c.en === card.en ? reviewCard(c, knew) : c)));
  const remove = (en) => onUpdate(vocab.filter((c) => c.en !== en));
  const mastered = vocab.filter((c) => (c.box || 1) >= 4).length;

  if (mode === 'cards') {
    return <div className="mx-auto max-w-xl px-4 pb-20 pt-10"><Flashcards cards={due.length ? due : vocab} onReview={review} onExit={() => setMode('list')} /></div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Carnet de vocabulaire</h1>
          <p className={cx('mt-2 tabular-nums', T.muted)}>{vocab.length} mot{vocab.length > 1 ? 's' : ''} · {due.length} à revoir · {mastered} maîtrisé{mastered > 1 ? 's' : ''}</p>
        </div>
        <Button disabled={!vocab.length} onClick={() => setMode('cards')}>
          <Layers size={17} /> {due.length ? `Réviser ${due.length} carte${due.length > 1 ? 's' : ''}` : 'Réviser tout'}
        </Button>
      </div>

      {vocab.length === 0 ? (
        <Card className="mt-8 p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300"><BookMarked size={22} /></span>
          <p className="mt-4 font-semibold">Votre carnet est vide</p>
          <p className={cx('mx-auto mt-1 max-w-sm text-sm', T.muted)}>Après chaque correction, cliquez sur « Ajouter au carnet » à côté des mots clés pour les réviser ici en flashcards.</p>
        </Card>
      ) : (
        <>
          <div className="relative mt-8">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un mot"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-base shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-ink-800 dark:bg-ink-900" />
          </div>
          <Card className="mt-4 divide-y divide-slate-100 overflow-hidden dark:divide-ink-800">
            {filtered.map((c) => (
              <div key={c.en} className="flex items-center gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1"><span className="font-medium">{c.en}</span> <span className={T.muted}>· {c.fr}</span></div>
                <span title={`Boîte ${c.box || 1} sur 5`} className="flex gap-0.5">{[1, 2, 3, 4, 5].map((b) => <span key={b} className={cx('h-1.5 w-3 rounded-full', b <= (c.box || 1) ? 'bg-indigo-600 dark:bg-indigo-500' : 'bg-slate-200 dark:bg-ink-800')} />)}</span>
                <button aria-label={`Supprimer ${c.en}`} onClick={() => remove(c.en)} className={cx('grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-[#FEF2F2] hover:text-[#EF4444] dark:hover:bg-red-500/10', T.focus)}><Trash2 size={15} /></button>
              </div>
            ))}
            {!filtered.length && <div className={cx('px-4 py-8 text-center text-sm', T.muted)}>Aucun résultat.</div>}
          </Card>
        </>
      )}
    </div>
  );
}
