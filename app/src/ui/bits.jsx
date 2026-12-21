// Small shared pieces built from MUI components.
import React from 'react';
import { Box, Card, CardContent, Stack, Typography, ToggleButton, ToggleButtonGroup, LinearProgress } from '@mui/material';
import { LineChart, lineClasses } from '@mui/x-charts/LineChart';
import { BarChart } from '@mui/x-charts/BarChart';
import { SparkLineChart } from '@mui/x-charts/SparkLineChart';
import { ChartsReferenceLine } from '@mui/x-charts/ChartsReferenceLine';
import { useTheme } from '@mui/material/styles';
import { f1, dShort, dayIdx } from '../lib/util.js';
import { numSx } from '../theme.js';

export function Section({title, action, children, sx}){
  return (
    <Card sx={sx}><CardContent><Stack spacing={2}>
      {(title || action) && <Stack direction="row" spacing={1} sx={{justifyContent: 'space-between', alignItems: 'center'}}>
        <Typography variant="h6" component="h2">{title}</Typography>{action}</Stack>}
      {children}
    </Stack></CardContent></Card>
  );
}
export function Seg({value, onChange, options, label}){
  return (
    <ToggleButtonGroup fullWidth exclusive size="small" color="primary" value={value} aria-label={label} onChange={(e, v) => v != null && onChange(v)}>
      {options.map(([v, l]) => <ToggleButton key={v} value={v}>{l}</ToggleButton>)}
    </ToggleButtonGroup>
  );
}
// A tinted tile with one number.
export function Stat({label, value, unit, sub, color = 'primary', children}){
  return (
    <Box sx={t => ({bgcolor: `color-mix(in srgb, ${t.vars.palette[color].main} 9%, ${t.vars.palette.background.paper})`, borderRadius: 4, p: 1.5, minWidth: 0})}>
      <Typography variant="body2" color="text.secondary" noWrap>{label}</Typography>
      <Typography variant="h3" component="div" sx={{...numSx, fontSize: 'clamp(18px, 5.6vw, 26px)', whiteSpace: 'nowrap'}}>{value}{unit && <Typography component="span" variant="body2" color="text.secondary"> {unit}</Typography>}</Typography>
      {sub && <Typography variant="caption" color="text.secondary" sx={numSx}>{sub}</Typography>}
      {children}
    </Box>
  );
}
export const Grid3 = ({children, cols = 3}) => <Box sx={{display: 'grid', gridTemplateColumns: {xs: `repeat(${Math.min(cols, 2)}, 1fr)`, sm: `repeat(${cols}, 1fr)`}, gap: 1.25}}>{children}</Box>;
export const Row3 = ({children}) => <Box sx={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1}}>{children}</Box>;
export function Progress({value, label, color = 'primary'}){
  return <LinearProgress variant="determinate" value={Math.min(100, Math.max(0, value))} color={color} aria-label={label} />;
}
export function Delta({v, unit = 'kg'}){
  if (v == null) return <Typography component="span" color="text.secondary">–</Typography>;
  const c = v < -0.04 ? 'success.main' : v > 0.04 ? 'warning.main' : 'text.primary';
  return <Typography component="span" sx={{...numSx, color: c, fontWeight: 600}}>{(v > 0.04 ? '+' : v < -0.04 ? '\u2212' : '') + Math.abs(v).toFixed(1)} {unit}</Typography>;
}
export function Spark({data, color}){
  const t = useTheme();
  if (!data || data.length < 2) return null;
  return <SparkLineChart data={data.slice(-20)} height={28} width={84} color={color || t.palette.primary.main} aria-hidden />;
}
// Time series. series: [{id, label, color, pts:[{t,v}], area, marks, hideLine}]
export function TrendChart({series, goal, fmt = f1, height = 220, label}){
  const t = useTheme();
  const xs = [...new Set(series.flatMap(s => s.pts.map(p => p.t)))].sort((a, b) => a - b);
  if (!xs.length) return <Typography color="text.secondary" variant="body2" sx={{py: 3}}>Nothing to chart for this period yet.</Typography>;
  const vals = series.flatMap(s => s.pts.map(p => p.v)).concat(goal != null ? [goal] : []);
  const pad = Math.max(0.5, (Math.max(...vals) - Math.min(...vals)) * 0.12);
  const hide = series.filter(s => s.hideLine).map(s => `& .${lineClasses.line}[data-series="${s.id}"]`).join(', ');
  return (
    <Box role="img" aria-label={label} sx={{mx: -1}}>
      <LineChart height={height} hideLegend={series.filter(s => s.label).length < 2} skipAnimation margin={{left: 0, right: 12, top: 12, bottom: 0}}
        xAxis={[{data: xs.map(x => new Date(x)), scaleType: 'time', valueFormatter: d => dShort(+d), tickNumber: 3, disableLine: true, disableTicks: true}]}
        yAxis={[{min: Math.min(...vals) - pad, max: Math.max(...vals) + pad, valueFormatter: v => fmt(v), width: 44, tickNumber: 4, disableLine: true, disableTicks: true}]}
        series={series.map(s => { const m = new Map(s.pts.map(p => [p.t, p.v])); return {id: s.id, label: s.label, color: s.color || t.palette.primary.main,
          data: xs.map(x => m.has(x) ? m.get(x) : null), connectNulls: true, area: !!s.area, showMark: !!s.marks, curve: 'monotoneX', valueFormatter: v => v == null ? '' : fmt(v)}; })}
        grid={{horizontal: true}} sx={{[`& .${lineClasses.area}`]: {fillOpacity: 0.12}, ...(hide ? {[hide]: {display: 'none'}} : {})}}>
        {goal != null && <ChartsReferenceLine y={goal} label={'Goal ' + fmt(goal)} labelAlign="end" lineStyle={{stroke: t.palette.success.main, strokeDasharray: '5 5'}} labelStyle={{fill: t.palette.success.main, fontSize: 12, fontWeight: 600}} />}
      </LineChart>
    </Box>
  );
}
export function Bars({data, labels, color, height = 150, fmt = v => String(Math.round(v)), label}){
  const t = useTheme();
  return (
    <Box role="img" aria-label={label} sx={{mx: -1}}>
      <BarChart height={height} hideLegend skipAnimation margin={{left: 0, right: 8, top: 16, bottom: 0}} borderRadius={6}
        xAxis={[{data: labels, scaleType: 'band', disableLine: true, disableTicks: true}]} yAxis={[{width: 40, tickNumber: 3, disableLine: true, disableTicks: true, valueFormatter: fmt}]}
        series={[{data, color: color || t.palette.primary.main, valueFormatter: v => v == null ? '' : fmt(v)}]} grid={{horizontal: true}} />
    </Box>
  );
}
export function BalanceBar({left}){
  return (
    <Stack spacing={0.5}>
      <Stack direction="row" sx={{...numSx, justifyContent: 'space-between'}}><Typography variant="body2">Left {f1(left)}%</Typography><Typography variant="body2">Right {f1(100 - left)}%</Typography></Stack>
      <Box sx={{position: 'relative'}} role="img" aria-label={`Left ${f1(left)} percent, right ${f1(100 - left)} percent`}>
        <LinearProgress variant="determinate" value={left} />
        <Box sx={{position: 'absolute', left: '50%', top: -3, bottom: -3, width: 2, bgcolor: 'text.primary', borderRadius: 1}} />
      </Box>
    </Stack>
  );
}
// 18 weeks of days; a filled square is a day with an entry.
export function CalendarGrid({times, color = 'primary'}){
  const set = new Set(times.map(dayIdx)), today = dayIdx(Date.now()), WEEKS = 18, C = 16, G = 3, L = 18, T = 16;
  const monday = today - (today + 3) % 7, first = monday - (WEEKS - 1) * 7, W = L + WEEKS * (C + G), H = T + 7 * (C + G);
  const cells = [], months = []; let lastMonth = -1;
  for (let w = 0; w < WEEKS; w++){
    const d0 = first + w * 7, dt = new Date((d0 + 0.5) * 864e5), x = L + w * (C + G);
    if (dt.getUTCMonth() !== lastMonth){ lastMonth = dt.getUTCMonth(); if (w < WEEKS - 1) months.push(<text key={'m' + w} x={x} y={11} fontSize="12" fill="currentColor" opacity=".6">{dt.toLocaleDateString(undefined, {month: 'short', timeZone: 'UTC'})}</text>); }
    for (let i = 0; i < 7; i++){
      const d = d0 + i; if (d > today) break;
      cells.push(<rect key={d} x={x} y={T + i * (C + G)} width={C} height={C} rx="4" fill={set.has(d) ? `var(--mui-palette-${color}-main)` : 'var(--mui-palette-action-hover)'}
        stroke={d === today ? 'currentColor' : 'none'} strokeWidth="1.5" />);
    }
  }
  return (
    <Box component="svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Days with an entry over the last ${WEEKS} weeks`} sx={{width: '100%', height: 'auto', display: 'block', color: 'text.primary'}}>
      {['M', '', 'W', '', 'F', '', 'S'].map((d, i) => d && <text key={i} x="0" y={T + i * (C + G) + 12} fontSize="12" fill="currentColor" opacity=".6">{d}</text>)}
      {months}{cells}
    </Box>
  );
}
export const Hint = ({children}) => <Typography variant="body2" color="text.secondary">{children}</Typography>;
