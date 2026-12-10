import React from 'react';
import { motion } from 'framer-motion';
import { Dumbbell, GraduationCap, Layers, ChartColumn, Sun, Moon, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

// 4 entrées maximum : S'entraîner, Cours, Vocabulaire, Progrès.
export const TABS = [
  { id: 'home', label: "S'entraîner", icon: Dumbbell },
  { id: 'courses', label: 'Cours', icon: GraduationCap },
  { id: 'vocab', label: 'Vocabulaire', icon: Layers },
  { id: 'stats', label: 'Progrès', icon: ChartColumn },
];
export const tabOf = (view) => (['courses', 'vocab', 'stats'].includes(view) ? view : 'home');

const ThemeButton = ({ dark, onToggle }) => (
  <button aria-label={dark ? 'Thème clair' : 'Thème sombre'} onClick={onToggle}
    className="grid size-10 place-items-center rounded-xl text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
    {dark ? <Sun size={18} /> : <Moon size={18} />}
  </button>
);

export function TopBar({ view, onNav, dark, onToggleTheme, streak, dueCards }) {
  const active = tabOf(view);
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:h-16 sm:px-6">
        <button onClick={() => onNav('home')} className="flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-sm font-bold text-white shadow-sm shadow-indigo-600/30">T</span>
          <span className="text-[15px] font-semibold tracking-tight">TOEIC Daily</span>
        </button>

        {/* Navigation principale (ordinateur et tablette) */}
        <nav className="mx-auto hidden items-center gap-1 md:flex" aria-label="Navigation principale">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => onNav(id)} aria-current={active === id ? 'page' : undefined}
              className={cn('relative flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-medium outline-none transition-colors duration-150 focus-visible:ring-[3px] focus-visible:ring-ring/50',
                active === id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
              {active === id && <motion.span layoutId="nav-pill" transition={{ duration: 0.2, ease: 'easeOut' }} className="absolute inset-0 rounded-xl bg-muted" />}
              <Icon size={17} className="relative" />
              <span className="relative">{label}</span>
              {id === 'vocab' && dueCards > 0 && <span className="relative rounded-full bg-primary px-1.5 text-[11px] font-semibold tabular-nums text-white">{dueCards}</span>}
            </button>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0">
          <span title="Série de jours consécutifs" className="flex h-10 items-center gap-1 rounded-xl px-2 text-sm font-semibold tabular-nums text-warning">
            <Flame size={17} strokeWidth={2.25} /> {streak}
          </span>
          <ThemeButton dark={dark} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}

// Barre d'onglets fixe en bas (mobile), cibles de 64 px de haut au pouce.
export function BottomTabs({ view, onNav, dueCards }) {
  const active = tabOf(view);
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/90 pb-safe backdrop-blur-md md:hidden">
      <div className="grid h-16 grid-cols-4">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => onNav(id)} aria-current={active === id ? 'page' : undefined}
            className={cn('relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium outline-none transition-colors duration-150',
              active === id ? 'text-primary' : 'text-muted-foreground')}>
            {active === id && <motion.span layoutId="tab-dot" transition={{ duration: 0.2, ease: 'easeOut' }} className="absolute top-0 h-0.5 w-10 rounded-full bg-primary" />}
            <span className="relative">
              <Icon size={22} strokeWidth={active === id ? 2.25 : 1.9} />
              {id === 'vocab' && dueCards > 0 && <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-semibold leading-4 tabular-nums text-white">{dueCards}</span>}
            </span>
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
