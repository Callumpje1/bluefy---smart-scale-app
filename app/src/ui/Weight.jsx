// Weight: overview, trend, body and log for the active profile.
import React, { useState } from 'react';
import { Box, Stack, Typography, Button, Alert, Chip, Switch, FormControlLabel, List, ListItem, ListItemButton, ListItemText, Collapse, TextField, IconButton, Divider } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import CheckIcon from '@mui/icons-material/CheckRounded';
import BluetoothIcon from '@mui/icons-material/BluetoothRounded';
import DeleteIcon from '@mui/icons-material/DeleteOutlineRounded';
import ShareIcon from '@mui/icons-material/IosShareRounded';
import AddIcon from '@mui/icons-material/AddRounded';
import { S, useStore, setUi, prof, other, mine, toast } from '../lib/store.js';
import { trendOf, avgAt, atOrBefore, derive, pace, streaks, goalState, addEntry, removeEntry, moveEntry, setNote, dismissInbox } from '../lib/weight.js';
import { connectScale } from '../lib/scale.js';
import { DAY, f1, signed, dShort, dYear, dLong, dayIdx, weekIdx, weekStart, plural, toNum, byT } from '../lib/util.js';
import { Section, Seg, Stat, Grid3, Row3, Progress, Delta, Spark, TrendChart, Bars, BalanceBar, CalendarGrid, Hint } from './bits.jsx';
import { numSx } from '../theme.js';

const Mini = ({label, children}) => (
  <Box sx={{bgcolor: 'action.hover', borderRadius: 3, px: 1.5, py: 1, minWidth: 0}}>
    <Typography variant="caption" color="text.secondary" component="div" noWrap>{label}</Typography>
    <Typography component="div" sx={{...numSx, fontWeight: 600}}>{children}</Typography>
  </Box>
);
const longDate = t => new Date(t).toLocaleDateString(undefined, {day: 'numeric', month: 'long', year: 'numeric'});

/* ---------- overview ---------- */
function Overview({p, list, tl}){
  const last = list[list.length - 1], tlast = tl[tl.length - 1];
  const pts = tl.map(e => ({t: e.t, v: e.kg})), recent = pts.filter(q => q.t >= Date.now() - 30 * DAY);
  const d = days => { const ref = tlast && atOrBefore(tl, tlast.t - days * DAY); return ref ? tlast.kg - ref.kg : null; };
  const inbox = S.entries.filter(e => e.p === '?').length;
  const g = goalState(p, tl), sl = pace(tl), wk = sl == null ? '' : signed(sl * 7) + ' kg a week';
  return (
    <>
      <Section>
        <Stack direction="row" spacing={1} sx={{justifyContent: 'space-between', alignItems: 'flex-start'}}>
        <Box aria-live="polite" sx={{minWidth: 0}}>
          <Typography variant="h1" component="div" sx={{...numSx, whiteSpace: 'nowrap', fontSize: 'clamp(52px, 17vw, 72px)', color: S.live != null ? 'primary.main' : 'text.primary'}}>
            {S.live != null ? f1(S.live) : last ? f1(last.kg) : '\u2013'}
            <Typography component="span" color="text.secondary" sx={{fontSize: '0.24em', fontWeight: 500, letterSpacing: 0, ml: 1}}>kg</Typography>
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{mt: 0.5}}>
            {S.stepNote || (last ? 'Last weigh-in: ' + dLong(last.t) : 'No weigh-ins for ' + p.name + ' yet. Step on the scale, then connect.')}
          </Typography>
        </Box>
        <Button variant={S.scale.s === 'on' ? 'outlined' : 'contained'} size="small" startIcon={<BluetoothIcon />} onClick={connectScale} disabled={S.scale.s === 'busy'} aria-label={S.scale.s === 'on' ? 'Reconnect scale' : 'Connect scale'} sx={{flexShrink: 0, mt: 1}}>
          {S.scale.s === 'busy' ? 'Wait' : S.scale.s === 'on' ? 'Connected' : 'Connect'}</Button>
        </Stack>
        {g && g.left >= 0.05 && <Typography sx={{...numSx, fontWeight: 600}}>
          {f1(g.left)} kg to your goal of {f1(g.goal)}{g.sl != null && g.toward && g.eta - Date.now() <= 1095 * DAY ? ', around ' + new Date(g.eta).toLocaleDateString(undefined, {day: 'numeric', month: 'long'}) : ''}.</Typography>}
        {S.liveBal != null && <BalanceBar left={S.ui.flip ? 100 - S.liveBal : S.liveBal} />}
        {tlast && <Row3>
          <Mini label="In 7 days"><Delta v={d(7)} /></Mini>
          <Mini label="In 30 days"><Delta v={d(30)} /></Mini>
          <Mini label="Per week">{sl == null ? '\u2013' : <Delta v={sl * 7} />}</Mini>
        </Row3>}
        {recent.length > 1 && <TrendChart height={150} label="7-day average weight over the last 30 days" goal={g && Math.abs(g.goal - tlast.kg) < 6 ? g.goal : null}
          series={[{id: 'avg', pts: recent.map(q => ({t: q.t, v: avgAt(pts, q.t)})), area: true}]} />}
        {S.scale.hint && <Alert severity="info">{S.scale.hint}</Alert>}
        {inbox > 0 && <Alert severity="info" action={<Button color="inherit" size="small" onClick={() => setUi({wsub: 'log'})}>Open log</Button>}>
          {plural(inbox, 'stored weigh-in')} {inbox === 1 ? 'needs' : 'need'} a name.</Alert>}
      </Section>
      {g ? (
        <Section title="Goal">
          <Stack direction="row" sx={{...numSx, justifyContent: 'space-between', alignItems: 'baseline'}}>
            <Typography variant="body2" color="text.secondary">Start {f1(g.start)}</Typography>
            <Typography sx={{fontWeight: 700}}>{g.left < 0.05 ? 'Goal reached' : f1(g.left) + ' kg to go'}</Typography>
            <Typography variant="body2" color="text.secondary">Goal {f1(g.goal)}</Typography>
          </Stack>
          <Progress value={g.pct * 100} label={Math.round(g.pct * 100) + ' percent of the way to the goal'} />
          {g.steps.length > 0 && <Stack direction="row" useFlexGap spacing={0.75} aria-label="Milestones" sx={{flexWrap: 'wrap', alignItems: 'center'}}>
            <Typography variant="body2" color="text.secondary">Milestones</Typography>
            {g.steps.map((s, i) => s.done
              ? <Chip key={i} size="small" color="success" icon={<CheckIcon />} label={f1(s.kg)} sx={numSx} />
              : <Chip key={i} size="small" variant="outlined" color={s === g.next ? 'primary' : 'default'} label={f1(s.kg)} sx={numSx} />)}
          </Stack>}
          {g.next && <Typography variant="body2" sx={numSx}>Next milestone: {f1(g.next.kg)} kg, {f1(Math.abs(g.nowAvg - g.next.kg))} kg away on your weekly average.</Typography>}
          {g.sl != null && g.left >= 0.05 && <Typography variant="body2" sx={numSx}>
            {!g.toward ? 'At the current pace (' + wk + ') the goal is not getting closer.'
              : g.eta - Date.now() > 1095 * DAY ? 'At this pace (' + wk + ') the goal is more than three years away.'
              : 'At this pace (' + wk + ') you reach the goal around ' + longDate(g.eta) + '.'}
          </Typography>}
        </Section>
      ) : !p.goal && (
        <Hint>{sl != null ? 'Pace over the last 4 weeks: ' + wk + '. ' : ''}Set a goal under You to see milestones and a forecast.</Hint>
      )}
    </>
  );
}

/* ---------- trend ---------- */
function Trend({p, tl}){
  const theme = useTheme(), now = Date.now(), range = S.ui.range, metric = S.ui.metric;
  const inRange = x => !range || x.t >= now - range * DAY;
  let series = [], goal = null, caption = 'The line is the 7-day average. Dots are single weigh-ins.';
  if (metric === 'both'){
    caption = 'Change in each 7-day average since the start of the period.';
    series = S.profiles.map((q, i) => {
      const all = trendOf(S.entries.filter(e => e.p === q.id).sort(byT)).map(e => ({t: e.t, v: e.kg}));
      const pts = all.filter(inRange); if (!pts.length) return null;
      const base = avgAt(all, pts[0].t);
      return {id: q.id, label: q.name, color: i ? theme.palette.secondary.main : theme.palette.primary.main, pts: pts.map(x => ({t: x.t, v: avgAt(all, x.t) - base}))};
    }).filter(Boolean);
  } else {
    const all = tl.map(e => ({t: e.t, v: derive(e, p)[metric]})).filter(x => x.v != null), pts = all.filter(inRange);
    if (pts.length) series = [{id: 'avg', pts: pts.map(x => ({t: x.t, v: avgAt(all, x.t)})), area: true},
      {id: 'raw', pts, marks: true, hideLine: true, color: theme.palette.text.disabled}];
    if (metric === 'kg' && +p.goal) goal = +p.goal;
  }
  const label = metric === 'kg' ? 'Weight in kg' : metric === 'fat' ? 'Body fat in percent' : metric === 'bal' ? 'Balance, left side in percent' : 'Weight change of both profiles in kg';

  // week by week
  const sum = new Map();
  for (const e of tl){ const k = weekIdx(e.t), a = sum.get(k) || [0, 0, 1e9, 0]; a[0] += e.kg; a[1]++; a[2] = Math.min(a[2], e.kg); a[3] = Math.max(a[3], e.kg); sum.set(k, a); }
  const cur = weekIdx(now), a = sum.get(cur), b = sum.get(cur - 1), g = +p.goal || 0;
  let weekText = '';
  if (a){
    const av = a[0] / a[1];
    weekText = p.name + ', week of ' + dShort(weekStart(cur)) + ': average ' + f1(av) + ' kg' + (b ? ' (' + signed(av - b[0] / b[1]) + ' vs last week)' : '') + ', ' + plural(a[1], 'weigh-in') +
      (a[1] > 1 ? ', between ' + f1(a[2]) + ' and ' + f1(a[3]) : '') + '.' + (g ? ' ' + f1(Math.abs(av - g)) + ' kg from the goal.' : '');
  }
  const bars = [], labels = [];
  for (let k = cur - 7; k <= cur; k++){ const c = sum.get(k), d = sum.get(k - 1); bars.push(c && d ? c[0] / c[1] - d[0] / d[1] : null); labels.push(dShort(weekStart(k))); }
  const share = async () => {
    try{ if (navigator.share){ await navigator.share({text: weekText}); return; } }catch(e){ if (e && e.name === 'AbortError') return; }
    try{ await navigator.clipboard.writeText(weekText); toast('Summary copied.'); }catch(e){ toast('Copying was blocked by the browser.'); }
  };
  return (
    <>
      <Section>
        <Seg label="Chart range" value={range} onChange={v => setUi({range: v})} options={[[30, '30 d'], [90, '90 d'], [0, 'All']]} />
        <Seg label="What to chart" value={metric} onChange={v => setUi({metric: v})} options={[['kg', 'Weight'], ['fat', 'Fat'], ['bal', 'Balance'], ['both', 'Both']]} />
        <TrendChart series={series} goal={goal} label={label} fmt={metric === 'both' ? signed : f1} />
        <Hint>{caption}</Hint>
        <FormControlLabel sx={{minHeight: 44}} control={<Switch checked={!!S.ui.morning} onChange={e => setUi({morning: e.target.checked})} />} label="Mornings only (before 11:00)" />
      </Section>
      <Section title="Week by week">
        <Typography sx={numSx}>{weekText || 'No weigh-ins this week yet.'}</Typography>
        {bars.some(v => v != null)
          ? <Bars data={bars} labels={labels} fmt={signed} height={160} label="Change in average weight compared with the week before, last 8 weeks" />
          : <Hint>Bars show up once there are weigh-ins in two weeks in a row.</Hint>}
        <Hint>Bars show the change in average weight compared with the week before.</Hint>
        {weekText && <Button variant="outlined" startIcon={<ShareIcon />} onClick={share} sx={{alignSelf: 'flex-start'}}>Share this week</Button>}
      </Section>
    </>
  );
}

/* ---------- body ---------- */
const BMI_SEGS = [[14, 'info'], [26, 'success'], [20, 'warning'], [40, 'secondary']];
function Body({p, list}){
  const ds = list.map(e => derive(e, p)), d = ds[ds.length - 1] || {};
  const hist = k => ds.filter(x => x[k] != null).map(x => x[k]);
  const tiles = [['bmi', 'BMI', '', f1, 'primary'], ['fat', 'Body fat', '%', f1, 'warning'], ['water', 'Body water', '%', f1, 'info'],
    ['muscle', 'Muscle', 'kg', f1, 'success'], ['bone', 'Bone', 'kg', f1, 'secondary'], ['bmr', 'Resting burn', 'kcal', v => String(Math.round(v)), 'secondary']];
  const ready = p.h && p.by && p.sex, fk = d.fat != null ? d.kg * d.fat / 100 : 0, pc = x => (x / d.kg * 100).toFixed(1) + '%';
  const legend = (color, text) => <Stack direction="row" spacing={0.75} sx={{alignItems: 'center'}}><Box sx={{width: 10, height: 10, borderRadius: '50%', bgcolor: color}} /><Typography variant="body2" sx={numSx}>{text}</Typography></Stack>;
  return (
    <Section title="Body">
      <Grid3>
        {tiles.map(([k, label, unit, fmt, color]) => (
          <Stat key={k} label={label} color={color} value={d[k] != null ? fmt(d[k]) : '\u2013'} unit={d[k] != null ? unit : ''}>
            <Spark data={hist(k)} color={`var(--mui-palette-${color}-main)`} />
          </Stat>
        ))}
      </Grid3>
      {d.bmi != null && <Stack spacing={0.5}>
        <Typography variant="body2" color="text.secondary" sx={numSx}>BMI {f1(d.bmi)} on the 15 to 40 scale</Typography>
        <Box sx={{position: 'relative', pt: 1.75}} role="img" aria-label={'BMI ' + f1(d.bmi) + ' on a scale from 15 to 40'}>
          <Box sx={{position: 'absolute', top: 0, left: Math.min(100, Math.max(0, (d.bmi - 15) / 25 * 100)) + '%', width: 0, height: 0, border: '7px solid transparent', borderTopColor: 'text.primary', transform: 'translateX(-7px)'}} />
          <Stack direction="row" spacing={0.25} sx={{height: 12, borderRadius: 999, overflow: 'hidden'}}>
            {BMI_SEGS.map(([w, c]) => <Box key={c + w} sx={{width: w + '%', bgcolor: c + '.main'}} />)}
          </Stack>
          <Stack direction="row" sx={{mt: 0.5, ...numSx}}>
            {[[14, '15'], [26, '18.5'], [20, '25'], [40, '30']].map(([w, l]) => <Typography key={l} variant="caption" color="text.secondary" sx={{width: w + '%'}}>{l}</Typography>)}
          </Stack>
        </Box>
      </Stack>}
      {d.fat != null && <Stack spacing={0.75}>
        <Typography variant="body2" color="text.secondary">What the weight is made of (estimate)</Typography>
        <Stack direction="row" sx={{height: 12, borderRadius: 999, overflow: 'hidden', bgcolor: 'action.hover'}} role="img"
          aria-label={'Muscle ' + f1(d.muscle) + ' kg, fat ' + f1(fk) + ' kg, bone ' + f1(d.bone) + ' kg'}>
          <Box sx={{width: pc(d.muscle), bgcolor: 'success.main'}} /><Box sx={{width: pc(fk), bgcolor: 'warning.main'}} /><Box sx={{width: pc(d.bone), bgcolor: 'text.disabled'}} />
        </Stack>
        <Stack direction="row" useFlexGap spacing={2} sx={{flexWrap: 'wrap'}}>
          {legend('success.main', 'Muscle ' + f1(d.muscle) + ' kg')}{legend('warning.main', 'Fat ' + f1(fk) + ' kg')}{legend('text.disabled', 'Bone ' + f1(d.bone) + ' kg')}
        </Stack>
      </Stack>}
      {d.bal != null && <Stack spacing={0.75}><Typography variant="body2" color="text.secondary">How you stood on the scale</Typography><BalanceBar left={d.bal} /></Stack>}
      <Hint>
        {!list.length ? 'Body values appear after the first weigh-in.'
          : !ready ? 'Add height, birth year and sex under You to see BMI and body estimates.'
          : d.fat == null ? 'This weigh-in has no body reading. Stand barefoot and stay on until the app says you can step off.'
          : 'Body fat, water, muscle and bone are estimates from a general formula. They will differ from Fitdays.'}
      </Hint>
    </Section>
  );
}

/* ---------- log ---------- */
function Entry({e, prev, p, o, open, onToggle}){
  const d = derive(e, p), [note, setN] = useState(e.n || '');
  const tags = [d.fat != null ? f1(d.fat) + '% fat' : '', d.bal != null ? 'L ' + Math.round(d.bal) + ' / R ' + Math.round(100 - d.bal) : '',
    e.src === 'manual' ? 'by hand' : e.src === 'scale' ? 'from scale memory' : !e.c && !e.z ? 'weight only' : '', e.n ? '\u201c' + e.n + '\u201d' : ''].filter(Boolean).join(' \u00b7 ');
  return (
    <>
      <ListItem disablePadding divider={!open}>
        <ListItemButton onClick={onToggle} aria-expanded={open} sx={{px: 0.5}}>
          <ListItemText primary={dLong(e.t)} secondary={tags || null} slotProps={{primary: {variant: 'body2', sx: numSx}, secondary: {variant: 'caption'}}} />
          <Box sx={{textAlign: 'right', pl: 1, ...numSx}}>
            <Typography sx={{fontWeight: 600}}>{f1(e.kg)} kg</Typography>
            {prev && <Typography variant="caption" color="text.secondary">{signed(e.kg - prev.kg)}</Typography>}
          </Box>
        </ListItemButton>
      </ListItem>
      <Collapse in={open} unmountOnExit>
        <Stack spacing={1} sx={{pb: 1.5, pt: 0.5}}>
          <TextField label="Note" placeholder="For example: after holiday" value={note} onChange={ev => setN(ev.target.value)} slotProps={{htmlInput: {maxLength: 60}}} />
          <Stack direction="row" useFlexGap spacing={1} sx={{flexWrap: 'wrap'}}>
            <Button variant="contained" onClick={() => { setNote(e.id, note.trim()); toast('Note saved.'); onToggle(); }}>Save note</Button>
            {o && <Button variant="outlined" onClick={() => moveEntry(e.id, o.id)}>Move to {o.name}</Button>}
            <Button color="inherit" startIcon={<DeleteIcon />} onClick={() => removeEntry(e.id)}>Delete</Button>
          </Stack>
        </Stack>
        <Divider />
      </Collapse>
    </>
  );
}
function Log({p, list}){
  const [all, setAll] = useState(false), [openId, setOpen] = useState(null), [adding, setAdding] = useState(false), [kg, setKg] = useState(''), [when, setWhen] = useState('');
  const o = other(), inbox = S.entries.filter(e => e.p === '?').sort((a, b) => b.t - a.t);
  const days = [...new Set(list.map(e => dayIdx(e.t)))].sort((a, b) => a - b), today = dayIdx(Date.now()), st = streaks(days, today);
  const add = ev => {
    ev.preventDefault(); const v = toNum(kg); if (!(v > 0)){ toast('Fill in a weight in kg first.'); return; }
    addEntry(v, when ? new Date(when).getTime() : Date.now(), 'manual'); setKg(''); setWhen(''); setAdding(false); toast('Added ' + f1(v) + ' kg for ' + p.name + '.');
  };
  // records
  let rec = null;
  if (list.length){
    const lo = list.reduce((a, e) => e.kg < a.kg ? e : a), hi = list.reduce((a, e) => e.kg > a.kg ? e : a), pts = list.map(e => ({t: e.t, v: e.kg}));
    let la = null; for (const q of pts){ const v = avgAt(pts, q.t); if (!la || v < la.v) la = {v, t: q.t}; }
    const wk = new Map(); for (const e of list){ const k = weekIdx(e.t), a = wk.get(k) || [0, 0]; a[0] += e.kg; a[1]++; wk.set(k, a); }
    let drop = null; for (const [k, a] of wk){ const b = wk.get(k - 1); if (b){ const d = a[0] / a[1] - b[0] / b[1]; if (d < 0 && (!drop || d < drop.d)) drop = {d, k}; } }
    rec = {lo, hi, la, drop};
  }
  return (
    <>
      {inbox.length > 0 && <Section title={'From the scale\u2019s memory'}>
        <Hint>{plural(inbox.length, 'stored weigh-in')} could not be matched to a person. Name one or two and similar ones follow by themselves.</Hint>
        <Stack divider={<Divider />}>
          {inbox.slice(0, 6).map(e => (
            <Stack key={e.id} direction="row" useFlexGap spacing={1} sx={{alignItems: 'center', flexWrap: 'wrap', py: 1}}>
              <Typography variant="body2" sx={{flex: '1 1 120px', ...numSx}}>{dYear(e.t)} · {f1(e.kg)} kg</Typography>
              {S.profiles.map(q => <Button key={q.id} size="small" variant="outlined" onClick={() => moveEntry(e.id, q.id)}>{q.name}</Button>)}
              <IconButton aria-label={'Dismiss the weigh-in of ' + dShort(e.t)} onClick={() => removeEntry(e.id)}><DeleteIcon /></IconButton>
            </Stack>
          ))}
        </Stack>
        <Button color="inherit" onClick={dismissInbox} sx={{alignSelf: 'flex-start'}}>Dismiss all {inbox.length}</Button>
      </Section>}
      <Section title="History" action={<Button size="small" startIcon={<AddIcon />} onClick={() => setAdding(!adding)} aria-expanded={adding}>Add by hand</Button>}>
        <Collapse in={adding} unmountOnExit>
          <Stack component="form" spacing={1.5} onSubmit={add} sx={{pb: 1}}>
            <TextField label="Weight in kg" value={kg} onChange={e => setKg(e.target.value)} slotProps={{htmlInput: {inputMode: 'decimal'}}} required />
            <TextField label="When (leave empty for now)" type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} slotProps={{inputLabel: {shrink: true}}} />
            <Button type="submit" variant="contained">Add weight</Button>
          </Stack>
        </Collapse>
        {list.length ? (
          <List disablePadding>
            {list.slice().reverse().slice(0, all ? 500 : 8).map((e, i) => (
              <Entry key={e.id + (e.n || '')} e={e} prev={list[list.length - 2 - i]} p={p} o={o} open={openId === e.id} onToggle={() => setOpen(openId === e.id ? null : e.id)} />
            ))}
          </List>
        ) : <Hint>Weigh-ins for {p.name} will show up here.</Hint>}
        {list.length > 8 && <Button color="inherit" onClick={() => setAll(!all)} sx={{alignSelf: 'flex-start'}}>{all ? 'Show fewer' : 'Show all ' + list.length}</Button>}
      </Section>
      <Section title="Calendar">
        <CalendarGrid times={list.map(e => e.t)} color={S.profiles.indexOf(p) === 0 ? 'primary' : 'secondary'} />
        <Typography variant="body2" color="text.secondary" sx={numSx}>
          {days.length ? 'Current streak: ' + plural(st.cur, 'day') + ' \u00b7 weighed on ' + days.filter(d => d > today - 30).length + ' of the last 30 days'
            : 'Each day with a weigh-in gets a coloured square.'}
        </Typography>
      </Section>
      <Section title="Records">
        {rec ? (
          <Grid3>
            <Stat label="Lowest weigh-in" color="success" value={f1(rec.lo.kg)} unit="kg" sub={dYear(rec.lo.t)} />
            <Stat label="Low 7-day avg" color="primary" value={f1(rec.la.v)} unit="kg" sub={dYear(rec.la.t)} />
            <Stat label="Highest weigh-in" color="warning" value={f1(rec.hi.kg)} unit="kg" sub={dYear(rec.hi.t)} />
            <Stat label="Best week" color="info" value={rec.drop ? signed(rec.drop.d) : '\u2013'} unit={rec.drop ? 'kg' : ''} sub={rec.drop ? 'week of ' + dShort(weekStart(rec.drop.k)) : 'needs two weeks in a row'} />
            <Stat label="Longest streak" color="secondary" value={String(st.best)} unit={st.best === 1 ? 'day' : 'days'} sub={'current: ' + st.cur} />
            <Stat label="Weigh-ins" color="secondary" value={String(list.length)} sub={'since ' + dYear(list[0].t)} />
          </Grid3>
        ) : <Hint>Records appear after the first weigh-ins.</Hint>}
      </Section>
    </>
  );
}

export default function Weight(){
  useStore();
  const p = prof(), list = mine(), tl = trendOf(list), sub = S.ui.wsub;
  return (
    <>
      <Seg label="Weight section" value={sub} onChange={v => setUi({wsub: v})} options={[['overview', 'Overview'], ['trend', 'Trend'], ['body', 'Body'], ['log', 'Log']]} />
      {sub === 'trend' ? <Trend p={p} tl={tl} /> : sub === 'body' ? <Body p={p} list={list} /> : sub === 'log' ? <Log p={p} list={list} /> : <Overview p={p} list={list} tl={tl} />}
    </>
  );
}
