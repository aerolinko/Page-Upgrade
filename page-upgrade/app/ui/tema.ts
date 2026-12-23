'use client';

import { createTheme } from '@mui/material/styles';

// Colores tomados del cristal del logo. El sistema usa claro u oscuro según el dispositivo.
export const tema = createTheme({
  cssVariables: true,
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#3c57a6' }, secondary: { main: '#0f7fae' },
        error: { main: '#a8231b' }, warning: { main: '#8a5300' }, success: { main: '#17683d' },
        background: { default: '#ffffff', paper: '#ffffff' },
        text: { primary: '#141b33', secondary: '#525b78' }, divider: '#d3d9ea',
      },
    },
    dark: {
      palette: {
        primary: { main: '#aebcf5' }, secondary: { main: '#7fd3f5' },
        error: { main: '#f6a19a' }, warning: { main: '#f4c266' }, success: { main: '#74d9a5' },
        background: { default: '#0d1426', paper: '#121a30' },
        text: { primary: '#e8ecfa', secondary: '#a9b2ce' }, divider: '#2c3758',
      },
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'var(--fuente-texto), Roboto, system-ui, sans-serif',
    h1: { fontFamily: 'var(--fuente-titulo), sans-serif', fontWeight: 600, fontSize: '2rem', lineHeight: 1.15 },
    h2: { fontFamily: 'var(--fuente-titulo), sans-serif', fontWeight: 600, fontSize: '1.5rem', lineHeight: 1.2 },
    h3: { fontFamily: 'var(--fuente-titulo), sans-serif', fontWeight: 600, fontSize: '1.125rem', lineHeight: 1.3 },
    h4: { fontFamily: 'var(--fuente-titulo), sans-serif', fontWeight: 600, fontSize: '2rem', lineHeight: 1.1 },
    button: { textTransform: 'none', fontWeight: 500, fontSize: '0.95rem' },
  },
  components: {
    MuiCard: { defaultProps: { variant: 'outlined' } },
    MuiCardContent: { styleOverrides: { root: { padding: 20, '&:last-child': { paddingBottom: 20 } } } },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 22, minHeight: 44, paddingInline: 20 } } },
    MuiToggleButton: { styleOverrides: { root: { textTransform: 'none', paddingInline: 14, minHeight: 40, color: 'inherit', lineHeight: 1.3, whiteSpace: 'nowrap' } } },
    MuiToggleButtonGroup: { styleOverrides: { root: { maxWidth: '100%' } } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 600, whiteSpace: 'nowrap' } } },
    MuiAlert: { styleOverrides: { root: { fontSize: '0.95rem', alignItems: 'center' } } },
  },
});
