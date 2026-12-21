// Train tab: today's workout, progress per exercise, and the plan editor.
import React, { useState, useEffect } from 'react';
import { Box, Stack, Typography, Button, Chip, List, ListItem, ListItemButton, ListItemAvatar, ListItemText, Avatar, Card, CardContent, Select, MenuItem,
  FormControl, InputLabel, Collapse, TextField, IconButton, Divider, Link } from '@mui/material';
import CheckIcon from '@mui/icons-material/CheckRounded';
import ChevronRightIcon from '@mui/icons-material/ChevronRightRounded';
import ArrowBackIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpwardRounded';
import CloseIcon from '@mui/icons-material/CloseRounded';
import AddIcon from '@mui/icons-material/AddRounded';
import { S, useStore, setUi, setView, prof, openSheet, closeSheet } from '../lib/store.js';
import { IMG, exInfo, planOf, nextDay, range, myWorkouts, volume, e1rm, dayMinutes, suggest, startWorkout, discardWorkout, armAudio, deleteWorkout,
  touchPlan, usePlan, newPlan, dupPlan, deletePlan, resetPlan, newItem, BUILTIN } from '../lib/train.js';
import { num, f1, dLong, dShort, dayIdx, weekIdx, weekStart, plural, clamp } from '../lib/util.js';
import { Section, Seg, Stat, Row3, TrendChart, Bars, Hint } from './bits.jsx';
import { numSx } from '../theme.js';

const showExercise = id => openSheet({type: 'exercise', id});

function WeekStrip(){
  const today = dayIdx(Date.now()), mon = today - (today + 3) % 7, done = new Set(myWorkouts().map(w => dayIdx(w.t)));
  const days = 'MTWTFSS'.split('').map((l, i) => ({l, d: mon + i}));
  const n = days.filter(x => done.has(x.d)).length, target = planOf(prof()).days.length;
  return (
    <Section title="This week" action={<Typography variant="body2" color="text.secondary" sx={numSx}>{n} of {target} workouts</Typography>}>
      <Box role="img" aria-label={`${n} of ${target} workouts done this week`} sx={{display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.75}}>
        {days.map((x, i) => {
          const on = done.has(x.d), isToday = x.d === today;
          return (
            <Stack key={i} spacing={0.5} sx={{alignItems: 'center'}}>
              <Box sx={{width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: on ? 'secondary.main' : 'action.hover',
                color: on ? 'secondary.contrastText' : 'text.secondary', border: isToday ? '2px solid' : '2px solid transparent', borderColor: isToday ? 'text.primary' : 'transparent'}}>
                {on && <CheckIcon fontSize="small" />}
              </Box>
              <Typography variant="caption" color={isToday ? 'text.primary' : 'text.secondary'} sx={{fontWeight: isToday ? 700 : 400}}>{x.l}</Typography>
            </Stack>
          );
        })}
      </Box>
    </Section>
  );
}

function NextCard(){
  const p = prof(), pl = planOf(p), nx = nextDay(p);
  const sel = S.view.daySel != null && pl.days[S.view.daySel] ? S.view.daySel : nx, d = pl.days[sel];
  if (!d) return (
    <Section title="No days in this plan yet">
      <Hint>Add a day and a few exercises to this plan, or pick another plan.</Hint>
      <Button variant="outlined" onClick={() => setUi({tsub: 'plans'})}>Open plans</Button>
    </Section>
  );
  return (
    <Card><CardContent><Stack spacing={2}>
      <Box>
        <Typography variant="overline" color="secondary.main">{sel === nx ? 'Next up' : 'Selected'} · {pl.name}</Typography>
        <Typography variant="h3" component="h2">{d.name}</Typography>
        <Typography variant="body2" color="text.secondary" sx={numSx}>{plural(d.items.length, 'exercise')} · about {dayMinutes(d)} min</Typography>
      </Box>
      {d.items.length === 0 ? <Hint>This day has no exercises yet. Add some under Plans.</Hint> : (
        <List disablePadding>
          {d.items.map((it, i) => {
            const sg = suggest(it, S.active, pl.id, sel);
            return (
              <ListItem key={i} disablePadding secondaryAction={<Chip size="small" color={sg.up ? 'success' : 'default'} variant={sg.kg == null ? 'outlined' : 'filled'} label={sg.kg == null ? 'new' : num(sg.kg) + ' kg'} sx={numSx} />}>
                <ListItemButton onClick={() => showExercise(it.ex)} sx={{px: 0.5, pr: 10}}>
                  <ListItemAvatar><Avatar variant="rounded" src={IMG(it.ex)} alt="" sx={{width: 48, height: 48, bgcolor: 'action.hover'}}> </Avatar></ListItemAvatar>
                  <ListItemText primary={exInfo(it.ex).n} secondary={it.sets + ' \u00d7 ' + range(it)} slotProps={{primary: {sx: {fontWeight: 600}}, secondary: {sx: numSx}}} />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      )}
      <Button variant="contained" color="secondary" size="large" disabled={!d.items.length} onClick={() => startWorkout(sel)}>Start {d.name}</Button>
      {pl.days.length > 1 && <Stack direction="row" spacing={1} useFlexGap sx={{flexWrap: 'wrap'}}>
        {pl.days.map((x, i) => <Chip key={i} label={x.name} color={i === sel ? 'secondary' : 'default'} variant={i === sel ? 'filled' : 'outlined'} onClick={() => setView({daySel: i})} aria-pressed={i === sel} />)}
      </Stack>}
    </Stack></CardContent></Card>
  );
}

function WorkoutTab(){
  const ws = myWorkouts(), last = ws[ws.length - 1];
  return (
    <>
      {S.session && <Card sx={{borderColor: 'secondary.main', borderWidth: 2}}><CardContent><Stack spacing={2}>
        <Box><Typography variant="overline" color="secondary.main">In progress</Typography><Typography variant="h6" component="h2">{S.session.name}</Typography></Box>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" color="secondary" onClick={() => { armAudio(); setView({inWorkout: true}); window.scrollTo(0, 0); }}>Resume workout</Button>
          <Button onClick={() => discardWorkout()}>Discard</Button>
        </Stack>
      </Stack></CardContent></Card>}
      <WeekStrip />
      {!S.session && <NextCard />}
      {!S.session && <Button onClick={() => startWorkout(null)}>Start an empty workout instead</Button>}
      {last && <Typography variant="caption" color="text.secondary" align="center">Last workout: {last.name}, {dLong(last.t)}</Typography>}
    </>
  );
}

function ProgressTab(){
  const ws = myWorkouts();
  const [openId, setOpenId] = useState(null), [all, setAll] = useState(false);
  if (!ws.length) return (
    <Section title="No workouts yet">
      <Hint>After your first workout you get a chart per exercise, your records and your weekly volume here.</Hint>
      <Button variant="contained" color="secondary" onClick={() => setUi({tsub: 'workout'})}>Go to today's workout</Button>
    </Section>
  );
  const cw = weekIdx(Date.now()), vols = [], labels = [];
  for (let k = cw - 7; k <= cw; k++){ vols.push(ws.filter(w => weekIdx(w.t) === k).reduce((s, w) => s + volume(w), 0)); labels.push(dShort(weekStart(k))); }
  const counts = {}; for (const w of ws) for (const id of new Set(w.sets.map(s => s.ex))) counts[id] = (counts[id] || 0) + 1;
  const ids = Object.keys(counts).sort((a, b) => counts[b] - counts[a]), sel = ids.includes(S.ui.exSel) ? S.ui.exSel : ids[0];
  const pts = [], sets = [];
  for (const w of ws){ const ss = w.sets.filter(s => s.ex === sel); if (!ss.length) continue; sets.push(...ss); pts.push({t: w.t, v: Math.max(...ss.map(e1rm)) || Math.max(...ss.map(s => s.kg))}); }
  const heavy = sets.reduce((a, s) => !a || s.kg > a.kg || (s.kg === a.kg && s.reps > a.reps) ? s : a, null), best1 = Math.max(0, ...sets.map(e1rm));
  const tons = v => v >= 1000 ? (v / 1000).toFixed(1) + 't' : String(Math.round(v));
  return (
    <>
      <Section title="Weekly volume" action={<Typography variant="body2" color="text.secondary">kg lifted</Typography>}>
        <Bars data={vols} labels={labels} fmt={tons} color="var(--mui-palette-secondary-main)" label="Weight lifted per week over the last 8 weeks" />
      </Section>
      <Section title="Exercise progress">
        <FormControl size="small" fullWidth>
          <InputLabel id="exsel-label">Exercise</InputLabel>
          <Select labelId="exsel-label" label="Exercise" value={sel} onChange={e => setUi({exSel: e.target.value})}>
            {ids.map(id => <MenuItem key={id} value={id}>{exInfo(id).n}</MenuItem>)}
          </Select>
        </FormControl>
        <TrendChart series={[{id: 'e1rm', pts, area: true, marks: true, color: 'var(--mui-palette-secondary-main)'}]} height={200} label={'Estimated one-rep max for ' + exInfo(sel).n} />
        <Row3>
          <Stat color="secondary" label="Heaviest" value={heavy ? num(heavy.kg) : '\u2013'} unit={heavy ? 'kg' : ''} sub={heavy ? '\u00d7 ' + heavy.reps + ' reps' : ''} />
          <Stat color="secondary" label="Est. 1RM" value={best1 ? f1(best1) : '\u2013'} unit={best1 ? 'kg' : ''} sub="best so far" />
          <Stat color="secondary" label="Sessions" value={String(pts.length)} />
        </Row3>
        <Hint>The line is your estimated one-rep max: what a single all-out rep would be, worked out from your sets.</Hint>
      </Section>
      <Section title="History">
        <List disablePadding>
          {ws.slice().reverse().slice(0, all ? 200 : 5).map(w => {
            const open = openId === w.id;
            return (
              <React.Fragment key={w.id}>
                <ListItemButton onClick={() => setOpenId(open ? null : w.id)} aria-expanded={open} sx={{px: 0.5}}>
                  <ListItemText primary={w.name} secondary={dLong(w.t)} slotProps={{primary: {sx: {fontWeight: 600}}}} />
                  <Typography variant="body2" color="text.secondary" sx={{...numSx, whiteSpace: 'nowrap'}}>{plural(w.sets.length, 'set')} · {Math.round(volume(w)).toLocaleString()} kg</Typography>
                </ListItemButton>
                <Collapse in={open} unmountOnExit>
                  <Stack spacing={0.75} sx={{px: 0.5, pb: 1.5}}>
                    {[...new Set(w.sets.map(s => s.ex))].map(id => (
                      <Stack key={id} direction="row" spacing={2} sx={{justifyContent: 'space-between'}}>
                        <Typography variant="body2">{exInfo(id).n}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{...numSx, textAlign: 'right'}}>{w.sets.filter(s => s.ex === id).map(s => num(s.kg) + '\u00d7' + s.reps).join('  ')}</Typography>
                      </Stack>
                    ))}
                    <Box><Button size="small" color="error" onClick={() => { setOpenId(null); deleteWorkout(w.id); }}>Delete this workout</Button></Box>
                  </Stack>
                </Collapse>
                <Divider component="li" />
              </React.Fragment>
            );
          })}
        </List>
        {ws.length > 5 && <Button size="small" onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'Show all ' + ws.length}</Button>}
      </Section>
    </>
  );
}

// Text field that saves when you leave it.
function BlurField({value, onCommit, label, ...rest}){
  const [text, setText] = useState(value);
  useEffect(() => { setText(value); }, [value]);
  return <TextField label={label} value={text} onChange={e => setText(e.target.value)} onBlur={() => { const v = text.trim(); if (v && v !== value) onCommit(v); else setText(value); }} {...rest} />;
}
// Whole-number field that saves each valid change.
function IntField({value, onCommit, label}){
  const [text, setText] = useState(String(value));
  useEffect(() => { setText(String(value)); }, [value]);
  return <TextField label={label} value={text} slotProps={{htmlInput: {inputMode: 'numeric', 'aria-label': label}}}
    onChange={e => { setText(e.target.value); const v = Math.round(+e.target.value); if (v > 0) onCommit(v); }} onBlur={() => setText(String(value))} />;
}

function PlanList(){
  const cur = planOf(prof());
  return (
    <>
      <Section title="Your plans">
        <List disablePadding>
          {S.programs.map(pl => (
            <ListItemButton key={pl.id} onClick={() => { setView({planId: pl.id, planDay: 0}); window.scrollTo(0, 0); }} sx={{px: 0.5}}>
              <ListItemText primary={pl.name} secondary={plural(pl.days.length, 'day') + ' \u00b7 ' + plural(pl.days.reduce((s, d) => s + d.items.length, 0), 'exercise')} slotProps={{primary: {sx: {fontWeight: 600}}}} />
              {pl.id === cur.id && <Chip size="small" color="secondary" label="In use" sx={{mr: 1}} />}
              <ChevronRightIcon color="action" />
            </ListItemButton>
          ))}
        </List>
        <Button variant="outlined" startIcon={<AddIcon />} onClick={() => newPlan()}>New plan</Button>
      </Section>
      <Typography variant="caption" color="text.secondary" align="center">Open a plan to change exercises, sets, reps and rest times.</Typography>
    </>
  );
}

function PlanEditor({pl}){
  const p = prof(), inUse = planOf(p).id === pl.id, d = clamp(S.view.planDay || 0, 0, Math.max(0, pl.days.length - 1)), day = pl.days[d];
  const builtin = BUILTIN.some(b => b.id === pl.id);
  const setField = (it, f, v) => {
    it[f] = clamp(v, 1, f === 'rest' ? 600 : f === 'sets' ? 10 : 50);
    if (f === 'lo' && it.hi < it.lo) it.hi = it.lo;
    if (f === 'hi' && it.hi < it.lo) it.lo = it.hi;
    touchPlan(pl);
  };
  return (
    <>
      <Box><Button startIcon={<ArrowBackIcon />} onClick={() => setView({planId: null})}>All plans</Button></Box>
      <Section>
        <BlurField label="Plan name" value={pl.name} onCommit={v => { pl.name = v; touchPlan(pl); }} slotProps={{htmlInput: {maxLength: 40}}} />
        {pl.src && <Typography variant="body2" color="text.secondary">Routine from <Link href={pl.src.url} target="_blank" rel="noopener">{pl.src.name}</Link>. Sets and reps as published; change anything you like.</Typography>}
        <Stack direction="row" spacing={1} useFlexGap sx={{flexWrap: 'wrap', alignItems: 'center'}}>
          {inUse ? <Chip color="secondary" label={'In use by ' + p.name} /> : <Button variant="contained" color="secondary" size="small" onClick={() => usePlan(pl.id)}>Use this plan</Button>}
          <Button size="small" onClick={() => dupPlan(pl)}>Duplicate</Button>
          {builtin ? <Button size="small" onClick={() => resetPlan(pl)}>Reset to original</Button> : <Button size="small" color="error" onClick={() => deletePlan(pl)}>Delete</Button>}
        </Stack>
      </Section>
      <Stack direction="row" spacing={1} useFlexGap sx={{flexWrap: 'wrap'}}>
        {pl.days.map((x, i) => <Chip key={i} label={x.name} color={i === d ? 'primary' : 'default'} variant={i === d ? 'filled' : 'outlined'} onClick={() => setView({planDay: i})} aria-pressed={i === d} />)}
        <Chip icon={<AddIcon />} label="Day" variant="outlined" onClick={() => { pl.days.push({name: 'Day ' + String.fromCharCode(65 + pl.days.length), items: []}); touchPlan(pl); setView({planDay: pl.days.length - 1}); }} />
      </Stack>
      {day && <Section>
        <BlurField label="Day name" value={day.name} onCommit={v => { day.name = v; touchPlan(pl); }} slotProps={{htmlInput: {maxLength: 30}}} />
        {day.items.length === 0 && <Hint>No exercises on this day yet.</Hint>}
        {day.items.map((it, i) => (
          <Box key={i + it.ex} sx={{border: 1, borderColor: 'divider', borderRadius: 3, p: 1.5}}>
            <Stack direction="row" spacing={0.5} sx={{alignItems: 'center', mb: 1.5}}>
              <Button onClick={() => showExercise(it.ex)} sx={{flex: 1, justifyContent: 'flex-start', textAlign: 'left', color: 'text.primary', fontWeight: 700, px: 0.5}}>{exInfo(it.ex).n}</Button>
              {i > 0 && <IconButton aria-label={'Move ' + exInfo(it.ex).n + ' up'} onClick={() => { [day.items[i - 1], day.items[i]] = [day.items[i], day.items[i - 1]]; touchPlan(pl); }}><ArrowUpwardIcon /></IconButton>}
              <Button size="small" onClick={() => openSheet({type: 'picker', onPick: id => { it.ex = id; touchPlan(pl); closeSheet(); }})}>Swap</Button>
              <IconButton aria-label={'Remove ' + exInfo(it.ex).n} onClick={() => { day.items.splice(i, 1); touchPlan(pl); }}><CloseIcon /></IconButton>
            </Stack>
            <Box sx={{display: 'grid', gridTemplateColumns: S.ui.restTimer ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)', gap: 1}}>
              <IntField label="Sets" value={it.sets} onCommit={v => setField(it, 'sets', v)} />
              <IntField label="From" value={it.lo} onCommit={v => setField(it, 'lo', v)} />
              <IntField label="To" value={it.hi} onCommit={v => setField(it, 'hi', v)} />
              {S.ui.restTimer && <IntField label="Rest s" value={it.rest} onCommit={v => setField(it, 'rest', v)} />}
            </Box>
          </Box>
        ))}
        <Stack direction="row" spacing={1} useFlexGap sx={{flexWrap: 'wrap'}}>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => openSheet({type: 'picker', onPick: id => { day.items.push(newItem(id)); touchPlan(pl); closeSheet(); }})}>Add exercise</Button>
          {pl.days.length > 1 && <Button color="error" onClick={() => { pl.days.splice(d, 1); touchPlan(pl); setView({planDay: 0}); }}>Remove this day</Button>}
        </Stack>
      </Section>}
    </>
  );
}

export default function Train(){
  useStore();
  const sub = S.ui.tsub, pl = S.view.planId && S.programs.find(x => x.id === S.view.planId);
  return (
    <>
      <Seg label="Training section" value={sub} options={[['workout', 'Workout'], ['progress', 'Progress'], ['plans', 'Plans']]}
        onChange={v => { if (v !== 'plans') setView({planId: null}); setUi({tsub: v}); }} />
      {sub === 'progress' ? <ProgressTab /> : sub === 'plans' ? (pl ? <PlanEditor pl={pl} /> : <PlanList />) : <WorkoutTab />}
    </>
  );
}
