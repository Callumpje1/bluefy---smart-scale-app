// Weigh-in maths: body estimates, trends, streaks, and matching a weight to a person.
import { S, prof, mine, touch, saveData, toast, bump } from './store.js';
import { DAY, clamp, uid, plural } from './util.js';

export const isMorning = t => new Date(t).getHours() < 11;
export const trendOf = list => S.ui.morning ? list.filter(e => isMorning(e.t)) : list;
export function avgAt(pts, t){ const w = pts.filter(p => p.t <= t && p.t > t - 7 * DAY); return w.length ? w.reduce((s, p) => s + p.v, 0) / w.length : null; }
export function atOrBefore(list, t){ let r = null; for (const e of list) if (e.t <= t) r = e; return r; }

// Everything derived from one weigh-in. Body values are estimates from a general formula.
export function derive(e, p){
  const d = {kg: e.kg}, ui = S.ui;
  const imp = ui.mode === 'impedance' ? (e.c ? e.c / 10 : null) : (e.z ? (e.z > 2000 ? e.z / 10 : e.z) : null);
  if (ui.mode === 'balance' && e.c){ const l = e.c / 100; if (l > 5 && l < 95) d.bal = ui.flip ? 100 - l : l; }
  const h = +p.h || 0, age = p.by ? new Date(e.t).getFullYear() - p.by : 0, fem = p.sex === 'f';
  if (h) d.bmi = e.kg / Math.pow(h / 100, 2);
  if (h && age && p.sex) d.bmr = 10 * e.kg + 6.25 * h - 5 * age + (fem ? -161 : 5);
  if (imp && h && age && p.sex){
    const lbm = (h * 9.058 / 100) * (h / 100) + e.kg * 0.32 + 12.226 - imp * 0.0068 - age * 0.0542;
    const sub = fem ? (age <= 49 ? 9.25 : 7.25) : 0.8;
    let co = 1;
    if (!fem && e.kg < 61) co = 0.98;
    else if (fem && e.kg > 60) co = 0.96 * (h > 160 ? 1.03 : 1);
    else if (fem && e.kg < 50) co = 1.02 * (h > 160 ? 1.03 : 1);
    d.fat = clamp((1 - ((lbm - sub) * co) / e.kg) * 100, 5, 75);
    const w = (100 - d.fat) * 0.7; d.water = w * (w < 50 ? 1.02 : 0.98);
    let bone = lbm * 0.05158 - (fem ? 0.245691014 : 0.18016894); bone += bone > 2.2 ? 0.1 : -0.1; d.bone = clamp(bone, 0.5, 8);
    d.muscle = e.kg - e.kg * d.fat / 100 - d.bone;
  }
  return d;
}
// kg per day over the last 28 days, from a straight line through the weigh-ins
export function pace(list){
  if (!list.length) return null;
  const end = list[list.length - 1].t, pts = list.filter(e => e.t >= end - 28 * DAY);
  if (pts.length < 4 || end - pts[0].t < 7 * DAY) return null;
  const mx = pts.reduce((s, e) => s + e.t, 0) / pts.length, my = pts.reduce((s, e) => s + e.kg, 0) / pts.length;
  let a = 0, b = 0; for (const e of pts){ a += (e.t - mx) * (e.kg - my); b += (e.t - mx) * (e.t - mx); }
  return b ? a / b * DAY : null;
}
export function streaks(days, today){
  let best = 0, run = 0, prev = null;
  for (const d of days){ run = prev != null && d === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  const set = new Set(days); let cur = 0, d = set.has(today) ? today : today - 1;
  while (set.has(d)){ cur++; d--; }
  return {best, cur};
}
// Goal progress counts from the day the goal was set.
export function goalState(p, list){
  const goal = +p.goal || 0; if (!goal || !list.length) return null;
  const pts = list.map(e => ({t: e.t, v: e.kg})), avgs = pts.map(q => avgAt(pts, q.t)), nowAvg = avgs[avgs.length - 1];
  const since = list.filter(e => e.t >= (p.goalAt || 0));
  const start = p.goalStart != null ? p.goalStart : (since[0] || list[0]).kg, now = list[list.length - 1].kg, total = start - goal;
  const pct = total === 0 ? 1 : clamp((start - now) / total, 0, 1), left = Math.abs(now - goal), dir = goal < start ? -1 : 1;
  const mineAvgs = avgs.filter((v, i) => pts[i].t >= (p.goalAt || 0)).concat(p.goalStart != null ? [] : [start]);
  const best = !mineAvgs.length ? start : dir < 0 ? Math.min(...mineAvgs) : Math.max(...mineAvgs);
  const steps = [];
  if (Math.abs(total) >= 1){
    const n = clamp(Math.round(Math.abs(total) / 2.5), 2, 6);
    for (let i = 1; i <= n; i++){ const m = start + (goal - start) * i / n; steps.push({kg: m, done: dir < 0 ? best <= m + 0.05 : best >= m - 0.05}); }
  }
  const sl = pace(list); let eta = null, toward = false;
  if (sl != null && left >= 0.05){ toward = Math.sign(goal - nowAvg) === Math.sign(sl) && Math.abs(sl) >= 0.005; if (toward) eta = Date.now() + (goal - nowAvg) / sl * DAY; }
  return {goal, start, now, pct, left, steps, next: steps.find(s => !s.done), nowAvg, sl, toward, eta};
}

/* ----- changing weigh-ins ----- */
export function addEntry(kg, t, src){
  const e = {id: uid(), t: t || Date.now(), kg: Math.round(kg * 100) / 100, p: S.active, u: Date.now()};
  if (src) e.src = src;
  S.entries.push(e); saveData(); return e;
}
export function removeEntry(id){
  const e = S.entries.find(x => x.id === id); if (!e) return;
  S.entries = S.entries.filter(x => x.id !== id); S.deleted[id] = Date.now(); saveData();
  toast('Weigh-in deleted.', 'Undo', () => { delete S.deleted[id]; touch(e); S.entries.push(e); saveData(); });
}
export function moveEntry(id, pid){
  const e = S.entries.find(x => x.id === id), to = S.profiles.find(x => x.id === pid); if (!e || !to) return;
  const from = e.p; e.p = pid; touch(e); const n = from === '?' ? rematch() : 0; saveData();
  toast('Moved to ' + to.name + '.' + (n ? ' ' + n + ' more matched.' : ''), 'Undo', () => { e.p = from; touch(e); saveData(); });
}
export function setNote(id, text){ const e = S.entries.find(x => x.id === id); if (!e) return; if (text) e.n = text; else delete e.n; touch(e); saveData(); }

/* ----- who is it? matching by weight ----- */
function refFor(pid, t, skip){
  let best = null;
  for (const e of S.entries) if (e.p === pid && e !== skip){ const g = Math.abs(e.t - t); if (!best || g < best.g) best = {kg: e.kg, g}; }
  return best;
}
// Returns a profile id only when the weight clearly fits one person and clearly not the other.
export function recognise(kg, t, skip){
  const c = S.profiles.map(p => { const r = refFor(p.id, t, skip); return r ? {id: p.id, d: Math.abs(r.kg - kg), allow: Math.min(12, 4 + 1.5 * r.g / (30 * DAY))} : null; });
  if (c.length < 2 || c.some(x => !x)) return null;
  c.sort((a, b) => a.d - b.d);
  return c[0].d <= c[0].allow && c[1].d - c[0].d >= 3 ? c[0].id : null;
}
export function rematch(){
  let changed = true, n = 0;
  while (changed){
    changed = false;
    for (const e of S.entries.filter(x => x.p === '?').sort((a, b) => b.t - a.t)){
      const id = recognise(e.kg, e.t, e); if (id){ e.p = id; touch(e); changed = true; n++; }
    }
  }
  return n;
}
export function importStored(buf){
  const now = Date.now(); let added = 0;
  for (const r of buf.sort((a, b) => b.t - a.t)){
    if (!(r.t > Date.UTC(2022, 0, 1) && r.t < now + DAY) || r.kg < 2) continue;   // the scale's clock was not set for these
    const id = 'm' + Math.round(r.t / 1000);
    if (S.deleted[id] || S.entries.some(e => e.id === id || (Math.abs(e.t - r.t) < 3 * 60000 && Math.abs(e.kg - r.kg) < 0.3))) continue;
    const e = {id, t: r.t, kg: Math.round(r.kg * 100) / 100, p: recognise(r.kg, r.t) || '?', u: now, src: 'scale'};
    if (r.c > 500 && r.c < 9500) e.c = r.c;
    S.entries.push(e); added++;
  }
  if (!added) return 0;
  rematch(); saveData();
  const open = S.entries.filter(e => e.p === '?').length;
  toast('Imported ' + plural(added, 'stored weigh-in') + ' from the scale.' + (open ? ' ' + open + ' need a name (Weight, Log).' : ''));
  return added;
}
export function dismissInbox(){
  const ids = S.entries.filter(e => e.p === '?').map(e => e.id), now = Date.now();
  S.entries = S.entries.filter(e => e.p !== '?'); for (const id of ids) S.deleted[id] = now; saveData();
  toast('Dismissed ' + plural(ids.length, 'stored weigh-in') + '.');
}
export { prof, mine, bump };
