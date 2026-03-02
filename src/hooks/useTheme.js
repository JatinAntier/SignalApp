// ─── FILE: src/hooks/useTheme.js ──────────────────────────────────

/**
 * Custom hook for theme-related logic: retrieving current theme colors
 * and switching themes.
 * @module hooks/useTheme
 */

import { useCallback, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { THEME } from '../constants/ui';
import { setTheme as setThemeAction } from '../store/settings/settingsSlice';
import { getTheme as getThemeSelector } from '../store/settings/settingsSelectors';

/**
 * Hook providing current theme colors and methods for theme control.
 * @returns {Object} Theme colors and control methods
 */
export const useTheme = () => {
  const dispatch = useDispatch();
  const themeName = useSelector(getThemeSelector);

  const colors = useMemo(() => {
    return themeName === 'dark' ? THEME.DARK : THEME.LIGHT;
  }, [themeName]);

  const toggleTheme = useCallback(() => {
    const nextTheme = themeName === 'dark' ? 'light' : 'dark';
    dispatch(setThemeAction(nextTheme));
  }, [dispatch, themeName]);

  const isDarkMode = themeName === 'dark';

  return {
    isDarkMode,
    colors,
    themeName,
    toggleTheme,
    setTheme: (name) => dispatch(setThemeAction(name))
  };
};

export default useTheme;
