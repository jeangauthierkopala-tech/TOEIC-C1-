import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utilitaire shadcn/ui : fusionne les classes Tailwind sans conflits.
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
