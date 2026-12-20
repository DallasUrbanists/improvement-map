import { principalColors, principalHues } from './principalColors.js';
import { colorAtHueSaturationLuminance, colorAtLuminance, luminance } from './colorMath.js';
import { surfaceColors } from './surfaceColors.js';
import { textColors } from './textColors.js';
import { designTokens } from './tokens.js';

const clampLuminance = value => Math.max(0, Math.min(1, value));
const adjustedLuminance = (baseLuminance, percent) => clampLuminance(baseLuminance * (1 + percent));
const gradient = (reference, baseLuminance, offset = 0, reverse = false, hue = null, saturation = null) => {
  const stops = designTokens.colors.button.gradientStopMultipliers.map(multiplier => {
    const step = multiplier * designTokens.colors.button.stateOffset;
    return offset === 0 && step === 0
      ? reference
      : hue === null
        ? colorAtLuminance(reference, adjustedLuminance(baseLuminance, offset + step), saturation)
        : colorAtHueSaturationLuminance(hue, adjustedLuminance(baseLuminance, offset + step), saturation ?? 1);
  });
  if (reverse) stops.reverse();
  return `linear-gradient(to bottom, ${stops[0]} 0% 10%, ${stops[1]} 90%, ${stops[2]} 100%)`;
};
const adjustBrightness = (hex, percent) => colorAtLuminance(hex, adjustedLuminance(luminance(hex), percent));

function variant(theme, name, surfaceLevel = 1) {
  const isNeutral = name === 'neutral';
  const reference = isNeutral ? surfaceColors[theme].neutral[`level${surfaceLevel}`] : principalColors[theme][name];
  const hue = isNeutral ? null : principalHues[name];
  const baseLuminance = luminance(reference);
  const foreground = designTokens.colors.button.foreground[theme];
  const border = isNeutral ? textColors.muted[theme].neutral[`level${surfaceLevel}`] : reference;
  const focus = isNeutral ? principalColors[theme].primary : foreground;
  const stateOffset = designTokens.colors.button.stateOffset;
  const gradientTop = hue === null ? colorAtLuminance(reference, adjustedLuminance(baseLuminance, stateOffset)) : colorAtHueSaturationLuminance(hue, adjustedLuminance(baseLuminance, stateOffset), 1);
  const gradientMiddle = reference;
  const gradientBottom = hue === null ? colorAtLuminance(reference, adjustedLuminance(baseLuminance, -stateOffset)) : colorAtHueSaturationLuminance(hue, adjustedLuminance(baseLuminance, -stateOffset), 1);
  return {
    background: reference,
    gradientTop,
    gradientMiddle,
    gradientBottom,
    backgroundGradient: gradient(reference, baseLuminance, 0, false, hue),
    foreground,
    border,
    hover: adjustBrightness(reference, stateOffset),
    hoverGradient: gradient(reference, baseLuminance, stateOffset, false, hue),
    press: adjustBrightness(reference, -stateOffset),
    pressGradient: gradient(reference, baseLuminance, -stateOffset, true, hue),
    focus,
  };
}

function disabledVariant(theme, name, surfaceLevel = 1) {
  const isNeutral = name === 'neutral';
  const reference = isNeutral ? surfaceColors[theme].neutral[`level${surfaceLevel}`] : principalColors[theme][name];
  const hue = isNeutral ? principalHues.primary : principalHues[name];
  const background = colorAtHueSaturationLuminance(hue, luminance(reference), designTokens.colors.button.disabledSaturation);
  const foreground = designTokens.colors.button.disabledForeground[theme];
  return {
    background,
    foreground,
    border: 'transparent',
    focus: principalColors[theme].primary,
  };
}

// Solid colors remain available to non-button components that share theme variants.
export const buttonColors = Object.fromEntries(['light', 'dark'].map(theme => [theme, {
  neutral: variant(theme, 'neutral'),
  neutralByLevel: Object.fromEntries(Array.from({ length: 6 }, (_, level) => [level, variant(theme, 'neutral', level)])),
  primary: variant(theme, 'primary'),
  secondary: variant(theme, 'secondary'),
  disabled: {
    neutral: disabledVariant(theme, 'neutral'),
    neutralByLevel: Object.fromEntries(Array.from({ length: 6 }, (_, level) => [level, disabledVariant(theme, 'neutral', level)])),
    primary: disabledVariant(theme, 'primary'),
    secondary: disabledVariant(theme, 'secondary'),
  },
}]));
