// Bottom sheets: exercise details, the exercise picker, and the workout summary.
import React, { useEffect, useState } from 'react';
import { Drawer, Box, Stack, Typography, Button, TextField, Chip, List, ListItemButton, ListItemAvatar, ListItemText, Avatar, InputAdornment, IconButton } from '@mui/material';
import SearchIcon from '@mui/icons-material/SearchRounded';
import CloseIcon from '@mui/icons-material/CloseRounded';
import TrophyIcon from '@mui/icons-material/EmojiEventsRounded';
import { S, useStore, closeSheet } from '../lib/store.js';
import { f1, num, toNum, clock } from '../lib/util.js';
import { IMG, loadExercises, allExercises, exInfo, groupOf, GROUPS, EQUIP, stepOf, setStep, addCustom, myWorkouts, e1rm, volume } from '../lib/train.js';
import { Stat, Row3 } from './bits.jsx';
import { numSx } from '../theme.js';

function ExerciseSheet({id}){
  const [, setReady] = useState(false);
  useEffect(() => { loadExercises().then(() => setReady(true)); }, []);
  const e = exInfo(id), all = myWorkouts().flatMap(w => w.sets.filter(s => s.ex === id));
  const heavy = all.reduce((a, s) => !a || s.kg > a.kg ? s : a, null), b1 = Math.max(0, ...all.map(e1rm));
  const [step, setStepText] = useState(num(stepOf(id)));
  return (
    <Stack spacing={2}>
      <Box><Typography variant="overline" color="text.secondary">{groupOf(e)} · {e.eq}{e.lv ? ' · ' + e.lv : ''}</Typography><Typography variant="h3" component="h2">{e.n}</Typography></Box>
      {e.im > 0 && <Box sx={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1}}>
        {[0, 1].map(i => <Box key={i} component="img" loading="lazy" src={IMG(id, i)} alt={(i ? 'End' : 'Start') + ' position of ' + e.n} sx={{width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 3, bgcolor: 'action.hover'}} />)}
      </Box>}
      {(e.pm || []).length > 0 && <Typography variant="body2"><b>Works:</b> {e.pm.concat(e.sm || []).join(', ')}</Typography>}
      {(e.ins || []).length > 0
        ? <Box component="ol" sx={{pl: 2.5, m: 0, '& li': {mb: 1}}}>{e.ins.map((x, i) => <Typography component="li" variant="body2" key={i}>{x}</Typography>)}</Box>
        : <Typography variant="body2" color="text.secondary">{S.exReady ? 'No written steps for this one.' : 'Loading the steps\u2026'}</Typography>}
      {all.length > 0 && <Row3>
        <Stat label="Heaviest" value={num(heavy.kg)} unit="kg" /><Stat label="Est. 1RM" value={b1 ? f1(b1) : '–'} unit={b1 ? 'kg' : ''} color="secondary" /><Stat label="Sets logged" value={all.length} color="success" />
      </Row3>}
      <TextField label="Weight step when you progress (kg)" value={step} slotProps={{htmlInput: {inputMode: 'decimal'}}}
        onChange={ev => { setStepText(ev.target.value); const v = toNum(ev.target.value); if (v > 0) setStep(id, v); }} />
      <Button variant="contained" onClick={closeSheet}>Close</Button>
    </Stack>
  );
}
function PickerSheet({onPick}){
  const [q, setQ] = useState(''), [eq, setEq] = useState('Machines'), [g, setG] = useState(''), [ready, setReady] = useState(!!allExercises().length), [failed, setFailed] = useState(false);
  useEffect(() => { loadExercises().then(d => { setReady(!!d); setFailed(!d); }); }, []);
  const own = Object.entries(S.shared.ex || {}).filter(([, v]) => v.n).map(([id]) => exInfo(id));
  const ql = q.trim().toLowerCase();
  const res = own.concat(allExercises()).filter(e => (!ql || e.n.toLowerCase().includes(ql)) && (!eq || EQUIP[eq].includes(e.eq)) && (!g || groupOf(e) === g));
  const chips = (cur, set, opts, all) => <Stack direction="row" spacing={1} sx={{overflowX: 'auto', pb: 0.5, mx: -2, px: 2}}>
    {[['', all]].concat(opts.map(o => [o, o])).map(([v, l]) => <Chip key={l} label={l} clickable color={cur === v ? 'primary' : 'default'} variant={cur === v ? 'filled' : 'outlined'} onClick={() => set(v)} />)}</Stack>;
  return (
    <Stack spacing={1.5}>
      <Stack direction="row" sx={{justifyContent: 'space-between', alignItems: 'center'}}><Typography variant="h6" component="h2">Choose an exercise</Typography><IconButton aria-label="Close" onClick={closeSheet}><CloseIcon /></IconButton></Stack>
      <TextField placeholder="Search 650+ exercises" value={q} onChange={e => setQ(e.target.value)} slotProps={{input: {startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>}, htmlInput: {'aria-label': 'Search exercises'}}} />
      {chips(eq, setEq, Object.keys(EQUIP), 'All gear')}
      {chips(g, setG, Object.keys(GROUPS), 'All muscles')}
      {!ready && <Typography color="text.secondary" variant="body2">{failed ? 'The exercise list could not be loaded. Check your connection and try again.' : 'Loading exercises\u2026'}</Typography>}
      <List disablePadding>
        {res.slice(0, 40).map(e => <ListItemButton key={e.id} onClick={() => onPick(e.id)} sx={{px: 0.5}}>
          <ListItemAvatar><Avatar variant="rounded" src={e.im ? IMG(e.id) : undefined} alt="" sx={{width: 48, height: 48, mr: 1}}>{e.n[0]}</Avatar></ListItemAvatar>
          <ListItemText primary={e.n} secondary={groupOf(e) + ' · ' + e.eq} />
        </ListItemButton>)}
      </List>
      {res.length > 40 && <Typography variant="body2" color="text.secondary">{res.length - 40} more. Type to narrow down.</Typography>}
      {ready && !res.length && <Typography variant="body2" color="text.secondary">Nothing matches. Try fewer filters.</Typography>}
      {ql.length > 2 && <Button onClick={() => onPick(addCustom(q.trim(), eq ? EQUIP[eq][0] : 'other', g ? GROUPS[g][0] : ''))}>Add “{q.trim()}” as my own exercise</Button>}
    </Stack>
  );
}
function SummarySheet({w, prs}){
  return (
    <Stack spacing={2}>
      <Typography variant="h3" component="h2">Workout done</Typography>
      <Row3><Stat label="Time" value={Math.max(1, Math.round((w.end - w.t) / 60000))} unit="min" /><Stat label="Sets" value={w.sets.length} color="secondary" /><Stat label="Volume" value={Math.round(volume(w)).toLocaleString()} unit="kg" color="success" /></Row3>
      {prs.length > 0 && <Stack spacing={1}><Typography sx={{fontWeight: 700}}>New records</Typography>
        {prs.map(x => <Stack key={x} direction="row" spacing={1} sx={{alignItems: 'center'}}><TrophyIcon color="warning" /><Typography variant="body2" sx={numSx}>{x}</Typography></Stack>)}</Stack>}
      <Typography variant="body2" color="text.secondary">Next time the app sets your weights from what you just logged.</Typography>
      <Button variant="contained" size="large" onClick={closeSheet}>Done</Button>
    </Stack>
  );
}
export default function Sheets(){
  useStore();
  const s = S.sheet;
  return (
    <Drawer anchor="bottom" open={!!s} onClose={closeSheet} slotProps={{paper: {sx: {borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90dvh', maxWidth: 560, mx: 'auto'}}}}>
      <Box sx={{p: 2.5, pb: 'calc(20px + env(safe-area-inset-bottom))', overflowY: 'auto'}}>
        {s && s.type === 'exercise' && <ExerciseSheet key={s.id} id={s.id} />}
        {s && s.type === 'picker' && <PickerSheet onPick={s.onPick} />}
        {s && s.type === 'summary' && <SummarySheet w={s.w} prs={s.prs} />}
      </Box>
    </Drawer>
  );
}
