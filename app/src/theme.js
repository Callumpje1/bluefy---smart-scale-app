import { createTheme } from '@mui/material/styles';

const display = '"Bricolage Grotesque","Figtree",ui-sans-serif,sans-serif';
// One theme. Light unless dark is switched on under You.
export const theme = createTheme({
  cssVariables: {colorSchemeSelector: 'class'},
  colorSchemes: {
    light: { palette: { primary: {main: '#4A57F5'}, secondary: {main: '#E5481C'}, success: {main: '#0A7F5A'}, warning: {main: '#AD5E08'}, info: {main: '#1487B8'},
      background: {default: '#F5F6FA', paper: '#FFFFFF'}, text: {primary: '#101828', secondary: '#4E596B'}, divider: '#E6E9F0' } },
    dark: { palette: { primary: {main: '#8E98FF'}, secondary: {main: '#FF8A5C'}, success: {main: '#4FD3A5'}, warning: {main: '#F2B05E'}, info: {main: '#55C3EE'},
      background: {default: '#0C0F15', paper: '#141922'}, text: {primary: '#EEF1F6', secondary: '#98A2B3'}, divider: '#232A36' } }
  },
  shape: { borderRadius: 4 },   // sx borderRadius: 3 means 12px
  typography: {
    fontFamily: '"Figtree",ui-sans-serif,-apple-system,"Segoe UI",sans-serif',
    h1: {fontFamily: display, fontWeight: 600, fontSize: 'clamp(64px,22vw,96px)', lineHeight: 0.95, letterSpacing: '-0.045em'},
    h2: {fontFamily: display, fontWeight: 600, fontSize: 40, lineHeight: 1, letterSpacing: '-0.03em'},
    h3: {fontFamily: display, fontWeight: 600, fontSize: 26, lineHeight: 1.1, letterSpacing: '-0.02em'},
    h6: {fontFamily: display, fontWeight: 600, fontSize: 18, letterSpacing: '-0.01em'},
    overline: {fontWeight: 600, letterSpacing: '0.04em', fontSize: 12, lineHeight: 1.6},
    button: {textTransform: 'none', fontWeight: 600, fontSize: 15}
  },
  components: {
    MuiButton: { defaultProps: {disableElevation: true}, styleOverrides: { root: {minHeight: 44, borderRadius: 14}, sizeLarge: {minHeight: 52, fontSize: 16}, sizeSmall: {minHeight: 40} } },
    MuiCard: { defaultProps: {elevation: 0}, styleOverrides: { root: ({theme}) => ({borderRadius: 24, border: '1px solid ' + theme.vars.palette.divider, backgroundImage: 'none'}) } },
    MuiCardContent: { styleOverrides: { root: {padding: 20, '&:last-child': {paddingBottom: 20}} } },
    MuiToggleButton: { styleOverrides: { root: {textTransform: 'none', fontWeight: 600, minHeight: 44, lineHeight: 1.2} } },
    MuiTextField: { defaultProps: {size: 'small', fullWidth: true} },
    MuiOutlinedInput: { styleOverrides: { root: {borderRadius: 12}, input: {minHeight: 28} } },
    MuiToggleButtonGroup: { styleOverrides: { root: {borderRadius: 12}, grouped: {borderRadius: 12} } },
    MuiAlert: { styleOverrides: { root: {borderRadius: 14} } },
    MuiAccordion: { defaultProps: {elevation: 0, disableGutters: true}, styleOverrides: { root: ({theme}) => ({borderRadius: 24, border: '1px solid ' + theme.vars.palette.divider, '&::before': {display: 'none'}}) } },
    MuiPaper: { styleOverrides: { rounded: {borderRadius: 16} } },
    MuiChip: { styleOverrides: { root: {fontWeight: 600}, clickable: {height: 40, borderRadius: 20, paddingLeft: 4, paddingRight: 4} } },
    MuiLinearProgress: { styleOverrides: { root: {height: 10, borderRadius: 999} } },
    MuiBottomNavigationAction: { styleOverrides: { root: {minWidth: 0}, label: {fontWeight: 600, '&.Mui-selected': {fontSize: 12}} } },
    MuiListItemButton: { styleOverrides: { root: {borderRadius: 12, minHeight: 52} } },
    MuiDrawer: { styleOverrides: { paper: {backgroundImage: 'none'} } }
  }
});
export const numSx = {fontVariantNumeric: 'tabular-nums'};
