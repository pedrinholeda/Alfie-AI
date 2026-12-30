import { palette, type Colors } from '..';

/** Contraste da WCAG 2: 4,5 para texto e 3 para borda de campo e ícone que informa estado. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, blue] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

type Pair = [keyof Colors, keyof Colors];

// Só os pares que as telas usam.
const text: Pair[] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'primarySoft'],
  ['text', 'dangerSoft'],
  ['textMuted', 'background'],
  ['textMuted', 'surface'],
  ['textMuted', 'surfaceAlt'],
  ['textMuted', 'primarySoft'],
  ['textSubtle', 'background'],
  ['textSubtle', 'surface'],
  ['primary', 'background'],
  ['primary', 'surface'],
  ['primary', 'primarySoft'],
  ['primaryText', 'primary'],
  ['success', 'background'],
  ['success', 'surface'],
  ['success', 'successSoft'],
  ['warning', 'surface'],
  ['warning', 'warningSoft'],
  ['danger', 'background'],
  ['danger', 'surface'],
  ['danger', 'dangerSoft'],
];

const control: Pair[] = [
  ['controlBorder', 'background'],
  ['controlBorder', 'surface'],
  ['controlBorder', 'surfaceAlt'],
];

describe.each(['light', 'dark'] as const)('contraste no tema %s', (scheme) => {
  const colors = palette[scheme];

  it.each(text)('texto %s sobre %s', (fg, bg) => {
    expect(contrast(colors[fg], colors[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(control)('borda %s sobre %s', (fg, bg) => {
    expect(contrast(colors[fg], colors[bg])).toBeGreaterThanOrEqual(3);
  });
});
