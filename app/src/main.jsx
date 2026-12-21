import React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { theme } from './theme.js';
import App from './ui/App.jsx';
import { boot, S } from './lib/store.js';
import { onPacket, flushStored } from './lib/scale.js';
import { seedPlans, loadExercises } from './lib/train.js';

seedPlans();
createRoot(document.getElementById('root')).render(
  <ThemeProvider theme={theme} defaultMode="light" modeStorageKey="scale.mode">
    <CssBaseline />
    <App />
  </ThemeProvider>
);
boot();
window.weighIn = {S, onPacket, flushStored};   // for debugging from the browser console
setTimeout(loadExercises, 1500);   // fetch the exercise list in the background
