import type { AccentPreset, DesignStyle, PlayerSettings, Track } from './types';

export interface AudionixColorTokens {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  primarySoft: string;
  ring: string;
  bg: string;
  surface: string;
  surfaceHigh: string;
  border: string;
  swatch: string;
  label: string;
}

interface AccentPalette {
  label: string;
  swatch: string;
  dark: {
    primary: string;
    onPrimary: string;
    primaryContainer: string;
    onPrimaryContainer: string;
    primarySoft: string;
    ring: string;
  };
  light: {
    primary: string;
    onPrimary: string;
    primaryContainer: string;
    onPrimaryContainer: string;
    primarySoft: string;
    ring: string;
  };
}

/**
 */
export const ACCENT_PALETTES: Record<AccentPreset, AccentPalette> = {
  audionix: {
    label: 'Audionix Blue',
    swatch: '#4285F4',
    dark: {
      primary: '#A8C7FA',
      onPrimary: '#062E6F',
      primaryContainer: '#0842A0',
      onPrimaryContainer: '#D3E3FD',
      primarySoft: 'rgba(168, 199, 250, 0.14)',
      ring: 'rgba(168, 199, 250, 0.45)',
    },
    light: {
      primary: '#1B5FC7',
      onPrimary: '#FFFFFF',
      primaryContainer: '#D8E5FF',
      onPrimaryContainer: '#001B3F',
      primarySoft: 'rgba(27, 95, 199, 0.12)',
      ring: 'rgba(27, 95, 199, 0.35)',
    },
  },
  rose: {
    label: 'Crimson',
    swatch: '#ED5564',
    dark: {
      primary: '#FFB2B9',
      onPrimary: '#67001B',
      primaryContainer: '#8E132E',
      onPrimaryContainer: '#FFDADC',
      primarySoft: 'rgba(255, 178, 185, 0.14)',
      ring: 'rgba(255, 178, 185, 0.45)',
    },
    light: {
      primary: '#C02942',
      onPrimary: '#FFFFFF',
      primaryContainer: '#FFDADC',
      onPrimaryContainer: '#40000D',
      primarySoft: 'rgba(192, 41, 66, 0.11)',
      ring: 'rgba(192, 41, 66, 0.35)',
    },
  },
  emerald: {
    label: 'Sage Green',
    swatch: '#34A853',
    dark: {
      primary: '#8CD9A3',
      onPrimary: '#00391B',
      primaryContainer: '#00522A',
      onPrimaryContainer: '#B4F2C4',
      primarySoft: 'rgba(140, 217, 163, 0.14)',
      ring: 'rgba(140, 217, 163, 0.45)',
    },
    light: {
      primary: '#196B38',
      onPrimary: '#FFFFFF',
      primaryContainer: '#B4F2C4',
      onPrimaryContainer: '#00210D',
      primarySoft: 'rgba(25, 107, 56, 0.11)',
      ring: 'rgba(25, 107, 56, 0.35)',
    },
  },
  violet: {
    label: 'Monet Violet',
    swatch: '#8B6CE8',
    dark: {
      primary: '#CFC0FF',
      onPrimary: '#351D75',
      primaryContainer: '#4C368D',
      onPrimaryContainer: '#E9DDFF',
      primarySoft: 'rgba(207, 192, 255, 0.14)',
      ring: 'rgba(207, 192, 255, 0.45)',
    },
    light: {
      primary: '#5F45A6',
      onPrimary: '#FFFFFF',
      primaryContainer: '#E9DDFF',
      onPrimaryContainer: '#1D0061',
      primarySoft: 'rgba(95, 69, 166, 0.11)',
      ring: 'rgba(95, 69, 166, 0.35)',
    },
  },
  amber: {
    label: 'Warm Amber',
    swatch: '#D98A2B',
    dark: {
      primary: '#F8BD72',
      onPrimary: '#472900',
      primaryContainer: '#663D00',
      onPrimaryContainer: '#FFDCBA',
      primarySoft: 'rgba(248, 189, 114, 0.14)',
      ring: 'rgba(248, 189, 114, 0.45)',
    },
    light: {
      primary: '#9A5B00',
      onPrimary: '#FFFFFF',
      primaryContainer: '#FFDCBA',
      onPrimaryContainer: '#311A00',
      primarySoft: 'rgba(154, 91, 0, 0.11)',
      ring: 'rgba(154, 91, 0, 0.35)',
    },
  },
};

const DYNAMIC_PRESET_ORDER: AccentPreset[] = [
  'audionix',
  'violet',
  'rose',
  'emerald',
  'amber',
];

interface SurfaceTokens {
  bg: string;
  surface: string;
  surfaceHigh: string;
  border: string;
}

type SurfaceTable = Record<DesignStyle, { light: SurfaceTokens; dark: SurfaceTokens; black: SurfaceTokens }>;

/**
 * Base surface colors for every design. Geometry (borders, radius, shadows) lives in
 * app/designs.css, keyed by the data-design attribute that MusicProvider sets on <html>.
 */
const SURFACES: SurfaceTable = {
  'neo-brutalism': {
    light: { bg: '#F3EFE4', surface: '#FFFFFF', surfaceHigh: '#EAE4D2', border: '#111111' },
    dark: { bg: '#080808', surface: '#101010', surfaceHigh: '#191919', border: '#E9E7E0' },
    black: { bg: '#000000', surface: '#070707', surfaceHigh: '#101010', border: '#E9E7E0' },
  },
  'liquid-glass': {
    light: { bg: '#F7F8FC', surface: '#FFFFFF', surfaceHigh: '#EDF0F7', border: 'rgba(15, 23, 42, 0.08)' },
    dark: { bg: '#07080B', surface: '#0F1014', surfaceHigh: '#171920', border: 'rgba(255, 255, 255, 0.08)' },
    black: { bg: '#000000', surface: '#060608', surfaceHigh: '#0E0F13', border: 'rgba(255, 255, 255, 0.10)' },
  },
  glassmorphism: {
    light: { bg: '#DCE5F4', surface: 'rgba(255, 255, 255, 0.58)', surfaceHigh: 'rgba(255, 255, 255, 0.76)', border: 'rgba(255, 255, 255, 0.80)' },
    dark: { bg: '#04060C', surface: 'rgba(14, 18, 32, 0.66)', surfaceHigh: 'rgba(24, 30, 50, 0.74)', border: 'rgba(255, 255, 255, 0.12)' },
    black: { bg: '#000000', surface: 'rgba(14, 14, 18, 0.66)', surfaceHigh: 'rgba(24, 24, 30, 0.74)', border: 'rgba(255, 255, 255, 0.12)' },
  },
  neumorphism: {
    light: { bg: '#E3E8F0', surface: '#E3E8F0', surfaceHigh: '#D8DEE9', border: 'transparent' },
    dark: { bg: '#14161B', surface: '#14161B', surfaceHigh: '#0E1014', border: 'transparent' },
    black: { bg: '#0B0C0F', surface: '#0B0C0F', surfaceHigh: '#07080A', border: 'transparent' },
  },
};

function resolveSurfaces(design: DesignStyle, isDark: boolean, pureBlack: boolean): SurfaceTokens {
  const table = SURFACES[design] ?? SURFACES['neo-brutalism'];
  if (!isDark) return table.light;
  return pureBlack ? table.black : table.dark;
}

function hashVideoId(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 33 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/**
 * - Supports Pure Black AMOLED (#000000) when theme === 'dark' and pureBlack === true.
 * - When dynamicColor is enabled and a track is playing, derives a cohesive Material You
 *   seed from the track without expensive canvas pixel-readbacks on low-end phones.
 */
export function resolveAudionixTheme(
  settings: Pick<PlayerSettings, 'theme' | 'pureBlack' | 'dynamicColor' | 'accentPreset'> & {
    designStyle?: DesignStyle;
  },
  currentTrack?: Pick<Track, 'videoId' | 'title'> | null
): {
  activePreset: AccentPreset;
  tokens: AudionixColorTokens;
} {
  const isDark = settings.theme === 'dark';
  const activePreset: AccentPreset =
    settings.dynamicColor && currentTrack?.videoId
      ? DYNAMIC_PRESET_ORDER[
          hashVideoId(currentTrack.videoId) % DYNAMIC_PRESET_ORDER.length
        ]
      : settings.accentPreset || 'audionix';

  const palette = ACCENT_PALETTES[activePreset] || ACCENT_PALETTES.audionix;
  const accent = isDark ? palette.dark : palette.light;

  const surfaces = resolveSurfaces(settings.designStyle ?? 'neo-brutalism', isDark, settings.pureBlack);

  return {
    activePreset,
    tokens: {
      ...accent,
      ...surfaces,
      swatch: palette.swatch,
      label: palette.label,
    },
  };
}
