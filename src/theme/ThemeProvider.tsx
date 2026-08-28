/**
 * Theme context.
 *
 * Everything visual is read from here — `useTheme()` returns the palette for the active mode plus
 * the spacing, radius and type scales. Components never import `palettes` directly, so switching
 * to dark is one state change rather than a hunt through every StyleSheet.
 *
 * The preference is `system`, `light` or `dark`. `system` is the default because a cozy app that
 * ignores the phone's night setting is the app that burns someone's eyes at 2am; the explicit
 * options exist because the brief asks for a dark mode toggle, and a toggle that only obeys the OS
 * is not a toggle.
 *
 * The chosen preference is persisted through `settingsRepository`, so it survives a restart.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { settingsRepository } from '@/data/repositories/settingsRepository';

import {
  CONTENT_MAX_WIDTH,
  duration,
  palettes,
  radius,
  spacing,
  TABLET_BREAKPOINT,
  type,
  type Palette,
  type ThemeMode,
} from './tokens';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Theme {
  mode: ThemeMode;
  preference: ThemePreference;
  colors: Palette;
  spacing: typeof spacing;
  radius: typeof radius;
  type: typeof type;
  duration: typeof duration;
  contentMaxWidth: number;
  tabletBreakpoint: number;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<Theme | null>(null);

const PREFERENCE_KEY = 'theme.preference';

function isPreference(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function ThemeProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    let cancelled = false;

    settingsRepository
      .get(PREFERENCE_KEY)
      .then((stored) => {
        if (!cancelled && isPreference(stored)) setPreferenceState(stored);
      })
      // A theme that cannot be read is not worth crashing over — the default is a working theme.
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    void settingsRepository.set(PREFERENCE_KEY, next).catch(() => undefined);
  }, []);

  const mode: ThemeMode = preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo<Theme>(
    () => ({
      mode,
      preference,
      colors: palettes[mode],
      spacing,
      radius,
      type,
      duration,
      contentMaxWidth: CONTENT_MAX_WIDTH,
      tabletBreakpoint: TABLET_BREAKPOINT,
      setPreference,
    }),
    [mode, preference, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside a ThemeProvider.');
  return theme;
}
