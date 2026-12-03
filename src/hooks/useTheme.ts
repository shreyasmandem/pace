import { useEffect, useState } from 'react';
import { usePaceStore } from '../state/store';

export function useThemeEffect() {
  const theme = usePaceStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
  }, [theme]);
}

export function useResolvedTheme(): 'light' | 'dark' {
  const theme = usePaceStore((s) => s.theme);
  const [systemLight, setSystemLight] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: light)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e: MediaQueryListEvent) => setSystemLight(e.matches);
    setSystemLight(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (theme !== 'system') return theme;
  return systemLight ? 'light' : 'dark';
}
