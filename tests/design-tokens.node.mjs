import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { generateDesignTokensCss } from '../scripts/design-tokens.js';
import { buttonColors } from '../src/design/buttonColors.js';
import { principalColors } from '../src/design/principalColors.js';
import { surfaceColors } from '../src/design/surfaceColors.js';
import { textColors } from '../src/design/textColors.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cssPath = path.join(root, 'src/design/tokens.css');
const css = fs.readFileSync(cssPath, 'utf8');

test('generated CSS is deterministic and current', () => {
  assert.equal(generateDesignTokensCss(), generateDesignTokensCss());
  assert.equal(css, generateDesignTokensCss());
});

test('generated CSS projects the JavaScript palettes without changing colors', () => {
  for (const theme of ['light', 'dark']) {
    assert.ok(css.includes(`--color-principal-primary: ${principalColors[theme].primary};`));
    assert.ok(css.includes(`--color-principal-secondary: ${principalColors[theme].secondary};`));
    assert.ok(css.includes(`--color-text-default: ${textColors.default[theme]};`));
    assert.ok(css.includes(`--color-text-bold: ${textColors.bold[theme]};`));
    for (let level = 0; level <= 5; level += 1) {
      assert.ok(css.includes(`--color-surface-neutral-${level}: ${surfaceColors[theme].neutral[`level${level}`]};`));
      assert.ok(css.includes(`--color-surface-active-${level}: ${surfaceColors[theme].active[`level${level}`]};`));
      assert.ok(css.includes(`--color-button-neutral-${level}-background: ${buttonColors[theme].neutralByLevel[level].background};`));
    }
    for (const variant of ['primary', 'secondary']) {
      assert.ok(css.includes(`--color-button-${variant}-default-background: ${buttonColors[theme][variant].background};`));
    }
  }
});

test('light and dark values work at roots and explicit component scopes', () => {
  assert.match(css, /:root\s*\{/);
  assert.match(css, /\.light, \[data-theme="light"\], \.theme-light\s*\{/);
  assert.match(css, /\.dark, \[data-theme="dark"\], \.theme-dark\s*\{/);
  assert.match(css, /--map-control-bg: #ffffff;/);
  assert.match(css, /--map-control-bg: #2b3638;/);
  assert.match(css, /--map-ground-color: #ffffff;/);
  assert.match(css, /--map-ground-color: #4d6059;/);
});

test('shared typography, spacing, dimensions, focus and motion roles are generated', () => {
  for (const property of [
    '--font-body:', '--font-controls:', '--font-inputs:', '--space-xs:', '--size-touch-target:',
    '--border-width-thin:', '--radius-control:', '--shadow-control:', '--focus-width:', '--focus-color-light:', '--motion-action:', '--layer-dialog:',
    '--app-safe-area-left:', '--app-safe-area-right:',
  ]) assert.ok(css.includes(property), `Missing ${property}`);
});
