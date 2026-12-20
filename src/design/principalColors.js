import { designTokens } from './tokens.js';

// App-wide principal hues. Variants keep the same hue and full saturation.
export const principalColors = Object.fromEntries(['light', 'dark'].map(theme => [theme, {
  primary: designTokens.colors.principal.primary[theme],
  secondary: designTokens.colors.principal.secondary[theme],
}]));

export const principalHues = {
  primary: designTokens.colors.principal.primary.hue,
  secondary: designTokens.colors.principal.secondary.hue,
};
