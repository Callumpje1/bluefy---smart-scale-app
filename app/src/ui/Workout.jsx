// The live workout: one exercise at a time, sets prefilled from last time, one tap per set.
import React, { useState, useEffect } from 'react';
import { Box, Stack, Typography, Button, Card, CardContent, Avatar, Alert, IconButton, ButtonBase, Paper } from '@mui/material';
import CheckIcon from '@mui/icons-material/CheckRounded';
import ArrowBackIcon from '@mui/icons-material/ArrowBackRounded';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightIcon from '@mui/icons-material/ChevronRightRounded';
import AddIcon from '@mui/icons-material/AddRounded';
import { S, useStore, setView, saveSession, toast, openSheet, closeSheet } from '../lib/store.js';
import { IMG, exInfo, groupOf, range, plates, sessionItem, tickSet, finishWorkout, discardWorkout, stepOf } from '../lib/train.js';
import { clock, num, toNum } from '../lib/util.js';
import { numSx } from '../theme.js';

function Elapsed({since}){
  const [, force] = useState(0);
  useEffect(() => { const i = setInterval(() => force(x => x + 1), 1000); return () => clearInterval(i); }, []);
  return <Typography sx={{...numSx, fontWeight: 700}} aria-label="Time since the workout started">{clock((Date.now() - since) / 1000)}</Typography>;
}
// A value with minus and plus buttons, so a set can be adjusted without the keyboard.
function Stepper({value, step, label, mode, onCommit}){
  const bump = d => onCommit(Math.max(0, Math.round(((+value || 0) + d) * 100) / 100));
  const side = {width: 38, height: 48, fontSize: 24, fontWeight: 700, color: 'text.primary', flexShrink: 0, '&:active': {bgcolor: 'action.selected'}};
  return (
    <Stack direction="row" sx={{alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 3, overflow: 'hidden', bgcolor: 'background.paper'}}>
      <ButtonBase aria-label={'Less ' + label} onClick={() => bump(-step)} sx={side}>−</ButtonBase>
      <BareField mode={mode} label={label} value={value} onCommit={onCommit} />
      <ButtonBase aria-label={'More ' + label} onClick={() => bump(step)} sx={side}>+</ButtonBase>
    </Stack>
  );
}
function BareField({value, onCommit, label, mode}){
  const shown = value == null ? '' : num(value);
  const [text, setText] = useState(shown);
  useEffect(() => { if (toNum(text) !== (value == null ? null : +value)) setText(shown); }, [value]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <Box component="input" value={text} inputMode={mode} aria-label={label} onFocus={e => e.target.select()} onChange={e => { setText(e.target.value); onCommit(toNum(e.target.value)); }}
    sx={{...numSx, width: '100%', minWidth: 0, height: 48, border: 0, outline: 0, bgcolor: 'transparent', color: 'text.primary', textAlign: 'center', fontWeight: 700, fontSize: 17, fontFamily: 'inherit', p: 0}} />;
}
const goTo = i => { S.session.cur = i; saveSession(); window.scrollTo(0, 0); };
const addExercise = () => openSheet({type: 'picker', onPick: id => {
  S.session.items.push(sessionItem({ex: id, sets: 3, lo: 8, hi: 12, rest: 90}, S.session.prog, S.session.day));
  S.session.cur = S.session.items.length - 1; saveSession(); closeSheet(); window.scrollTo(0, 0);
}});

export default function Workout(){
  useStore();
  const ses = S.session;
  if (!ses) return null;
  const n = ses.items.length, i = Math.min(Math.max(ses.cur || 0, 0), Math.max(0, n - 1)), it = ses.items[i];
  const top = (
    <Stack direction="row" spacing={1}
      sx={t => ({alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10, py: 1, mx: -2, px: 2, bgcolor: `color-mix(in srgb, ${t.vars.palette.background.default} 90%, transparent)`, backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)'})}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => setView({inWorkout: false})} aria-label="Back to the app. The workout keeps running">Back</Button>
      <Elapsed since={ses.t} />
      <Button variant="outlined" color="inherit" onClick={() => finishWorkout()}>Finish</Button>
    </Stack>
  );
  if (!it) return (
    <>
      {top}
      <Card><CardContent><Stack spacing={2}>
        <Typography variant="h6" component="h2">{ses.name}</Typography>
        <Typography color="text.secondary">Nothing in this workout yet. Add your first exercise to start logging.</Typography>
        <Button variant="contained" color="secondary" size="large" startIcon={<AddIcon />} onClick={addExercise}>Add exercise</Button>
      </Stack></CardContent></Card>
      <Button onClick={() => discardWorkout()}>Discard workout</Button>
    </>
  );
  const ex = exInfo(it.ex), doneAll = it.sets.length > 0 && it.sets.every(s => s.done), first = it.sets[0] && +it.sets[0].kg;
  const colsB = 'minmax(0, 1.2fr) minmax(0, 1fr) 44px';
  const open = it.sets.findIndex(s => !s.done), os = it.sets[open];
  return (
    <>
      {top}
      <Stack direction="row" role="group" aria-label={`Exercise ${i + 1} of ${n}`} sx={{justifyContent: 'center', my: -1}}>
        {ses.items.map((x, j) => {
          const done = x.sets.length > 0 && x.sets.every(s => s.done);
          return (
            <ButtonBase key={j} onClick={() => goTo(j)} aria-label={`Exercise ${j + 1}: ${exInfo(x.ex).n}`} aria-current={j === i ? 'step' : undefined} sx={{width: 44, height: 44, borderRadius: '50%'}}>
              <Box sx={{width: j === i ? 22 : 10, height: 10, borderRadius: 5, bgcolor: j === i ? 'primary.main' : done ? 'success.main' : 'action.disabled', transition: 'width 150ms'}} />
            </ButtonBase>
          );
        })}
      </Stack>
      <Card><CardContent><Stack spacing={2}>
        <ButtonBase onClick={() => openSheet({type: 'exercise', id: it.ex})} sx={{justifyContent: 'flex-start', textAlign: 'left', gap: 1.5, borderRadius: 3, width: '100%'}}>
          <Avatar variant="rounded" src={IMG(it.ex)} alt="" sx={{width: 64, height: 64, bgcolor: 'action.hover'}}> </Avatar>
          <Box sx={{minWidth: 0}}>
            <Typography variant="overline" color="secondary.main" component="div">{i + 1} of {n} · {groupOf(ex)}</Typography>
            <Typography variant="h6" component="h2" sx={{lineHeight: 1.2}}>{ex.n}</Typography>
            <Typography variant="caption" color="text.secondary" sx={numSx}>{it.sets.length} × {range(it)} reps{S.ui.restTimer ? ' · rest ' + clock(it.rest) : ''} · how to</Typography>
          </Box>
        </ButtonBase>
        <Alert severity="info" icon={false} sx={{py: 0.25}}>{it.tip}</Alert>
        {ex.eq === 'barbell' && first > 20 && <Typography variant="caption" color="text.secondary" sx={numSx}>{plates(first)}</Typography>}
        <Stack spacing={0.75}>
          {it.last.length > 0 && <Typography variant="body2" color="text.secondary" sx={numSx}>Last time: {it.last.join(', ')}</Typography>}
          <Box sx={{display: 'grid', gridTemplateColumns: colsB, gap: 0.75, px: 0.5, color: 'text.secondary', textAlign: 'center'}}>
            <Typography variant="caption">kg</Typography><Typography variant="caption">Reps</Typography><Typography variant="caption">Set</Typography>
          </Box>
          {it.sets.map((s, j) => (
            <Box key={j} sx={t => ({display: 'grid', gridTemplateColumns: colsB, gap: 0.75, alignItems: 'center', p: 0.5, borderRadius: 3, textAlign: 'center',
              outline: j === open ? `2px solid ${t.vars.palette.secondary.main}` : 'none',
              bgcolor: s.done ? `color-mix(in srgb, ${t.vars.palette.success.main} 12%, ${t.vars.palette.background.paper})` : j === open ? `color-mix(in srgb, ${t.vars.palette.secondary.main} 7%, ${t.vars.palette.background.paper})` : 'transparent'})}>
              <Stepper mode="decimal" step={stepOf(it.ex)} label={`weight in kg, set ${j + 1}`} value={s.kg} onCommit={v => { s.kg = v; saveSession(); }} />
              <Stepper mode="numeric" step={1} label={`reps, set ${j + 1}`} value={s.reps} onCommit={v => { s.reps = v == null ? 0 : Math.round(v); saveSession(); }} />
              <IconButton onClick={() => tickSet(i, j)} aria-label={`Set ${j + 1} done`} title={s.done ? 'Tap to undo' : 'Tap when done'} aria-pressed={s.done}
                sx={{width: 44, height: 44, border: 2, borderColor: s.done ? 'success.main' : 'text.disabled', bgcolor: s.done ? 'success.main' : 'transparent', color: '#fff',
                  '&:hover': {bgcolor: s.done ? 'success.main' : 'action.hover'}}}>
                {s.done ? <CheckIcon /> : <Box component="span" sx={{...numSx, fontSize: 16, fontWeight: 700, color: 'text.primary'}}>{j + 1}</Box>}
              </IconButton>
            </Box>
          ))}
        </Stack>
        <Stack direction="row" spacing={1} useFlexGap sx={{flexWrap: 'wrap'}}>
          <Button size="small" variant="outlined" onClick={() => { const l = it.sets[it.sets.length - 1] || {}; it.sets.push({kg: l.kg == null ? null : l.kg, reps: l.reps || it.lo, done: false}); saveSession(); }}>+ Set</Button>
          {it.sets.length > 1 && <Button size="small" onClick={() => { it.sets.pop(); saveSession(); }}>− Set</Button>}
          <Button size="small" onClick={() => openSheet({type: 'picker', onPick: id => {
            ses.items[i] = sessionItem({ex: id, sets: it.sets.length, lo: it.lo, hi: it.hi, rest: it.rest}, ses.prog, ses.day); saveSession(); closeSheet();
          }})}>Swap exercise</Button>
          <Button size="small" onClick={() => {
            const gone = ses.items.splice(i, 1)[0]; ses.cur = Math.max(0, Math.min(i, ses.items.length - 1)); saveSession();
            toast('Skipped ' + exInfo(gone.ex).n + '.', 'Undo', () => { if (S.session !== ses) return; ses.items.splice(i, 0, gone); ses.cur = i; saveSession(); });
          }}>Skip exercise</Button>
        </Stack>
      </Stack></CardContent></Card>
      <Paper elevation={8} sx={{position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 1100, p: 1.5, pb: 'calc(12px + env(safe-area-inset-bottom))', borderRadius: 0}}>
        <Box sx={{maxWidth: 536, mx: 'auto'}}>
          {os ? <Button fullWidth size="large" variant="contained" color="secondary" startIcon={<CheckIcon />} onClick={() => tickSet(i, open)} sx={numSx}>
                Log set {open + 1}{os.kg != null && os.reps ? ` \u00b7 ${num(os.kg)} kg \u00d7 ${os.reps}` : ''}</Button>
            : i < n - 1 ? <Button fullWidth size="large" variant="contained" color="secondary" endIcon={<ChevronRightIcon />} onClick={() => goTo(i + 1)}>
                <Box component="span" sx={{overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>Next: {exInfo(ses.items[i + 1].ex).n}</Box></Button>
            : <Button fullWidth size="large" variant="contained" color="secondary" onClick={() => finishWorkout()}>Finish workout</Button>}
        </Box>
      </Paper>
      <Stack direction="row" spacing={1} sx={{justifyContent: 'center'}}>
        {i > 0 && <Button size="small" startIcon={<ChevronLeftIcon />} onClick={() => goTo(i - 1)}>Previous</Button>}
        <Button size="small" startIcon={<AddIcon />} onClick={addExercise}>Add exercise</Button>
        <Button size="small" color="error" onClick={() => discardWorkout()}>Discard</Button>
      </Stack>
      <Box sx={{height: 76}} aria-hidden />
    </>
  );
}
