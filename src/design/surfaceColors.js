import { principalHues } from './principalColors.js';
import { colorAtHueSaturationLuminance, luminance } from './colorMath.js';
import { designTokens } from './tokens.js';

const lightNeutral = designTokens.colors.surfaces.neutral.light;
const darkNeutral = designTokens.colors.surfaces.neutral.dark;

function activeSurfaceColors(theme, neutralLevels) {
  return Object.fromEntries(neutralLevels.map((neutral, level) => [
    `level${level}`,
    colorAtHueSaturationLuminance(principalHues.primary, luminance(neutral), designTokens.colors.surfaces.active.saturation),
  ]));
}

const asLevels = colors => Object.fromEntries(colors.map((color, level) => [`level${level}`, color]));

/** Non-button surfaces. Level 0 is deepest; level 5 is closest to the viewer. */
export const surfaceColors = {
  light: {
    neutral: asLevels(lightNeutral),
    active: activeSurfaceColors('light', lightNeutral),
  },
  dark: {
    neutral: asLevels(darkNeutral),
    active: activeSurfaceColors('dark', darkNeutral),
  },
};
