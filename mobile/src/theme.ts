import { useMemo } from 'react';
import { type ImageStyle, StyleSheet, type TextStyle, useColorScheme, type ViewStyle } from 'react-native';

const light = {
  dark: false,
  bg: '#f3f5f8', surface: '#ffffff', raised: '#eef1f5', text: '#17202b', muted: '#5f6b7a', border: '#dde2ea',
  primary: '#0b62c4', onPrimary: '#ffffff', danger: '#c0302b', dangerBg: '#fdecea', infoBg: '#e8f1fb', infoText: '#0b4f8a',
  boundary: '#0f766e', boundaryFill: 'rgba(15,118,110,0.05)', boundaryActive: 'rgba(15,118,110,0.18)',
};

const dark: typeof light = {
  dark: true,
  bg: '#0e131a', surface: '#171e28', raised: '#212a36', text: '#e6eaf0', muted: '#9aa6b7', border: '#2c3644',
  primary: '#5a9cff', onPrimary: '#06121f', danger: '#ff7b72', dangerBg: '#3a1a1a', infoBg: '#142a44', infoText: '#9cc7f5',
  boundary: '#5eead4', boundaryFill: 'rgba(94,234,212,0.05)', boundaryActive: 'rgba(94,234,212,0.18)',
};

export type Theme = typeof light;

/** Sigue el tema del sistema. */
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

export function useStyles<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(factory: (t: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => StyleSheet.create(factory(theme)), [theme, factory]);
}

// Estilo oscuro de Google Maps (Android); en iOS basta `userInterfaceStyle`.
export const DARK_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#1d2630' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#a9b4c2' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#141a22' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#313c4a' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#4a5566' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f1720' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1c2e27' }] },
  { featureType: 'poi', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];
