import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { designTokens } from '../src/design/tokens.js';
import { buttonColors } from '../src/design/buttonColors.js';
import { principalColors } from '../src/design/principalColors.js';
import { surfaceColors } from '../src/design/surfaceColors.js';
import { textColors } from '../src/design/textColors.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(root, 'src/design/tokens.css');

const kebab = value => value.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
const declaration = (name, value) => `  --${name}: ${value};`;
function themeDeclarations(theme) {
  const lines = [];
  const add = (name, value) => lines.push(declaration(name, value));
  const tokenColors = designTokens.colors;
  const surfaces = surfaceColors[theme];
  const buttons = buttonColors[theme];
  const principal = principalColors[theme];
  const text = textColors;

  add('color-principal-primary', principal.primary);
  add('color-principal-secondary', principal.secondary);
  add('color-text-default', text.default[theme]);
  add('color-text-bold', text.bold[theme]);
  add('color-text-inactive-tab', tokenColors.text.inactiveTab);
  add('color-text-heading', text.heading[theme]);
  add('color-text-link', text.link[theme]);
  for (const tone of ['neutral', 'active']) {
    for (let level = 0; level <= 5; level += 1) {
      add(`color-surface-${tone}-${level}`, surfaces[tone][`level${level}`]);
      add(`color-text-muted-${tone}-${level}`, text.muted[theme][tone][`level${level}`]);
    }
  }

  for (const variant of ['neutral', 'primary', 'secondary']) {
    const entries = variant === 'neutral'
      ? Array.from({ length: 6 }, (_, level) => [String(level), buttons.neutralByLevel[level]])
      : [['default', buttons[variant]]];
    for (const [level, palette] of entries) {
      const prefix = `color-button-${variant}-${level}`;
      for (const key of ['background', 'gradientTop', 'gradientMiddle', 'gradientBottom', 'backgroundGradient', 'foreground', 'border', 'hover', 'hoverGradient', 'press', 'pressGradient', 'focus']) {
        if (palette[key] !== undefined) add(`${prefix}-${kebab(key)}`, palette[key]);
      }
      const disabled = buttons.disabled[variant];
      for (const key of ['background', 'foreground', 'border', 'focus']) add(`${prefix}-disabled-${kebab(key)}`, disabled[key]);
    }
  }

  add('map-ground-color', tokenColors.map.ground[theme]);
  const mapControl = tokenColors.map.control[theme];
  for (const [key, value] of Object.entries(mapControl)) add(`map-control-${kebab(key)}`, value);
  const input = tokenColors.input[theme];
  for (const [key, value] of Object.entries(input)) add(`text-input-${kebab(key)}`, value);
  const scrollbar = tokenColors.scrollbar[theme];
  for (const [key, value] of Object.entries(scrollbar)) add(`scrollbar-${kebab(key)}`, value);

  const presentation = tokenColors.presentation[theme];
  add('presentation-background', tokenColors.map.ground[theme]);
  add('presentation-control-bg', mapControl.background);
  add('presentation-control-text', mapControl.text);
  add('presentation-control-border', mapControl.border);
  add('presentation-control-hover', mapControl.hover);
  add('presentation-control-active', mapControl.active);
  add('presentation-control-active-text', mapControl.activeText);
  add('presentation-surface', presentation.surface);
  add('presentation-surface-raised', presentation.raised);
  add('presentation-surface-tertiary', presentation.tertiary);
  add('presentation-text', presentation.text);
  add('presentation-muted', presentation.muted);
  add('presentation-border', mapControl.border);
  add('presentation-accent', tokenColors.brand.yellow);
  add('presentation-link', presentation.link);

  for (const [key, value] of Object.entries(tokenColors.materialControls[theme])) add(`color-material-${kebab(key)}`, value);

  // Existing semantic variables stay available while consumers migrate.
  add('map-ground-color-light', tokenColors.map.ground.light);
  add('map-ground-color-dark', tokenColors.map.ground.dark);
  add('text-input-bg', input.background);
  add('text-input-color', input.text);
  add('text-input-shadow', input.shadow);
  add('map-control-bg', mapControl.background);
  add('map-control-text', mapControl.text);
  add('map-control-border', mapControl.border);
  add('map-control-hover', mapControl.hover);
  add('map-control-active', mapControl.active);
  add('map-control-active-text', mapControl.activeText);
  add('scrollbar-thumb', scrollbar.thumb);
  add('scrollbar-track', scrollbar.track);
  return lines;
}

function sharedDeclarations() {
  const lines = [];
  const add = (name, value) => lines.push(declaration(name, value));
  const tokens = designTokens;
  add('color-st-darkblue', tokens.colors.brand.darkBlue);
  add('color-st-lightblue', tokens.colors.brand.lightBlue);
  add('color-st-yellow', tokens.colors.brand.yellow);
  add('color-st-sidewalk', tokens.colors.brand.sidewalk);
  add('color-brand', tokens.colors.brand.darkBlue);
  add('color-brand-light', tokens.colors.brand.lightBlue);
  add('color-brand-dark', tokens.colors.brand.darkBlue);
  add('color-primary', tokens.colors.brand.yellow);
  add('color-primary-brand', tokens.colors.brand.yellow);
  add('color-bg-light', tokens.colors.brand.sidewalk);
  add('color-bg-dark', tokens.colors.brand.darkBlue);
  add('color-material-seed', tokens.colors.materialControls.seed);
  add('font-body', tokens.typography.body);
  add('font-controls', tokens.typography.controls);
  add('font-inputs', tokens.typography.inputs);
  add('font-map-coordinates', tokens.typography.mapCoordinates);
  for (const [key, value] of Object.entries(tokens.typography.sizes)) add(`font-size-${kebab(key)}`, value);
  for (const [key, value] of Object.entries(tokens.typography.weights)) add(`font-weight-${kebab(key)}`, value);
  for (const [key, value] of Object.entries(tokens.typography.lineHeights)) add(`line-height-${kebab(key)}`, value);
  for (const [key, value] of Object.entries(tokens.spacing)) add(`space-${kebab(key)}`, value);
  for (const [key, value] of Object.entries(tokens.dimensions)) add(`size-${kebab(key)}`, value);
  for (const [key, value] of Object.entries(tokens.borders)) add(`border-width-${kebab(key)}`, value);
  for (const [key, value] of Object.entries(tokens.radii)) add(`radius-${kebab(key)}`, value);
  for (const [key, value] of Object.entries(tokens.shadows)) add(`shadow-${kebab(key)}`, value);
  add('focus-width', tokens.focus.width);
  add('focus-offset-control', tokens.focus.offsetControl);
  add('focus-offset-compact', tokens.focus.offsetCompact);
  add('focus-color-dark', tokens.focus.colorDark);
  add('focus-color-light', principalColors.light.primary);
  for (const [key, value] of Object.entries(tokens.opacity)) add(`opacity-${kebab(key)}`, value);
  add('opacity-tab-inactive-overlay', tokens.tabs.inactiveOverlayOpacity);
  for (const [key, value] of Object.entries(tokens.motion)) add(`motion-${kebab(key)}`, value);
  for (const [key, value] of Object.entries(tokens.layers)) add(`layer-${kebab(key)}`, value);
  add('app-safe-area-top', '0px');
  add('app-safe-area-left', '0px');
  add('app-safe-area-right', '0px');
  add('app-safe-area-bottom', '0px');
  return lines;
}

export function generateDesignTokensCss() {
  const shared = sharedDeclarations();
  const light = themeDeclarations('light');
  const dark = themeDeclarations('dark');
  return [
    '/* Generated by scripts/design-tokens.js from src/design/tokens.js. Do not edit by hand. */',
    ':root {',
    ...shared,
    ...light,
    '}',
    '.light, [data-theme="light"], .theme-light {',
    ...light,
    '}',
    '.dark, [data-theme="dark"], .theme-dark {',
    ...dark,
    '}',
    '@media (display-mode: standalone) {',
    '  :root { --app-safe-area-top: env(safe-area-inset-top, 0px); --app-safe-area-left: env(safe-area-inset-left, 0px); --app-safe-area-right: env(safe-area-inset-right, 0px); --app-safe-area-bottom: env(safe-area-inset-bottom, 0px); }',
    '}',
    '',
  ].join('\n');
}

function run() {
  const mode = process.argv[2] || 'generate';
  const generated = generateDesignTokensCss();
  const existing = fs.existsSync(outputPath) ? fs.readFileSync(outputPath, 'utf8') : '';
  if (mode === 'check') {
    if (existing !== generated) {
      console.error('Design token CSS is stale. Run npm run tokens:generate.');
      process.exitCode = 1;
      return;
    }
    console.log('Design token CSS is up to date.');
    return;
  }
  if (mode !== 'generate') throw new Error(`Unknown mode: ${mode}`);
  if (existing !== generated) fs.writeFileSync(outputPath, generated);
  console.log(`Generated ${path.relative(root, outputPath)}${existing === generated ? ' (unchanged)' : ''}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
