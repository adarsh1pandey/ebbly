import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import type { Energy } from '../lib/types';
import { useStore } from '../store/useStore';

export interface Palette {
  scheme: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  danger: string;
  win: string;
  energy: Record<Energy, string>;
  energySoft: Record<Energy, string>;
}

const light: Palette = {
  scheme: 'light',
  bg: '#F6F1EA',
  surface: '#FFFDF9',
  surfaceAlt: '#EFE7DC',
  text: '#1F2A30',
  textMuted: '#5B676C',
  border: '#E3D8CA',
  accent: '#2B6A6E',
  accentSoft: '#D8EAE7',
  onAccent: '#FFFFFF',
  danger: '#B4463A',
  win: '#C0712F',
  energy: { low: '#7A71B8', medium: '#2E8A83', high: '#C9782A' },
  energySoft: { low: '#E9E6F6', medium: '#DCEFEC', high: '#F8E8D6' },
};

const dark: Palette = {
  scheme: 'dark',
  bg: '#0F171A',
  surface: '#162125',
  surfaceAlt: '#1D2A2F',
  text: '#EDF2F0',
  textMuted: '#9AAAAD',
  border: '#263639',
  accent: '#7CC4BE',
  accentSoft: '#1D3637',
  onAccent: '#0C1A1B',
  danger: '#E8857A',
  win: '#E9A766',
  energy: { low: '#ABA4E6', medium: '#6CC6BD', high: '#EFB06B' },
  energySoft: { low: '#26243A', medium: '#18332F', high: '#3A2A19' },
};

export const fonts = {
  display: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_400Regular_Italic',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 };

const ThemeContext = createContext<Palette>(light);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const pref = useStore((s) => s.settings.theme);
  const palette = useMemo(() => {
    const mode = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
    return mode === 'dark' ? dark : light;
  }, [pref, system]);
  return <ThemeContext.Provider value={palette}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
export const palettes = { light, dark };
