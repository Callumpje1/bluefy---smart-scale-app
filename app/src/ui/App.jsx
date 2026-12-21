// The shell: top bar with who is using the app, the current screen, and the bottom menu.
import React, { useEffect, useState } from 'react';
import { AppBar, Toolbar, Typography, Box, Stack, Paper, BottomNavigation, BottomNavigationAction, ToggleButton, ToggleButtonGroup, Snackbar, Button, Tooltip, LinearProgress } from '@mui/material';
import TodayIcon from '@mui/icons-material/TodayRounded';
import ScaleIcon from '@mui/icons-material/MonitorWeightRounded';
import GymIcon from '@mui/icons-material/FitnessCenterRounded';
import PersonIcon from '@mui/icons-material/PersonRounded';
import BluetoothIcon from '@mui/icons-material/BluetoothRounded';
import { S, useStore, setUi, setActive, setView, bump } from '../lib/store.js';
import { clock } from '../lib/util.js';
import { beep } from '../lib/train.js';
import Today from './Today.jsx';
import Weight from './Weight.jsx';
import Train from './Train.jsx';
import Workout from './Workout.jsx';
import You from './You.jsx';
import SmokeFree from './SmokeFree.jsx';
import Sheets from './Sheets.jsx';
import { numSx } from '../theme.js';

const TABS = [['today', 'Today', TodayIcon], ['weight', 'Weight', ScaleIcon], ['train', 'Train', GymIcon], ['you', 'You', PersonIcon]];

// Rest countdown, shown above the menu on every screen while a workout runs.
function RestBar(){
  const [, force] = useState(0);
  const ses = S.session;
  useEffect(() => { const i = setInterval(() => force(x => x + 1), 250); return () => clearInterval(i); }, []);
  const left = ses ? (ses.rest - Date.now()) / 1000 : 0;
  const was = React.useRef(false);
  useEffect(() => { if (left > 0) was.current = true; else if (was.current){ was.current = false; beep(); try{ navigator.vibrate && navigator.vibrate(200); }catch(e){} } });
  if (!ses || left <= 0 || !S.ui.restTimer) return null;
  const add = s => { ses.rest += s * 1000; ses.restLen = Math.max(1, ses.restLen + s); bump(); };
  return (
    <Paper elevation={6} sx={{position: 'fixed', left: 12, right: 12, bottom: S.view.inWorkout ? 12 : 'calc(72px + env(safe-area-inset-bottom))', maxWidth: 536, mx: 'auto', p: 1.5, borderRadius: 4, zIndex: 1200}}>
      <Stack direction="row" sx={{alignItems: 'center', justifyContent: 'space-between', mb: 1}}>
        <Typography sx={{...numSx, fontWeight: 700}}>Rest {clock(Math.ceil(left))}</Typography>
        <Stack direction="row" spacing={0.5}>
          <Button size="small" variant="outlined" onClick={() => add(-15)}>−15</Button>
          <Button size="small" variant="outlined" onClick={() => add(15)}>+15</Button>
          <Button size="small" variant="contained" color="secondary" onClick={() => { ses.rest = 0; bump(); }}>Skip rest</Button>
        </Stack>
      </Stack>
      <LinearProgress variant="determinate" color="secondary" value={Math.min(100, 100 - left / (ses.restLen || 1) * 100)} aria-label="Rest timer" />
    </Paper>
  );
}

export default function App(){
  useStore();
  const tab = S.ui.tab, inW = S.view.inWorkout && S.session, quit = S.view.quitOpen;
  const title = inW ? S.session.name : quit ? 'Smoke-free' : TABS.find(t => t[0] === tab)[1];
  const dot = {on: 'success.main', busy: 'warning.main', off: 'action.disabled'}[S.scale.s];
  const go = v => { setView({quitOpen: false, planId: null}); setUi({tab: v}); window.scrollTo(0, 0); };
  return (
    <Box sx={{maxWidth: 560, mx: 'auto', pb: inW ? 12 : 'calc(88px + env(safe-area-inset-bottom))'}}>
      {!inW && <AppBar position="sticky" elevation={0} sx={t => ({bgcolor: `color-mix(in srgb, ${t.vars.palette.background.default} 88%, transparent)`, color: 'text.primary', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)'})}>
        <Toolbar sx={{gap: 1}}>
          <Typography variant="h6" component="h1" sx={{flex: 1}}>{title}</Typography>
          <Tooltip title={'Scale: ' + S.scale.text}><Box aria-label={'Scale: ' + S.scale.text} role="img" sx={{display: 'flex', alignItems: 'center', color: dot}}><BluetoothIcon fontSize="small" /></Box></Tooltip>
          <ToggleButtonGroup exclusive size="small" color="primary" value={S.active} aria-label="Who is using the app" onChange={(e, v) => v && setActive(v)}>
            {S.profiles.map(p => <ToggleButton key={p.id} value={p.id} sx={{px: 1.5}}>{p.name}</ToggleButton>)}
          </ToggleButtonGroup>
        </Toolbar>
      </AppBar>}
      <Stack spacing={2} sx={{px: 2, pt: inW ? 2 : 0.5}} component="main">
        {inW ? <Workout /> : quit ? <SmokeFree /> : tab === 'weight' ? <Weight /> : tab === 'train' ? <Train /> : tab === 'you' ? <You /> : <Today />}
      </Stack>
      <RestBar />
      {!inW && <Paper elevation={8} sx={{position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 1100, pb: 'env(safe-area-inset-bottom)', borderRadius: 0}}>
        {S.session && <Button fullWidth color="secondary" variant="contained" sx={{borderRadius: 0}} onClick={() => { setView({inWorkout: true}); window.scrollTo(0, 0); }}>Workout in progress: {S.session.name}. Tap to resume</Button>}
        <BottomNavigation showLabels value={tab} onChange={(e, v) => go(v)} sx={{maxWidth: 560, mx: 'auto', height: 64}}>
          {TABS.map(([v, l, I]) => <BottomNavigationAction key={v} value={v} label={l} icon={<I />} />)}
        </BottomNavigation>
      </Paper>}
      <Sheets />
      <Snackbar key={S.toast && S.toast.id} open={!!S.toast} autoHideDuration={6000} onClose={(e, r) => { if (r !== 'clickaway'){ S.toast = null; bump(); } }} message={S.toast && S.toast.text}
        sx={{bottom: {xs: inW ? 96 : 'calc(84px + env(safe-area-inset-bottom))'}}}
        action={S.toast && S.toast.fn ? <Button color="inherit" size="small" onClick={() => { const f = S.toast.fn; S.toast = null; f(); bump(); }}>{S.toast.label}</Button> : null} />
    </Box>
  );
}
