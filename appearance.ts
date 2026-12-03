import type { RadiusPreference } from './types';

export const DEFAULT_ACCENT_COLOR = '#0D7A6E';

export type AppearanceFields = {
  accentColor: string;
  canvasColor: string;
  radius: RadiusPreference;
};

export const DEFAULT_APPEARANCE: AppearanceFields = {
  accentColor: DEFAULT_ACCENT_COLOR,
  canvasColor: '',
  radius: 'lg',
};

export const APPEARANCE_PRESETS = [
  { id: 'map', label: 'الخريطة', accent: '#0D7A6E', canvas: '' },
  { id: 'ocean', label: 'محيط', accent: '#1D4ED8', canvas: '#E6EDFA' },
  { id: 'violet', label: 'بنفسجي', accent: '#6D28D9', canvas: '#EEEAF8' },
  { id: 'sand', label: 'رمل', accent: '#8A4B0F', canvas: '#F3EDE2' },
  { id: 'stone', label: 'حجر', accent: '#334155', canvas: '#ECEDEF' },
  { id: 'midnight', label: 'منتصف الليل', accent: '#38BDF8', canvas: '#0B1526' },
] as const;

export const ACCENT_SWATCHES = [
  { hex: '#0D7A6E', label: 'تركواز' },
  { hex: '#1D4ED8', label: 'أزرق' },
  { hex: '#6D28D9', label: 'بنفسجي' },
  { hex: '#BE185D', label: 'وردي' },
  { hex: '#8A4B0F', label: 'بني' },
  { hex: '#334155', label: 'رمادي' },
] as const;

export const CANVAS_SWATCHES = [
  { hex: '#E6EDFA', label: 'أزرق فاتح' },
  { hex: '#EEEAF8', label: 'بنفسجي فاتح' },
  { hex: '#F3EDE2', label: 'رملي' },
  { hex: '#ECEDEF', label: 'حجر' },
  { hex: '#0B1526', label: 'كحلي' },
  { hex: '#111111', label: 'أسود' },
] as const;

type RGB = [number, number, number];

const WHITE: RGB = [255, 255, 255];
const DARK_INK: RGB = [11, 42, 51];
const LIGHT_INK: RGB = [232, 242, 246];

export function normalizeHex(input: string, fallback = DEFAULT_ACCENT_COLOR): string {
  let hex = (input || '').trim().replace('#', '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(hex)) {
    hex = hex.split('').map((c) => c + c).join('');
  }
  if (!/^[0-9a-f]{6}$/.test(hex)) return fallback;
  return `#${hex}`;
}

function hexToRgb(hex: string): RGB {
  const h = normalizeHex(hex).slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function luminance([r, g, b]: RGB): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const mix = (from: RGB, to: RGB, t: number): RGB =>
  from.map((c, i) => Math.round(c + (to[i] - c) * t)) as RGB;

export const isLightColor = (hex: string): boolean => luminance(hexToRgb(hex)) > 0.45;

const CANVAS_TOKENS = ['canvas', 'surface', 'elevated', 'room', 'line', 'ink', 'muted', 'danger'];

/** Every color token the settings control, as `{ name: rgb }`. */
export function appearanceTokens(accentHex: string, canvasHex: string, dark: boolean): Record<string, RGB> {
  const tokens: Record<string, RGB> = {};
  const canvas = canvasHex ? hexToRgb(canvasHex) : null;
  const onDark = canvas ? luminance(canvas) <= 0.45 : dark;

  // Keep the accent readable as text on whatever it sits on.
  let brand = hexToRgb(accentHex);
  const ground = canvas ?? (dark ? ([12, 28, 34] as RGB) : ([227, 240, 245] as RGB));
  for (let i = 0; i < 20 && contrast(brand, ground) < 4.5; i += 1) {
    brand = mix(brand, onDark ? WHITE : [0, 0, 0], 0.1);
  }
  tokens.brand = brand;
  tokens['brand-ink'] = contrast(brand, WHITE) >= contrast(brand, DARK_INK) ? WHITE : DARK_INK;

  if (canvas) {
    const ink = onDark ? LIGHT_INK : DARK_INK;
    const elevated = mix(canvas, WHITE, onDark ? 0.1 : 0.85);
    tokens.canvas = canvas;
    tokens.surface = mix(canvas, ink, 0.05);
    tokens.elevated = elevated;
    tokens.room = onDark ? mix(elevated, WHITE, 0.08) : mix(elevated, canvas, 0.55);
    tokens.line = mix(canvas, ink, 0.16);
    tokens.ink = ink;
    tokens.muted = mix(ink, canvas, 0.28);
    tokens.danger = onDark ? [252, 150, 143] : [184, 32, 24];
  }
  return tokens;
}

export function applyAppearance(
  input: AppearanceFields & { dark: boolean },
  root: HTMLElement = document.documentElement,
): void {
  CANVAS_TOKENS.forEach((name) => root.style.removeProperty(`--c-${name}`));
  Object.entries(appearanceTokens(input.accentColor, input.canvasColor, input.dark)).forEach(([name, rgb]) =>
    root.style.setProperty(`--c-${name}`, rgb.join(' ')),
  );
  root.dataset.radius = input.radius;
}

export function matchingAppearancePreset(fields: Pick<AppearanceFields, 'accentColor' | 'canvasColor'>): string {
  const accent = normalizeHex(fields.accentColor).toLowerCase();
  const canvas = (fields.canvasColor || '').toLowerCase();
  return (
    APPEARANCE_PRESETS.find((p) => p.accent.toLowerCase() === accent && p.canvas.toLowerCase() === canvas)?.id ??
    'custom'
  );
}
