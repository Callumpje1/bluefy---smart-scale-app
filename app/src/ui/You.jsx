// The You tab: profile, extras, storage and sync, backup, scale tools.
import React, { useEffect, useState } from 'react';
import { useColorScheme } from '@mui/material/styles';
import { Alert, Box, Button, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material';
import { S, useStore, prof, mine, saveData, toast, setUi, setView, setSync, sync } from '../lib/store.js';
import { quitOn } from '../lib/quit.js';
import { csv, importCsv, fullJson } from '../lib/backup.js';
import { plural, toNum } from '../lib/util.js';
import { Section, Hint } from './bits.jsx';
import { numSx } from '../theme.js';

async function copy(text, ok){
  try{ await navigator.clipboard.writeText(text); toast(ok); }
  catch(e){ toast('Copying was blocked by the browser.'); }
}
const formOf = p => ({name: p.name || '', h: p.h || '', by: p.by || '', sex: p.sex || '', goal: p.goal || ''});

function DarkSwitch(){
  const {mode, setMode} = useColorScheme();
  return <Box><FormControlLabel sx={{minHeight: 44}} control={<Switch checked={mode === 'dark'} onChange={e => setMode(e.target.checked ? 'dark' : 'light')} />} label="Dark mode" /></Box>;
}
function Profile(){
  const p = prof();
  const [f, setF] = useState(formOf(p));
  useEffect(() => { setF(formOf(prof())); }, [S.active]);
  const set = k => e => setF({...f, [k]: e.target.value});
  const save = () => {
    const goal = toNum(f.goal) || null;
    p.name = f.name.trim() || p.name; p.h = toNum(f.h) || null; p.by = toNum(f.by) || null; p.sex = f.sex; p.u = Date.now();
    if (goal !== (p.goal || null)){ const l = mine(); p.goalStart = l.length ? l[l.length - 1].kg : null; p.goalAt = Date.now(); }   // progress counts from the day the goal was set
    p.goal = goal;
    saveData(); toast('Profile saved.');
  };
  return (
    <Section title="Profile">
      <TextField label="Name" value={f.name} onChange={set('name')} slotProps={{htmlInput: {maxLength: 20}}} />
      <Stack direction="row" spacing={1.5}>
        <TextField label="Height (cm)" value={f.h} onChange={set('h')} slotProps={{htmlInput: {inputMode: 'numeric'}}} />
        <TextField label="Birth year" value={f.by} onChange={set('by')} slotProps={{htmlInput: {inputMode: 'numeric'}}} />
      </Stack>
      <TextField select label="Sex (for body estimates)" value={f.sex} onChange={set('sex')}>
        <MenuItem value="">Not set</MenuItem><MenuItem value="f">Female</MenuItem><MenuItem value="m">Male</MenuItem>
      </TextField>
      <TextField label="Goal weight (kg, optional)" value={f.goal} onChange={set('goal')} slotProps={{htmlInput: {inputMode: 'decimal'}}} />
      <Button variant="contained" onClick={save}>Save profile</Button>
    </Section>
  );
}

function Extras(){
  const on = quitOn();
  return (
    <Section title="Extras">
      <Box>
        <FormControlLabel sx={{minHeight: 44}} control={<Switch checked={on} onChange={e => setUi({quitOn: e.target.checked})} />} label="Smoke-free savings" />
        <Hint>A shared counter for money saved, cravings and recovery. Shows as a card on Today.</Hint>
      </Box>
      {on && <Button variant="outlined" onClick={() => { setView({quitOpen: true}); window.scrollTo(0, 0); }}>Open smoke-free</Button>}
      <Box>
        <FormControlLabel sx={{minHeight: 44}} control={<Switch checked={!!S.ui.restTimer} onChange={e => setUi({restTimer: e.target.checked})} />} label="Rest timer in workouts" />
        <Hint>Counts down after each set you tick. Off means you rest on feel.</Hint>
      </Box>
      <DarkSwitch />
    </Section>
  );
}

function SyncCard(){
  const [repo, setRepo] = useState(S.syncCfg.repo || 'Callumpje1/scale-data');
  const [token, setToken] = useState(S.syncCfg.token || '');
  const on = !!(S.syncCfg.repo && S.syncCfg.token), failed = S.sync.msg.startsWith('Sync failed');
  const save = () => {
    const r = repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/$/, ''), t = token.trim();
    if (!r){ toast('The repo field is empty. Type Callumpje1/scale-data.'); return; }
    if (!/^[\w.-]+\/[\w.-]+$/.test(r)){ toast('Write the repo as owner/name, for example Callumpje1/scale-data.'); return; }
    if (!t){ toast('The token field is empty. Paste the token first.'); return; }
    setRepo(r); setSync(r, t); sync(0, true);
  };
  const status = !on ? 'Sync is off.' : S.sync.msg ? S.sync.msg + (S.sync.busy ? '\u2026' : '')
    : S.syncCfg.last ? 'Synced with ' + S.syncCfg.repo + ' at ' + new Date(S.syncCfg.last).toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit'}) + '.' : 'Sync is on, not run yet.';
  return (
    <Section title="Storage and sync">
      {S.storageOk
        ? <Typography variant="body2" sx={numSx}>{plural(S.entries.length, 'weigh-in')} and {plural(S.workouts.length, 'workout')} saved in this browser.</Typography>
        : <Alert severity="warning">This browser is not saving data. Check private mode or free space, and copy a backup now.</Alert>}
      <Hint>Without sync, your data lives only in this browser and iOS can clear it. With sync it is also kept in a private GitHub repo of yours and shared between phones.</Hint>
      <TextField label="Private repo (owner/name)" value={repo} onChange={e => setRepo(e.target.value)} slotProps={{htmlInput: {autoCapitalize: 'off', autoComplete: 'off', spellCheck: false}}} />
      <TextField label="Access token" helperText="Fine-grained token with Contents: read and write on this repo only." type="password" value={token} onChange={e => setToken(e.target.value)} slotProps={{htmlInput: {autoComplete: 'off'}}} />
      <Stack direction="row" spacing={1} useFlexGap sx={{flexWrap: 'wrap'}}>
        <Button variant="contained" onClick={save} disabled={S.sync.busy}>{S.sync.busy ? 'Syncing\u2026' : 'Save and sync now'}</Button>
        {on && <Button onClick={() => { setSync('', ''); setToken(''); }}>Turn sync off</Button>}
      </Stack>
      <Typography variant="body2" role="status" sx={{...numSx, fontWeight: 600, color: failed ? 'error.main' : 'text.primary'}}>{status}</Typography>
    </Section>
  );
}

function Backup(){
  const [text, setText] = useState('');
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv()], {type: 'text/csv'})); a.download = 'weigh-ins.csv';
    document.body.appendChild(a); a.click(); a.remove();
  };
  const imp = () => { const n = importCsv(text); if (n) setText(''); toast(n ? 'Imported ' + plural(n, 'weigh-in') + '.' : 'No new rows found. Expected: date,profile,kg'); };
  return (
    <Section title="Backup">
      <Stack direction="row" spacing={1} useFlexGap sx={{flexWrap: 'wrap'}}>
        <Button variant="outlined" onClick={() => copy(csv(), 'Weigh-ins copied as CSV.')}>Copy CSV</Button>
        <Button variant="outlined" onClick={download}>Download CSV</Button>
        <Button variant="outlined" onClick={() => copy(fullJson(), 'Everything copied as JSON.')}>Copy all as JSON</Button>
      </Stack>
      <TextField label="Paste a CSV backup to restore" multiline minRows={3} value={text} onChange={e => setText(e.target.value)} placeholder="date,profile,kg,balance_raw,impedance_raw,note" />
      <Button variant="outlined" onClick={imp} disabled={!text.trim()}>Import pasted CSV</Button>
    </Section>
  );
}

function ScaleCard(){
  const lines = S.log.slice(-200);
  return (
    <Section title="Scale">
      <TextField select label="The scale's second value is" value={S.ui.mode} onChange={e => setUi({mode: e.target.value})}>
        <MenuItem value="balance">Left/right balance</MenuItem><MenuItem value="impedance">Body resistance (impedance)</MenuItem>
      </TextField>
      <FormControlLabel sx={{minHeight: 44}} control={<Switch checked={!!S.ui.flip} onChange={e => setUi({flip: e.target.checked})} />} label="Swap left and right in balance" />
      <Box><Button variant="outlined" onClick={() => copy(S.log.join('\n') || 'empty', 'Log copied.')}>Copy log</Button></Box>
      <Box component="pre" aria-label="Bluetooth log" tabIndex={0} sx={{m: 0, p: 1.5, maxHeight: 220, overflow: 'auto', borderRadius: 3, bgcolor: 'action.hover',
        fontFamily: 'ui-monospace,"SF Mono",Menlo,monospace', fontSize: 12, lineHeight: 1.5, whiteSpace: 'pre-wrap', wordBreak: 'break-all'}}>
        {lines.length ? lines.join('\n') : 'Nothing received yet.'}
      </Box>
    </Section>
  );
}

export default function You(){
  useStore();
  return (
    <>
      <Profile />
      <Extras />
      <SyncCard />
      <Backup />
      <ScaleCard />
      <Typography variant="caption" color="text.secondary" align="center" component="p">Exercise data and images: free-exercise-db (public domain).</Typography>
    </>
  );
}
