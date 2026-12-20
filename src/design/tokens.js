// Canonical raw design inputs. Derived palette calculations stay in the
// principal/surface/text/button modules and are projected into tokens.css.
export const designTokens = {
  colors: {
    principal: {
      primary: { hue: 40, light: '#ffb92e', dark: '#b07500' },
      secondary: { hue: 218, light: '#a7c8ff', dark: '#4b80e6' },
    },
    surfaces: {
      neutral: {
        light: ['#d1d1d1', '#d7d7d7', '#dddddd', '#e2e2e2', '#e8e8e8', '#eeeeee'],
        dark: ['#333333', '#404040', '#4e4e4e', '#5b5b5b', '#696969', '#767676'],
      },
      active: { hue: 'primary', saturation: 1 },
    },
    text: {
      default: { light: '#fefefe', dark: '#010101' },
      bold: { light: '#ffffff', dark: '#000000' },
      inactiveTab: '#ffffff',
      minimumMutedContrast: 4.5,
    },
    materialControls: {
      seed: '#007aff',
      light: {
        primary: '#495f8b', onPrimary: '#f9f8ff', primaryContainer: '#b3c9fc', onPrimaryContainer: '#2b416c',
        surface1: '#f3f3fa', surface3: '#e7e7f1', surface5: '#d8dbe8', onSurface: '#2f323a',
        onSurfaceVariant: '#5c5f68', outline: '#787a84', outlineVariant: '#afb1bc',
      },
      dark: {
        primary: '#b6c6ee', onPrimary: '#304060', primaryContainer: '#425274', onPrimaryContainer: '#d9e3ff',
        surface1: '#111318', surface3: '#1d2026', surface5: '#2a2e37', onSurface: '#e3e5f0',
        onSurfaceVariant: '#a8abb5', outline: '#73757e', outlineVariant: '#454850',
      },
    },
    button: {
      gradientStopMultipliers: [1, 0, -1],
      stateOffset: 0.05,
      foreground: { light: '#000000', dark: '#ffffff' },
      circleBackground: '#ffff00',
      circleForeground: '#000000',
      disabledSaturation: 0.05,
      disabledForeground: { light: '#000000', dark: '#f2f2f2' },
    },
    map: {
      ground: { light: '#ffffff', dark: '#4d6059' },
      control: {
        light: { background: '#ffffff', text: '#35473f', border: '#b7c4bd', hover: '#edf1ee', active: '#d8c394', activeText: '#24282b' },
      dark: { background: '#2b3638', text: '#d8c394', border: '#61766b', hover: '#40534c', active: '#fff0ce', activeText: '#24282b' },
      },
    },
    input: {
      light: { background: '#dfe6e0', text: '#273b31', shadow: 'inset 0 2px 7px #14251d26' },
      dark: { background: '#1e282a', text: '#fff0ce', shadow: 'inset 0 2px 8px #00000059' },
    },
    scrollbar: {
      light: { thumb: '#ffffff', track: '#b7c4bd' },
      dark: { thumb: '#2b3638', track: '#61766b' },
    },
    brand: {
      darkBlue: '#0c2340',
      lightBlue: '#488be3',
      yellow: '#ffa800',
      sidewalk: '#f5f3ee',
    },
    presentation: {
      light: { surface: '#ffffff', raised: '#ffffff', tertiary: '#f1f4f2', text: '#35473f', muted: '#586a60', link: '#0c4f83' },
      dark: { surface: '#2b3638', raised: '#2b3638', tertiary: '#354244', text: '#f2f2f2', muted: '#c1c9c3', link: '#90bdfa' },
    },
  },
  typography: {
    body: 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
    controls: 'Roboto, sans-serif',
    inputs: "'Courier New', Courier, monospace",
    mapCoordinates: "'Courier New', Courier, monospace",
    sizes: { xs: '10px', sm: '12px', body: '16px', icon: '20px', heading: '18px' },
    weights: { normal: 400, medium: 500, semibold: 600, bold: 700 },
    lineHeights: { compact: 1, body: 1.5 },
  },
  spacing: { none: '0', hairline: '1px', xxs: '2px', xs: '4px', sm: '6px', md: '8px', lg: '12px', xl: '16px', xxl: '24px', xxxl: '32px' },
  dimensions: { compactControl: '40px', touchTarget: '44px', action: '48px', header: '49px', circleAction: '72px', menuIconColumn: '24px' },
  borders: { thin: '1px', medium: '2px', input: '1px' },
  radii: { none: '0', small: '4px', control: '8px', mapControl: '12px', panel: '16px', circle: '50%', pill: '999px' },
  shadows: { control: '0 3px 12px #00000040', insetPress: 'inset 0 2px 4px #00000030', modal: '0 16px 64px #00000066' },
  focus: { width: '2px', offsetControl: '-4px', offsetCompact: '-3px', colorLight: 'primary', colorDark: '#ffffff' },
  opacity: { disabled: 0.4, placeholder: 0.65, backdrop: 0.36, loadingMuted: 0.6 },
  tabs: { inactiveOverlayOpacity: 0.5 },
  motion: {
    action: '180ms',
    panel: '320ms',
    newIdeaMorph: '520ms',
    reduced: '0.01ms',
    standardEase: 'ease',
    panelEase: 'cubic-bezier(.22, 1, .36, 1)',
  },
  layers: { base: 0, floating: 10, tray: 20, backdrop: 30, popover: 40, dialog: 50, toast: 60 },
};

export default designTokens;
