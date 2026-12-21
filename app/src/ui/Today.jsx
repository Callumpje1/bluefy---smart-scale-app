// Today: one clear next action, decided by what is still open today, then compact rows for the rest.
import React from 'react';
import { Card, CardContent, Stack, Typography, Button, Alert, Box, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Avatar, AvatarGroup } from '@mui/material';
import BluetoothIcon from '@mui/icons-material/BluetoothRounded';
import PlayIcon from '@mui/icons-material/PlayArrowRounded';
import ScaleIcon from '@mui/icons-material/MonitorWeightRounded';
import GymIcon from '@mui/icons-material/FitnessCenterRounded';
import SavingsIcon from '@mui/icons-material/SavingsRounded';
import ChevronIcon from '@mui/icons-material/ChevronRightRounded';
import CheckIcon from '@mui/icons-material/CheckCircleRounded';
import TodoIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import { S, useStore, prof, mine, setUi, setView } from '../lib/store.js';
import { f1, dLong, euro, plural, dayIdx, DAY } from '../lib/util.js';
import { atOrBefore } from '../lib/weight.js';
import { connectScale } from '../lib/scale.js';
import { planOf, nextDay, dayMinutes, startWorkout, myWorkouts, armAudio, exInfo, IMG } from '../lib/train.js';
import { quitOn, quitState } from '../lib/quit.js';
import { Delta, BalanceBar } from './bits.jsx';
import { numSx } from '../theme.js';

const go = (tab, patch) => { setUi(Object.assign({tab}, patch)); window.scrollTo(0, 0); };
const tint = c => t => ({bgcolor: `color-mix(in srgb, ${t.vars.palette[c].main} 10%, ${t.vars.palette.background.paper})`, borderColor: `color-mix(in srgb, ${t.vars.palette[c].main} 35%, transparent)`});

// Shown until the basics are in place, so a first-time user knows what to do.
function Checklist(){
  const p = prof(), steps = [
    [!!(p.h && p.by && p.sex), 'Add your height, birth year and sex', () => go('you')],
    [mine().length > 0, 'Do your first weigh-in', connectScale],
    [myWorkouts().length > 0, 'Do your first workout', () => go('train', {tsub: 'workout'})]
  ];
  if (steps.every(s => s[0])) return null;
  return (
    <Card><CardContent sx={{pb: 1}}>
      <Typography variant="h6" component="h2">Getting started, {p.name}</Typography>
      <List dense disablePadding>
        {steps.map(([done, text, fn]) => done
          ? <ListItem key={text} disableGutters><ListItemIcon sx={{minWidth: 36}}><CheckIcon color="success" /></ListItemIcon><ListItemText primary={text} slotProps={{primary: {color: 'text.secondary'}}} /></ListItem>
          : <ListItemButton key={text} onClick={fn} sx={{px: 0}}><ListItemIcon sx={{minWidth: 36}}><TodoIcon color="action" /></ListItemIcon><ListItemText primary={text} /><ChevronIcon color="action" /></ListItemButton>)}
      </List>
    </CardContent></Card>
  );
}
export default function Today(){
  useStore();
  const p = prof(), list = mine(), last = list[list.length - 1], today = dayIdx(Date.now());
  const pl = planOf(p), nd = nextDay(p), day = pl.days[nd], ws = myWorkouts();
  const mon = today - (today + 3) % 7, nWeek = new Set(ws.filter(w => dayIdx(w.t) >= mon).map(w => dayIdx(w.t))).size;
  const weighed = !!last && dayIdx(last.t) === today, trained = ws.some(w => dayIdx(w.t) === today);
  const ref = last && atOrBefore(list, last.t - 7 * DAY), st = quitOn() ? quitState() : null;
  const hour = new Date().getHours(), hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const weighing = S.live != null || !!S.stepNote || S.scale.s !== 'off';
  const canTrain = !S.session && !trained && !!day;
  let hero;
  if (S.session) hero = (
    <Card sx={tint('secondary')}><CardContent><Stack spacing={1.5}>
      <Typography variant="overline" color="secondary.main">Now</Typography>
      <Typography variant="h3" component="h2">{S.session.name} in progress</Typography>
      <Button fullWidth variant="contained" color="secondary" size="large" startIcon={<PlayIcon />} onClick={() => { armAudio(); setView({inWorkout: true}); window.scrollTo(0, 0); }}>Resume workout</Button>
    </Stack></CardContent></Card>
  );
  else if (!weighed || weighing) hero = (
    <Card sx={tint('primary')}><CardContent><Stack spacing={1.5}>
      <Typography variant="overline" color="primary.main">{weighed ? 'Scale' : 'Next up'}</Typography>
      {S.live != null || S.stepNote
        ? <><Typography variant="h2" component="div" sx={{...numSx, color: S.live != null ? 'primary.main' : 'text.primary'}}>{f1(S.live != null ? S.live : last ? last.kg : 0)}<Typography component="span" color="text.secondary" sx={{ml: 0.5}}>kg</Typography></Typography>
            <Typography variant="body2" color="text.secondary">{S.stepNote}</Typography></>
        : <><Typography variant="h3" component="h2">Weigh in</Typography>
            <Typography variant="body2" color="text.secondary" sx={numSx}>{last ? `Last time ${f1(last.kg)} kg, ${dLong(last.t)}.` : 'Your first weigh-in. Step on the scale so its display lights up.'}</Typography></>}
      {S.liveBal != null && <BalanceBar left={S.ui.flip ? 100 - S.liveBal : S.liveBal} />}
      {S.scale.hint && <Alert severity={S.scale.s === 'on' ? 'success' : 'info'} icon={false}>{S.scale.hint}</Alert>}
      <Button fullWidth variant="contained" size="large" startIcon={<BluetoothIcon />} onClick={connectScale} disabled={S.scale.s === 'busy'}>
        {S.scale.s === 'busy' ? S.scale.text : S.scale.s === 'on' ? 'Reconnect scale' : 'Connect scale'}</Button>
      {canTrain && <Button fullWidth variant="outlined" color="secondary" size="large" startIcon={<PlayIcon />} onClick={() => startWorkout(nd)} sx={{bgcolor: 'background.paper', borderWidth: 2, '&:hover': {bgcolor: 'background.paper', borderWidth: 2}}}>Start {day.name} · about {dayMinutes(day)} min</Button>}
    </Stack></CardContent></Card>
  );
  else if (!trained && day && nWeek < pl.days.length) hero = (
    <Card sx={tint('secondary')}><CardContent><Stack spacing={1.5}>
      <Typography variant="overline" color="secondary.main">Next up</Typography>
      <Stack direction="row" sx={{justifyContent: 'space-between', alignItems: 'center'}}>
        <Box><Typography variant="h3" component="h2">{day.name} day</Typography>
          <Typography variant="body2" color="text.secondary">{plural(day.items.length, 'exercise')} · about {dayMinutes(day)} min</Typography></Box>
        <AvatarGroup max={3} sx={{'& .MuiAvatar-root': {width: 44, height: 44, borderRadius: 2}}}>{day.items.map(it => <Avatar key={it.ex} variant="rounded" src={IMG(it.ex)} alt={exInfo(it.ex).n}>{exInfo(it.ex).n[0]}</Avatar>)}</AvatarGroup>
      </Stack>
      <Button fullWidth variant="contained" color="secondary" size="large" startIcon={<PlayIcon />} onClick={() => startWorkout(nd)}>Start {day.name}</Button>
    </Stack></CardContent></Card>
  );
  else hero = (
    <Card sx={tint('success')}><CardContent><Stack direction="row" spacing={1.5} sx={{alignItems: 'center'}}>
      <CheckIcon color="success" fontSize="large" />
      <Box><Typography variant="h6" component="h2">Done for today</Typography>
        <Typography variant="body2" color="text.secondary">{trained ? 'Weighed in and trained.' : `Weighed in. ${nWeek} of ${pl.days.length} workouts this week.`}</Typography></Box>
    </Stack></CardContent></Card>
  );
  const row = (Icon, color, title, text, onClick, done) => (
    <ListItemButton onClick={onClick} sx={{px: 1}}>
      <ListItemIcon sx={{minWidth: 44}}><Icon color={color} /></ListItemIcon>
      <ListItemText primary={title} secondary={text} slotProps={{primary: {sx: {fontWeight: 600}}, secondary: {sx: {...numSx, fontSize: 15}}}} />
      {done && <CheckIcon color="success" fontSize="small" sx={{mr: 0.5}} aria-label="Done today" />}<ChevronIcon color="action" />
    </ListItemButton>
  );
  return <>
    <Box sx={{px: 0.5}}><Typography variant="h3" component="p">{hello}, {p.name}</Typography>
      <Typography color="text.secondary">{new Date().toLocaleDateString(undefined, {weekday: 'long', day: 'numeric', month: 'long'})}</Typography></Box>
    {hero}
    <Card><List disablePadding sx={{p: 1}}>
      {row(ScaleIcon, 'primary', 'Weight', last ? <>{f1(last.kg)} kg{ref ? <> · <Delta v={last.kg - ref.kg} /> in 7 days</> : ''}</> : 'No weigh-ins yet', () => go('weight', {wsub: 'overview'}), weighed)}
      {row(GymIcon, 'secondary', 'Training', `${nWeek} of ${pl.days.length} this week` + (day ? ` · next: ${day.name}` : ''), () => go('train', {tsub: 'workout'}), trained)}
      {quitOn() && row(SavingsIcon, 'success', 'Smoke-free', st ? `${euro(st.total)} saved · ${plural(Math.floor(st.days), 'day')}` : 'Set your smoke-free date', () => { setView({quitOpen: true}); window.scrollTo(0, 0); })}
    </List></Card>
    <Checklist />
  </>;
}

