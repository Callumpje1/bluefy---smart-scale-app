// Today: the three things you open the app for. Weigh in, train, and (if switched on) the smoke-free counter.
import React from 'react';
import { Card, CardContent, CardActionArea, Stack, Typography, Button, Alert, Box, List, ListItem, ListItemIcon, ListItemText, ListItemButton } from '@mui/material';
import BluetoothIcon from '@mui/icons-material/BluetoothRounded';
import PlayIcon from '@mui/icons-material/PlayArrowRounded';
import CheckIcon from '@mui/icons-material/CheckCircleRounded';
import TodoIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import ChevronIcon from '@mui/icons-material/ChevronRightRounded';
import { S, useStore, prof, mine, setUi, setView } from '../lib/store.js';
import { f1, dLong, euro, plural, dayIdx, DAY } from '../lib/util.js';
import { atOrBefore } from '../lib/weight.js';
import { connectScale } from '../lib/scale.js';
import { planOf, nextDay, dayMinutes, startWorkout, myWorkouts, armAudio } from '../lib/train.js';
import { quitOn, quitState } from '../lib/quit.js';
import { Spark, Delta, BalanceBar } from './bits.jsx';
import { numSx } from '../theme.js';

const go = (tab, patch) => { setUi(Object.assign({tab}, patch)); window.scrollTo(0, 0); };

function WeightCard(){
  const p = prof(), list = mine(), last = list[list.length - 1];
  const ref = last && atOrBefore(list, last.t - 7 * DAY);
  return (
    <Card><CardContent><Stack spacing={1.5}>
      <Stack direction="row" sx={{justifyContent: 'space-between', alignItems: 'flex-start'}}>
        <Box>
          <Typography variant="overline" color="text.secondary">Weight</Typography>
          <Typography variant="h2" component="div" sx={{...numSx, color: S.live != null ? 'primary.main' : 'text.primary'}}>
            {S.live != null ? f1(S.live) : last ? f1(last.kg) : '–'}<Typography component="span" color="text.secondary" sx={{ml: 0.5}}>kg</Typography>
          </Typography>
        </Box>
        <Spark data={list.map(e => e.kg)} />
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={numSx}>
        {S.stepNote || (last ? <>Last weigh-in {dLong(last.t)}{ref && <> · <Delta v={last.kg - ref.kg} /> in 7 days</>}</> : `No weigh-ins for ${p.name} yet. Step on the scale and tap Connect.`)}
      </Typography>
      {S.liveBal != null && <BalanceBar left={S.ui.flip ? 100 - S.liveBal : S.liveBal} />}
      {S.scale.hint && <Alert severity={S.scale.s === 'on' ? 'success' : 'info'} icon={false}>{S.scale.hint}</Alert>}
      <Stack direction="row" spacing={1}>
        <Button variant="contained" startIcon={<BluetoothIcon />} onClick={connectScale} disabled={S.scale.s === 'busy'}>
          {S.scale.s === 'busy' ? S.scale.text : S.scale.s === 'on' ? 'Reconnect scale' : 'Connect scale'}
        </Button>
        <Button onClick={() => go('weight', {wsub: 'overview'})} endIcon={<ChevronIcon />}>Details</Button>
      </Stack>
    </Stack></CardContent></Card>
  );
}
function TrainCard(){
  const p = prof(), pl = planOf(p), nd = nextDay(p), day = pl.days[nd], ws = myWorkouts();
  const today = dayIdx(Date.now()), mon = today - (today + 3) % 7, n = new Set(ws.filter(w => dayIdx(w.t) >= mon).map(w => dayIdx(w.t))).size;
  return (
    <Card><CardContent><Stack spacing={1.5}>
      <Stack direction="row" sx={{justifyContent: 'space-between'}}><Typography variant="overline" color="text.secondary">Training</Typography>
        <Typography variant="body2" color="text.secondary" sx={numSx}>{n} of {pl.days.length} this week</Typography></Stack>
      {S.session ? <>
        <Typography variant="h3" component="div">{S.session.name} in progress</Typography>
        <Button variant="contained" color="secondary" size="large" startIcon={<PlayIcon />} onClick={() => { armAudio(); setView({inWorkout: true}); window.scrollTo(0, 0); }}>Resume workout</Button>
      </> : day ? <>
        <Box><Typography variant="h3" component="div">{day.name}</Typography>
          <Typography variant="body2" color="text.secondary">{pl.name} · {plural(day.items.length, 'exercise')} · about {dayMinutes(day)} min</Typography></Box>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" color="secondary" startIcon={<PlayIcon />} onClick={() => startWorkout(nd)}>Start {day.name}</Button>
          <Button onClick={() => go('train', {tsub: 'workout'})} endIcon={<ChevronIcon />}>See workout</Button>
        </Stack>
      </> : <Button onClick={() => go('train', {tsub: 'plans'})}>Set up a plan</Button>}
    </Stack></CardContent></Card>
  );
}
function QuitCard(){
  const st = quitState();
  return (
    <Card><CardActionArea onClick={() => { setView({quitOpen: true}); window.scrollTo(0, 0); }}><CardContent><Stack spacing={0.5}>
      <Stack direction="row" sx={{justifyContent: 'space-between', alignItems: 'center'}}><Typography variant="overline" color="text.secondary">Smoke-free · shared</Typography><ChevronIcon color="action" /></Stack>
      {st ? <>
        <Typography variant="h3" component="div" color="success.main" sx={numSx}>{euro(st.total)} saved</Typography>
        <Typography variant="body2" color="text.secondary" sx={numSx}>{plural(Math.floor(st.days), 'day')} together · next: {euro(st.next)}</Typography>
      </> : <Typography color="text.secondary">Set your smoke-free date to start counting.</Typography>}
    </Stack></CardContent></CardActionArea></Card>
  );
}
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
  return <>
    <Typography color="text.secondary" sx={{px: 0.5}}>{new Date().toLocaleDateString(undefined, {weekday: 'long', day: 'numeric', month: 'long'})}</Typography>
    <WeightCard />
    <TrainCard />
    {quitOn() && <QuitCard />}
    <Checklist />
  </>;
}
