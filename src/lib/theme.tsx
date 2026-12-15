import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadPrefs, savePrefs } from './storage';

export interface Accent {
  key: string;
  name: string;
  main: string;
  soft: string;
  glow: string;
}

// Every theme is free.
export const ACCENTS: Accent[] = [
  { key: 'ember', name: 'Ember', main: '#FF9F43', soft: 'rgba(255,159,67,0.16)', glow: '#FF6B35' },
  { key: 'lagoon', name: 'Lagoon', main: '#2DD4BF', soft: 'rgba(45,212,191,0.16)', glow: '#0EA5E9' },
  { key: 'orchid', name: 'Orchid', main: '#C084FC', soft: 'rgba(192,132,252,0.16)', glow: '#8B5CF6' },
  { key: 'rose', name: 'Rose', main: '#FB7185', soft: 'rgba(251,113,133,0.16)', glow: '#E11D48' },
  { key: 'lime', name: 'Lime', main: '#A3E635', soft: 'rgba(163,230,53,0.16)', glow: '#22C55E' },
  { key: 'sky', name: 'Sky', main: '#60A5FA', soft: 'rgba(96,165,250,0.16)', glow: '#6366F1' },
];

export const base = {
  bg: '#090A10',
  bg2: '#12121E',
  card: 'rgba(255,255,255,0.045)',
  cardStrong: 'rgba(255,255,255,0.08)',
  border: 'rgba(255,255,255,0.08)',
  text: '#F5F3EE',
  muted: '#9C9AAB',
  faint: '#5E5C6E',
  danger: '#F87171',
  warning: '#FBBF24',
  success: '#4ADE80',
  radius: 18,
};

interface ThemeCtx {
  accent: Accent;
  setAccent: (key: string) => void;
  c: typeof base & { accent: string; accentSoft: string; glow: string };
}

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [accentKey, setAccentKey] = useState('ember');
  useEffect(() => {
    loadPrefs().then((p) => p.accent && setAccentKey(p.accent));
  }, []);
  const value = useMemo<ThemeCtx>(() => {
    const accent = ACCENTS.find((a) => a.key === accentKey) ?? ACCENTS[0];
    return {
      accent,
      setAccent: (key) => {
        setAccentKey(key);
        loadPrefs().then((p) => savePrefs({ ...p, accent: key }));
      },
      c: { ...base, accent: accent.main, accentSoft: accent.soft, glow: accent.glow },
    };
  }, [accentKey]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTheme outside ThemeProvider');
  return v;
}
