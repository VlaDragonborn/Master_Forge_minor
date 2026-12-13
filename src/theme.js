import { createTheme } from '@mantine/core';

const brass = [
  '#FBF4DF',
  '#F5E7BF',
  '#ECD49A',
  '#E2C076',
  '#D6AD58',
  '#C9A24B',
  '#B58B3C',
  '#96702E',
  '#755522',
  '#523A17',
];

const ink = [
  '#F0EBE2',
  '#D8D0C2',
  '#B3A692',
  '#958874',
  '#7A6C58',
  '#5E5345',
  '#3A3024',
  '#262019',
  '#1D1913',
  '#14110D',
];

const parchment = [
  '#FDF8EC',
  '#F8EFD9',
  '#F2E6CE',
  '#E9D8B9',
  '#DFC9A3',
  '#D3B98B',
  '#C2A573',
  '#A88A5A',
  '#8A6F45',
  '#6B5534',
];

const oxblood = [
  '#F8E9E5',
  '#EFCDC6',
  '#E1ABA1',
  '#D08679',
  '#BC6154',
  '#A33A32',
  '#8E2F2B',
  '#762620',
  '#5C1D18',
  '#40130F',
];

const forest = [
  '#EDF3EA',
  '#D7E4D2',
  '#B9CEB2',
  '#98B490',
  '#7A9873',
  '#5F7D59',
  '#486543',
  '#374F33',
  '#283B26',
  '#1A2818',
];

const ember = [
  '#FBEFE3',
  '#F5D9C2',
  '#EAB894',
  '#DE9868',
  '#D1844E',
  '#C97A3E',
  '#B36430',
  '#975028',
  '#793E20',
  '#5A2D18',
];

export const theme = createTheme({
  primaryShade: { light: 7, dark: 5 },
  autoContrast: true,
  luminanceThreshold: 0.35,
  defaultRadius: 'md',
  focusRing: 'auto',
  cursorType: 'pointer',
  respectReducedMotion: true,
  fontSmoothing: true,
  fontFamily: '"Golos Text", Inter, system-ui, sans-serif',
  fontFamilyMonospace: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  headings: {
    fontFamily: '"Cormorant Garamond", Georgia, serif',
    fontWeight: '600',
  },
  fontSizes: {
    xs: '0.75rem',
    sm: '0.875rem',
    md: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
  },
  lineHeights: {
    xs: '1.3',
    sm: '1.4',
    md: '1.6',
    lg: '1.65',
    xl: '1.5',
  },
  fontWeights: {
    regular: '400',
    medium: '600',
    bold: '700',
  },
  spacing: {
    '2xs': '4px',
    xs: '8px',
    sm: '12px',
    md: '16px',
    lg: '24px',
    xl: '32px',
  },
  radius: {
    xs: '2px',
    sm: '4px',
    md: '6px',
    lg: '10px',
    xl: '14px',
  },
  shadows: {
    xs: '0 1px 2px rgba(0, 0, 0, 0.35)',
    sm: '0 4px 12px rgba(0, 0, 0, 0.28)',
    md: '0 12px 28px rgba(0, 0, 0, 0.35)',
    lg: '0 24px 60px rgba(0, 0, 0, 0.48)',
  },
  breakpoints: {
    xs: '36em',
    sm: '48em',
    md: '56.25em',
    lg: '75em',
    xl: '88em',
  },
  colors: {
    brass,
    ink,
    dark: ink,
    parchment,
    oxblood,
    forest,
    ember,
  },
  primaryColor: 'brass',
  components: {
    Button: {
      defaultProps: { radius: 'md', fw: 600 },
    },
    Badge: {
      defaultProps: { radius: 'xl', tt: 'uppercase', fw: 600, variant: 'outline' },
    },
    Paper: {
      defaultProps: { radius: 'lg', withBorder: true },
    },
    Card: {
      defaultProps: { radius: 'lg', withBorder: true },
    },
    TextInput: {
      defaultProps: { radius: 'md', size: 'md' },
      styles: { input: { height: 38, minHeight: 38 } },
    },
    Select: {
      defaultProps: { radius: 'md', size: 'md' },
      styles: { input: { height: 38, minHeight: 38 } },
    },
    NumberInput: {
      defaultProps: { radius: 'md', size: 'md' },
      styles: { input: { height: 38, minHeight: 38 } },
    },
    PasswordInput: {
      defaultProps: { radius: 'md', size: 'md' },
      styles: { input: { height: 38, minHeight: 38 } },
    },
    Textarea: {
      defaultProps: { radius: 'md', size: 'md' },
    },
    SegmentedControl: {
      defaultProps: { radius: 'xl', size: 'sm', withItemsBorders: false },
    },
    Chip: {
      defaultProps: { radius: 'xl', variant: 'outline', size: 'md' },
    },
    Table: {
      defaultProps: { horizontalSpacing: 'md', verticalSpacing: 'sm', withRowBorders: true },
    },
    Tabs: {
      defaultProps: { variant: 'pills', radius: 'xl' },
    },
    Modal: {
      defaultProps: {
        centered: true,
        radius: 'lg',
        size: 'lg',
        overlayProps: { backgroundOpacity: 0.78, blur: 4 },
        transitionProps: { transition: 'fade', duration: 180 },
      },
    },
    Alert: {
      defaultProps: { radius: 'md' },
    },
    Skeleton: {
      defaultProps: { radius: 'sm' },
    },
    Tooltip: {
      defaultProps: { withArrow: true, openDelay: 300, radius: 'sm' },
    },
  },
  other: {
    typeAccent: {
      npc: 'brass',
      event: 'oxblood',
      loot: 'forest',
      encounter: 'ember',
    },
    difficultyColors: {
      any: 'gray',
      easy: 'forest',
      medium: 'brass',
      high: 'ember',
      deadly: 'oxblood',
    },
  },
});

const cssVars = {
  '--dm-canvas': '#14110D',
  '--dm-surface': '#1D1913',
  '--dm-surface-raised': '#262019',
  '--dm-surface-sunken': '#100D09',
  '--dm-border': '#3A3024',
  '--dm-border-strong': '#7A6C58',
  '--dm-text': '#EDE4D3',
  '--dm-text-muted': '#B3A692',
  '--dm-text-dim': '#958874',
  '--dm-primary': '#C9A24B',
  '--dm-primary-hover': '#D6AD58',
  '--dm-primary-active': '#B58B3C',
  '--dm-on-primary': '#1A140C',
  '--dm-secondary': '#8E2F2B',
  '--dm-danger': '#A33A32',
  '--dm-danger-text': '#D08679',
  '--dm-success': '#5F7D59',
  '--dm-success-text': '#98B490',
  '--dm-warning': '#C97A3E',
  '--dm-warning-text': '#DE9868',
  '--dm-parchment': '#F2E6CE',
  '--dm-parchment-raised': '#F8EFD9',
  '--dm-parchment-sunken': '#E9D8B9',
  '--dm-parchment-ink': '#241C14',
  '--dm-parchment-muted': '#5E5140',
  '--dm-parchment-line': '#C2A573',
  '--dm-parchment-line-strong': '#8A6F45',
  '--dm-parchment-accent': '#762620',
  '--dm-parchment-success': '#374F33',
  '--dm-focus': '#E2C076',
  '--dm-focus-paper': '#762620',
  '--dm-focus-halo': 'rgba(226, 192, 118, 0.22)',
  '--dm-overlay': 'rgba(8, 6, 4, 0.78)',
  '--dm-type-npc': '#C9A24B',
  '--dm-type-event': '#A33A32',
  '--dm-type-loot': '#5F7D59',
  '--dm-type-encounter': '#C97A3E',
};

export function cssVariablesResolver() {
  return {
    variables: cssVars,
    dark: {
      ...cssVars,
      '--mantine-color-body': '#14110D',
      '--mantine-color-text': '#EDE4D3',
      '--mantine-color-dimmed': '#B3A692',
      '--mantine-color-default': '#262019',
      '--mantine-color-default-hover': '#30281F',
      '--mantine-color-default-border': '#7A6C58',
      '--mantine-color-anchor': '#C9A24B',
      '--mantine-color-error': '#D08679',
      '--mantine-color-placeholder': '#958874',
    },
    light: {
      ...cssVars,
      '--mantine-color-body': '#F2E6CE',
      '--mantine-color-text': '#241C14',
      '--mantine-color-dimmed': '#5E5140',
      '--mantine-color-default': '#F8EFD9',
      '--mantine-color-default-hover': '#E9D8B9',
      '--mantine-color-default-border': '#8A6F45',
      '--mantine-color-anchor': '#762620',
    },
  };
}
