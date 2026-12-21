// Smoke-free: the optional shared extra. Savings, cravings, recovery and its setup.
import React, { useEffect, useRef, useState } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, Link, List, ListItem, ListItemIcon, ListItemText, Stack, TextField, Typography, useMediaQuery } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBackRounded';
import CheckCircleIcon from '@mui/icons-material/CheckCircleRounded';
import CircleIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreRounded';
import { S, useStore, toast, setUi, setView } from '../lib/store.js';
import { RECOVERY, quitState, saveQuit, logCraving } from '../lib/quit.js';
import { DAY, euro, dShort, dYear, toNum, plural } from '../lib/util.js';
import { Section, Row3, Stat, Progress, Bars, Hint } from './bits.jsx';
import { numSx } from '../theme.js';

const isoDay = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

function SetupForm(){
  const q = S.shared.quit || {};
  const [f, setF] = useState({date: q.start ? isoDay(q.start) : '', perDay: q.perDay || 30, cigs: q.cigs || '', potName: q.potName || '', potAmount: q.potAmount || ''});
  const set = k => e => setF({...f, [k]: e.target.value});
  const save = () => {
    const start = new Date(f.date + 'T00:00').getTime(), perDay = toNum(f.perDay);
    if (!f.date || !isFinite(start)){ toast('Pick the date you became smoke-free.'); return; }
    if (!(perDay > 0)){ toast('Fill in an amount saved per day.'); return; }
    saveQuit({start, perDay, cigs: toNum(f.cigs) || null, potName: f.potName.trim(), potAmount: toNum(f.potAmount) || null});
    setUi({quitOn: true}); toast('Savings counter saved for both of you.');
  };
  return (
    <Stack spacing={2}>
      <TextField label="Smoke-free since" type="date" value={f.date} onChange={set('date')} slotProps={{inputLabel: {shrink: true}}} />
      <TextField label="Saved per day (€)" value={f.perDay} onChange={set('perDay')} slotProps={{htmlInput: {inputMode: 'decimal'}}} />
      <TextField label="Cigarettes a day before, both together (optional)" value={f.cigs} onChange={set('cigs')} slotProps={{htmlInput: {inputMode: 'numeric'}}} />
      <Stack direction="row" spacing={1.5}>
        <TextField label="Saving for (optional)" value={f.potName} onChange={set('potName')} slotProps={{htmlInput: {maxLength: 30}}} />
        <TextField label="It costs (€)" value={f.potAmount} onChange={set('potAmount')} slotProps={{htmlInput: {inputMode: 'decimal'}}} />
      </Stack>
      <Button variant="contained" onClick={save}>Save</Button>
    </Stack>
  );
}

function Savings({st}){
  const q = st.q, whole = Math.floor(st.days), name = q.potName || 'Savings pot';
  return (
    <Section title="Savings" action={<Typography variant="body2" color="text.secondary">Shared</Typography>}>
      <Box>
        <Typography variant="h2" component="div" sx={{...numSx, color: 'success.main'}}>{euro(st.total)}</Typography>
        <Typography variant="body2" color="text.secondary" sx={numSx}>
          {plural(whole, 'day')} smoke-free together · {euro(q.perDay)} a day{st.cigs != null ? ' · ' + st.cigs.toLocaleString() + ' cigarettes not smoked' : ''}
        </Typography>
      </Box>
      {st.pot > 0 && <Stack spacing={0.75}>
        <Stack direction="row" spacing={1} sx={{...numSx, justifyContent: 'space-between'}}>
          <Typography variant="body2">{name}: {euro(Math.min(st.total, st.pot))} of {euro(st.pot)}</Typography>
          <Typography variant="body2" color="text.secondary">{st.total >= st.pot ? 'Paid for' : 'full on ' + dYear(st.potAt)}</Typography>
        </Stack>
        <Progress value={st.total / st.pot * 100} label={Math.round(Math.min(100, st.total / st.pot * 100)) + ' percent of ' + name} />
      </Stack>}
      <Row3>
        <Stat label="a week" value={euro(q.perDay * 7)} color="success" />
        <Stat label="a month" value={euro(q.perDay * 365 / 12)} color="success" />
        <Stat label="a year" value={euro(q.perDay * 365)} color="success" />
      </Row3>
      <Stack spacing={0.75}>
        <Stack direction="row" spacing={1} sx={{...numSx, justifyContent: 'space-between'}}>
          <Typography variant="body2">Next: {euro(st.next)}</Typography>
          <Typography variant="body2" color="text.secondary">on {dYear(st.nextAt)}</Typography>
        </Stack>
        <Progress value={st.nextPct} color="success" label={Math.round(st.nextPct) + ' percent of the way to ' + euro(st.next)} />
      </Stack>
    </Section>
  );
}

const BREATH_MS = 180000;
function Cravings(){
  const [end, setEnd] = useState(0), [, force] = useState(0);
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const endRef = useRef(0);
  useEffect(() => {
    if (!end) return;
    endRef.current = end;
    const i = setInterval(() => {
      if (Date.now() >= endRef.current){ clearInterval(i); setEnd(0); toast('Three minutes done. Craving counted.'); }
      else force(x => x + 1);
    }, 250);
    return () => clearInterval(i);
  }, [end]);
  const start = () => { logCraving(); setEnd(Date.now() + BREATH_MS); };
  const stop = () => { setEnd(0); toast('Stopped. The craving is still counted.'); };
  const left = Math.max(0, end - Date.now()), sec = Math.floor((BREATH_MS - left) / 1000), inn = sec % 10 < 4, l = Math.ceil(left / 1000);

  const cs = S.shared.cravings || [], now = Date.now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const t0 = d0.getTime(), today = cs.filter(c => c.t >= t0).length, week = cs.filter(c => c.t >= now - 7 * DAY).length;
  const counts = [], labels = [];
  for (let i = 13; i >= 0; i--){
    const a = t0 - i * DAY; counts.push(cs.filter(c => c.t >= a && c.t < a + DAY).length);
    labels.push(i === 13 ? dShort(a) : i === 0 ? 'Today' : '\u200b'.repeat(i));   // unique but invisible labels for the days in between
  }
  return (
    <Section title="Cravings">
      {!end
        ? <Button variant="outlined" size="large" color="info" onClick={start}>Craving? Breathe for 3 minutes</Button>
        : <Stack direction="row" spacing={2.5} aria-live="polite" sx={{alignItems: 'center'}}>
            <Box aria-hidden sx={t => ({width: 84, height: 84, flex: 'none', borderRadius: '50%', border: '2px solid ' + t.vars.palette.info.main,
              bgcolor: `color-mix(in srgb, ${t.vars.palette.info.main} 28%, ${t.vars.palette.background.paper})`,
              transform: still ? 'none' : inn ? 'scale(1)' : 'scale(0.6)', transition: still ? 'none' : `transform ${inn ? 4 : 6}s ease-in-out`})} />
            <Stack spacing={0.25} sx={{flex: 1}}>
              <Typography variant="h3" component="div">{inn ? 'Breathe in' : 'Breathe out'}</Typography>
              <Typography variant="body2" color="text.secondary" sx={numSx}>{Math.floor(l / 60)}:{String(l % 60).padStart(2, '0')} left</Typography>
              <Box><Button onClick={stop} sx={{ml: -1}}>Stop</Button></Box>
            </Stack>
          </Stack>}
      {cs.length > 0 && <Bars data={counts} labels={labels} color="var(--mui-palette-info-main)" height={130} label="Cravings per day over the last 14 days" />}
      {cs.length
        ? <Typography variant="body2" color="text.secondary" sx={numSx}>Cravings: {today} today · {week} in the last 7 days · {cs.length} in total</Typography>
        : <Hint>Tap the button when a craving hits. Each one is counted here.</Hint>}
    </Section>
  );
}

function Recovery({st}){
  const [allStages, setAllStages] = useState(false);
  let next = '';
  if (st.recNext){
    const d = (st.recNext[0] - st.elapsed) / DAY;
    next = ', next in ' + (d >= 1 ? plural(Math.ceil(d), 'day') : Math.max(1, Math.ceil(d * 24)) + ' h');
  }
  return (
    <Section title="Body recovery">
      <Typography variant="body2" sx={numSx}>{st.recDone} of {RECOVERY.length} stages{next}</Typography>
      <List disablePadding>
        {RECOVERY.map((r, i) => {
          if (!allStages && (i < st.recDone - 1 || i > st.recDone)) return null;
          const done = i < st.recDone;
          return (
            <ListItem key={r[1]} disableGutters divider={i < RECOVERY.length - 1} sx={{alignItems: 'flex-start'}}>
              <ListItemIcon sx={{minWidth: 36, mt: 0.5}}>{done ? <CheckCircleIcon color="success" titleAccess="Reached" /> : <CircleIcon color="disabled" titleAccess="Not yet" />}</ListItemIcon>
              <ListItemText primary={r[1]} secondary={r[2]} slotProps={{primary: {sx: {fontWeight: 600, color: done ? 'text.primary' : 'text.secondary'}}}} />
            </ListItem>
          );
        })}
      </List>
      <Button size="small" onClick={() => setAllStages(!allStages)} sx={{alignSelf: 'flex-start'}}>{allStages ? 'Show fewer stages' : 'Show all 8 stages'}</Button>
      <Typography variant="caption" color="text.secondary">
        General timeline from the NHS, not a measurement of you. <Link href="https://www.nhs.uk/better-health/quit-smoking/" target="_blank" rel="noopener" sx={{display: 'inline-block', py: 1.5}}>NHS: quit smoking</Link>
      </Typography>
    </Section>
  );
}

export default function SmokeFree(){
  useStore();
  const st = quitState();
  return (
    <>
      <Box><Button startIcon={<ArrowBackIcon />} onClick={() => { setView({quitOpen: false}); window.scrollTo(0, 0); }} sx={{ml: -1}}>Back to today</Button></Box>
      {!st
        ? <Section title="Set it up"><Hint>Enter the day you both stopped and what smoking cost per day. Everything else follows from that.</Hint><SetupForm /></Section>
        : <>
            <Savings st={st} />
            <Cravings />
            <Recovery st={st} />
            <Accordion disableGutters elevation={0} sx={t => ({border: '1px solid ' + t.vars.palette.divider, borderRadius: '24px !important', '&:before': {display: 'none'}})}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{minHeight: 56, px: 2.5}}><Typography sx={{fontWeight: 600}}>Change dates, amounts or what you save for</Typography></AccordionSummary>
              <AccordionDetails sx={{px: 2.5, pb: 2.5}}><SetupForm /></AccordionDetails>
            </Accordion>
          </>}
    </>
  );
}
