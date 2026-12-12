import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/css/themes.css', import.meta.url), 'utf8');
const [light, dark] = css.split('@media (prefers-color-scheme: dark)');
const tokens = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

for (const [name, theme] of [['claro', tokens(light)], ['escuro', { ...tokens(light), ...tokens(dark) }]]) {
  test(`contraste AA no tema ${name}`, () => {
    const check = (front, back, minimum) => {
      const ratio = contrast(theme[front], theme[back]);
      assert.ok(ratio >= minimum, `${front} sobre ${back}: ${ratio.toFixed(2)} < ${minimum}`);
    };
    // Texto: 4,5:1 (WCAG 1.4.3). Contorno de controles e foco: 3:1 (WCAG 1.4.11).
    for (const back of ['bg', 'surface']) {
      for (const front of ['ink', 'muted', 'accent', 'warm', 'danger']) check(front, back, 4.5);
      check('control', back, 3);
    }
    check('accent-ink', 'accent', 4.5);
  });
}
