import React, { useState } from 'react';
import { Share2, Check } from 'lucide-react';
import { Button } from './ui.jsx';

export const SHARE_URL = import.meta.env.VITE_SHARE_URL || (typeof location !== 'undefined' ? location.origin + location.pathname : '');

export function buildShareText({ number, record, streak }) {
  const sq = (m) => (m.ok ? '🟩' : '🟥');
  const L = record.marks.filter((m) => m.part <= 4).map(sq).join('');
  const R = record.marks.filter((m) => m.part >= 5).map(sq).join('');
  const mins = Math.round((record.seconds || 0) / 60);
  return [
    `TOEIC Daily C1 #${number} · ${record.correct}/${record.total}`,
    `🎧 ${L}`,
    `📖 ${R}`,
    `🔥 ${streak} jour${streak > 1 ? 's' : ''} d'affilée${mins ? ` · ⏱ ${mins} min` : ''}`,
    SHARE_URL,
  ].join('\n');
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* repli */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch { return false; }
}

export default function ShareButton({ text }) {
  const [status, setStatus] = useState('idle');
  const onClick = async () => setStatus((await copy(text)) ? 'copied' : 'failed');
  return (
    <div className="space-y-3">
      <Button size="lg" onClick={onClick} className="w-full sm:w-auto">
        {status === 'copied' ? <><Check size={18} /> Copié dans le presse-papier</> : <><Share2 size={18} /> Partager mon score du jour</>}
      </Button>
      {status === 'failed' && (
        <div>
          <p className="mb-1 text-xs text-slate-500">Copie automatique bloquée : sélectionnez le texte ci-dessous.</p>
          <textarea readOnly value={text} rows={5} onFocus={(e) => e.target.select()} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-sm dark:border-ink-800 dark:bg-ink-850" />
        </div>
      )}
    </div>
  );
}
