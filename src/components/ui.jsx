import React from 'react';
import { cn } from '@/lib/utils';
import { Button as UIButton } from '@/components/ui/button';
import { Card as UICard } from '@/components/ui/card';
import { Badge as UIBadge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';

export const cx = cn;

// Jetons partagés du design system
export const T = {
  card: 'rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-ink-800 dark:bg-ink-900 dark:shadow-none',
  muted: 'text-slate-500 dark:text-slate-400',
  subtle: 'bg-slate-50 dark:bg-ink-850',
  divider: 'border-slate-200 dark:border-ink-800',
  focus: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-ink-950',
};

// Primitives : façade fine sur les composants shadcn/ui (API historique conservée).
const VARIANT = { primary: 'default', dark: 'dark', secondary: 'outline', ghost: 'ghost' };
const SIZE = { sm: 'sm', md: 'default', lg: 'lg', xl: 'xl' };
export function Button({ variant = 'primary', size = 'md', ...props }) {
  return <UIButton variant={VARIANT[variant] || variant} size={SIZE[size] || size} {...props} />;
}

export const Card = UICard;

export function Badge({ tone = 'slate', ...props }) {
  return <UIBadge variant={tone === 'slate' ? 'default' : tone} {...props} />;
}

export function Kbd({ children, className }) {
  return (
    <kbd className={cx('hidden h-5 min-w-5 items-center justify-center rounded border border-slate-200 bg-white px-1 text-[10px] font-semibold text-slate-400 shadow-[0_1px_0_rgba(15,23,42,0.06)] sm:inline-flex dark:border-ink-700 dark:bg-ink-850 dark:text-slate-500', className)}>
      {children}
    </kbd>
  );
}

export function ProgressBar({ value, className, tone = 'indigo' }) {
  const fill = { indigo: 'bg-primary', amber: 'bg-warning', green: 'bg-success', red: 'bg-danger' }[tone];
  return <Progress value={Math.round(Math.min(1, Math.max(0, value || 0)) * 100)} className={className} indicatorClassName={fill} />;
}

export function SectionTitle({ children, right }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">{children}</h2>
      {right}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} className="mt-0.5" />
    </label>
  );
}

export function Segmented({ value, options, onChange, size = 'md', className }) {
  return (
    <div className={cx('inline-flex rounded-xl bg-slate-100 p-1 dark:bg-ink-850', className)}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} aria-pressed={value === o.value}
          className={cx('rounded-lg font-medium tabular-nums transition-all', T.focus,
            size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-sm',
            value === o.value ? 'bg-white text-slate-900 shadow-sm dark:bg-ink-700 dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const pct = (c, t) => (t ? Math.round((c / t) * 100) : 0);

export function formatTime(s) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}

// Raccourcis clavier globaux (ignorés pendant la saisie de texte)
export function useHotkeys(handler, deps) {
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      handler(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
