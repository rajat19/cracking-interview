'use client';

import type { MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { prefersReducedMotion, startViewTransition } from '@/lib/viewTransition';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const next = theme === 'light' ? 'night shift (dark theme)' : 'day shift (light theme)';

  // The new theme spreads out from the button as a circle.
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (!document.startViewTransition || prefersReducedMotion()) return toggleTheme();
    const root = document.documentElement;
    root.style.setProperty('--vx', `${e.clientX}px`);
    root.style.setProperty('--vy', `${e.clientY}px`);
    root.classList.add('theme-anim');
    const done = () => root.classList.remove('theme-anim');
    startViewTransition(() => flushSync(toggleTheme)).finished.then(done, done);
  };

  return (
    <Button variant="outline" size="icon" onClick={onClick} aria-label={`Switch to ${next}`}>
      {theme === 'light' ? <Moon aria-hidden /> : <Sun aria-hidden />}
    </Button>
  );
}
