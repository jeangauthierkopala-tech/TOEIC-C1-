import React, { useRef, useState } from 'react';
import { Target, ArrowRight, Flame, Trophy, CalendarCheck, ChartColumn, Settings2, HardDriveDownload, Download, Upload, CircleCheck, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { exportState, parseBackup } from '../engine/storage.js';
import { Card, SectionTitle, Toggle, Segmented, pct, cx, T } from './ui.jsx';
import { PART_INFO } from '../data/index.js';
import { localDateKey } from '../engine/rng.js';

function SettingsDialog({ open, onOpenChange, s, onSettings }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Paramètres</DialogTitle>
          <DialogDescription>Enregistrés automatiquement sur cet appareil.</DialogDescription>
        </DialogHeader>
        <div className="divide-y divide-border">
          <Toggle label="Question suivante automatique" hint="Défi et test blanc : passe à la question suivante dès que vous répondez." checked={s.autoAdvance} onChange={(v) => onSettings({ autoAdvance: v })} />
          <Toggle label="Chronomètre" hint="Rythme conseillé : environ 30 s par question en Part 5, 1 min en Part 7." checked={s.timer} onChange={(v) => onSettings({ timer: v })} />
          <Toggle label="Écoute unique" hint="Comme le jour J : l'audio ne se rejoue pas avant la correction." checked={s.strictAudio} onChange={(v) => onSettings({ strictAudio: v })} />
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <div className="text-sm font-medium">Vitesse de la voix</div>
              <div className="mt-0.5 text-xs text-muted-foreground">Le vrai test est à débit naturel : visez 1.0× ou plus.</div>
            </div>
            <Segmented size="sm" value={s.rate} onChange={(rate) => onSettings({ rate })} options={[{ value: 0.9, label: '0.9×' }, { value: 1, label: '1.0×' }, { value: 1.15, label: '1.15×' }]} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function BackupDialog({ open, onOpenChange, state, onImport }) {
  const input = useRef(null);
  const [msg, setMsg] = useState(null);
  const download = async () => {
    const filename = `toeic-daily-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    const data = exportState(state);
    // Dans l'artefact Claude : capacité « downloads » ; ailleurs (Vercel, Netlify) : lien classique.
    const downloads = window.claude?.use ? await Promise.race([window.claude.use('downloads'), new Promise((r) => setTimeout(() => r(null), 1500))]) : null;
    if (downloads) {
      try {
        await downloads.save({ filename, data });
        setMsg({ ok: true, t: 'Fichier de sauvegarde enregistré.' });
      } catch (err) {
        setMsg({ ok: false, t: err?.code === 'declined' ? 'Export annulé.' : 'Export impossible ici : ouvrez l\'app dans un navigateur sur ordinateur.' });
      }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg({ ok: true, t: 'Fichier de sauvegarde téléchargé.' });
  };
  const load = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const next = parseBackup(await f.text());
      onImport(next);
      setMsg({ ok: true, t: `Sauvegarde restaurée : ${Object.keys(next.daily).length} défis, ${next.vocab.length} mots.` });
    } catch (err) {
      setMsg({ ok: false, t: err instanceof SyntaxError ? 'Fichier illisible : JSON invalide.' : err.message });
    }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setMsg(null); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sauvegarde</DialogTitle>
          <DialogDescription>Votre progression est stockée dans ce navigateur. Exportez-la pour la conserver ou la transférer sur un autre appareil.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="outline" size="lg" onClick={download}><Download size={18} /> Exporter (JSON)</Button>
          <Button variant="outline" size="lg" onClick={() => input.current?.click()}><Upload size={18} /> Importer</Button>
          <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={load} aria-label="Importer une sauvegarde" />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">L'import remplace la progression actuelle de cet appareil.</p>
        {msg && (
          <div className={cx('mt-3 flex items-start gap-2 rounded-xl p-3 text-sm', msg.ok ? 'bg-success-soft text-success-ink dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-danger-soft text-danger-ink dark:bg-red-500/10 dark:text-red-300')}>
            {msg.ok ? <CircleCheck size={17} className="mt-0.5 shrink-0" /> : <AlertTriangle size={17} className="mt-0.5 shrink-0" />} {msg.t}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function Stats({ state, streak, best, onPracticeErrors, onSettings, onImport }) {
  const [dialog, setDialog] = useState(null);
  const days = [];
  for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(localDateKey(d)); }
  const tags = Object.entries(state.errors.tags).sort((a, b) => b[1].count - a[1].count).slice(0, 8);
  const maxTag = tags[0]?.[1].count || 1;
  const all = Object.values(state.daily);
  const avg = all.length ? `${pct(all.reduce((s, r) => s + r.correct, 0), all.reduce((s, r) => s + r.total, 0))} %` : '—';
  const s = state.settings;

  return (
    <div className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:px-6 sm:pt-10 md:pb-20">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Progrès</h1>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setDialog('settings')}><Settings2 size={16} /> Paramètres</Button>
          <Button variant="ghost" size="sm" onClick={() => setDialog('backup')}><HardDriveDownload size={16} /> Sauvegarde</Button>
        </div>
      </div>
      <SettingsDialog open={dialog === 'settings'} onOpenChange={(o) => setDialog(o ? 'settings' : null)} s={s} onSettings={onSettings} />
      <BackupDialog open={dialog === 'backup'} onOpenChange={(o) => setDialog(o ? 'backup' : null)} state={state} onImport={onImport} />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[[Flame, 'Série en cours', `${streak} j`, true], [Trophy, 'Meilleure série', `${best} j`, true], [CalendarCheck, 'Défis joués', all.length], [ChartColumn, 'Moyenne des défis', avg]].map(([Icon, l, v, amber]) => (
          <Card key={l} className="p-4">
            <div className={cx('flex items-center gap-1.5 text-xs font-medium', amber ? 'text-[#D97706]' : T.muted)}><Icon size={14} /> {l}</div>
            <div className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{v}</div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle>14 derniers jours</SectionTitle>
          <div className="flex h-40 items-end gap-1.5">
            {days.map((d) => {
              const r = state.daily[d];
              const h = r ? Math.max(8, pct(r.correct, r.total)) : 0;
              const today = d === localDateKey();
              return (
                <div key={d} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={r ? `${d} : ${r.correct}/${r.total}` : `${d} : non joué`}>
                  {r && <span className="text-[10px] font-medium tabular-nums text-slate-500">{r.correct}</span>}
                  <div className={cx('w-full rounded-md transition-all', r ? 'bg-indigo-600 dark:bg-indigo-500' : 'bg-slate-100 dark:bg-ink-800')} style={{ height: r ? `${h}%` : '4px' }} />
                  <span className={cx('text-[10px] tabular-nums', today ? 'font-semibold text-indigo-600 dark:text-indigo-400' : 'text-slate-400')}>{Number(d.slice(8))}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitle>Réussite par partie (tous modes)</SectionTitle>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6, 7].map((p) => {
              const st = state.partStats[p];
              const v = st ? pct(st.correct, st.answered) : 0;
              return (
                <div key={p} className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_4.5rem] items-center gap-3 text-sm">
                  <span className="truncate text-slate-600 dark:text-slate-300">{PART_INFO[p].short} · {PART_INFO[p].name}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-ink-800"><div className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500" style={{ width: `${v}%` }} /></div>
                  <span className="text-right text-xs tabular-nums text-slate-500">{st ? `${v} % · ${st.answered}` : '—'}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <SectionTitle right={tags.length > 0 && (
          <button onClick={onPracticeErrors} className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
            <Target size={15} /> Retravailler mes erreurs <ArrowRight size={14} />
          </button>)}>
          Pièges les plus fréquents
        </SectionTitle>
        {tags.length === 0 ? <p className={cx('text-sm', T.muted)}>Aucune erreur enregistrée pour l'instant.</p> : (
          <div className="grid gap-x-8 gap-y-3 md:grid-cols-2">
            {tags.map(([tag, v]) => (
              <div key={tag} className="grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)_2rem] items-center gap-3 text-sm">
                <span className="truncate" title={tag}>{tag}</span>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-ink-800"><div className="h-full rounded-full bg-[#EF4444]/80" style={{ width: `${(v.count / maxTag) * 100}%` }} /></div>
                <span className="text-right tabular-nums text-slate-500">{v.count}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

    </div>
  );
}
