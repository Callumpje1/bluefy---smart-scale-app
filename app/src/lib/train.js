// Training: exercises, plans, the workout in progress, and the progression rule.
// Exercise data comes from free-exercise-db (public domain): exercises.json next to the page, images from its GitHub repo.
import { S, bump, prof, saveData, saveSession, toast, setView } from './store.js';
import { uid, num, f1, byT, clone } from './util.js';
import core from './core-exercises.json';   // the exercises the built-in plans use, so they work before the full list loads

export const IMG = (id, i) => 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/' + id + '/' + (i || 0) + '.jpg';
let EXDB = null, exLoading = null;
const exMap = new Map();
export function loadExercises(){
  if (EXDB) return Promise.resolve(EXDB);
  if (!exLoading) exLoading = fetch('exercises.json').then(r => r.json()).then(d => { EXDB = d; for (const e of d) exMap.set(e.id, e); S.exReady = true; bump(); return d; }).catch(() => { exLoading = null; return null; });
  return exLoading;
}
export const allExercises = () => EXDB || [];
export function exInfo(id){
  const own = S.shared.ex && S.shared.ex[id];
  if (exMap.has(id)) return exMap.get(id);
  if (core[id]) return Object.assign({id, ins: [], im: 2, sm: []}, core[id]);
  if (EXTRA[id]) return Object.assign({id, ins: [], im: 0, sm: []}, EXTRA[id]);
  if (own && own.n) return {id, n: own.n, eq: own.eq || 'other', pm: own.pm || [], sm: [], ins: [], im: 0};
  return {id, n: id.replace(/_/g, ' '), eq: 'other', pm: [], sm: [], ins: [], im: 0};
}
export const GROUPS = {Chest: ['chest'], Back: ['lats', 'middle back', 'lower back', 'traps'], Shoulders: ['shoulders', 'neck'], Arms: ['biceps', 'triceps', 'forearms'],
  Legs: ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'], Core: ['abdominals']};
export const groupOf = ex => Object.keys(GROUPS).find(g => GROUPS[g].includes((ex.pm || [])[0])) || 'Other';
export const EQUIP = {Machines: ['machine', 'cable'], Barbell: ['barbell', 'e-z curl bar'], Dumbbell: ['dumbbell', 'kettlebells'], Bodyweight: ['body only']};
// How much weight to add when you progress. Can be changed per exercise.
export function stepOf(id){
  const own = S.shared.ex && S.shared.ex[id]; if (own && own.inc) return own.inc;
  if (/Leg_Press|Hack_Squat|Barbell_Squat|Deadlift/.test(id)) return 5;
  const eq = exInfo(id).eq;
  return eq === 'machine' ? 5 : eq === 'dumbbell' ? 2 : 2.5;
}
export function setStep(id, inc){ S.shared.ex = S.shared.ex || {}; S.shared.ex[id] = Object.assign({}, S.shared.ex[id], {inc, u: Date.now()}); saveData(); }
export function addCustom(n, eq, pm){ const id = 'own_' + uid(); S.shared.ex = S.shared.ex || {}; S.shared.ex[id] = {n, eq: eq || 'other', pm: pm ? [pm] : [], u: Date.now()}; saveData(); return id; }

const item = (ex, sets, lo, hi, rest) => ({ex, sets, lo, hi, rest});
// The built-in plans follow published routines; `src` says where each comes from.
// Three exercises in the machine routine are not in the exercise database, so they are defined here (no photos).
const EXTRA = {
  x_Machine_Lateral_Raise: {n: 'Machine Lateral Raise', eq: 'machine', pm: ['shoulders']},
  x_Machine_Pullover: {n: 'Machine Pullover', eq: 'machine', pm: ['lats']},
  x_Machine_Glute_Kickback: {n: 'Machine Glute Kickback', eq: 'machine', pm: ['glutes']}
};
export const BUILTIN = [
  {id: 'ms-machine-ppl', name: 'Machine push, pull, legs', u: 0,
    src: {name: 'Muscle & Strength: Machine Only Workout, a 3 Day Split', url: 'https://www.muscleandstrength.com/workouts/machines-only-3-day-split'}, days: [
    {name: 'Push', items: [item('Leverage_Chest_Press', 4, 10, 10, 90), item('Leverage_Incline_Chest_Press', 3, 12, 15, 75), item('Butterfly', 3, 12, 15, 60),
      item('Leverage_Shoulder_Press', 4, 10, 10, 90), item('x_Machine_Lateral_Raise', 3, 12, 15, 60), item('Triceps_Pushdown_-_Rope_Attachment', 3, 12, 15, 60)]},
    {name: 'Pull', items: [item('Wide-Grip_Lat_Pulldown', 4, 10, 10, 90), item('Seated_Cable_Rows', 4, 10, 10, 90), item('x_Machine_Pullover', 3, 10, 12, 75),
      item('Machine_Preacher_Curls', 3, 10, 12, 60), item('Cable_Hammer_Curls_-_Rope_Attachment', 3, 10, 12, 60)]},
    {name: 'Legs', items: [item('Hack_Squat', 4, 10, 10, 90), item('Leg_Press', 4, 10, 10, 90), item('Lying_Leg_Curls', 3, 10, 12, 75),
      item('Leg_Extensions', 3, 10, 12, 75), item('x_Machine_Glute_Kickback', 3, 10, 12, 60), item('Standing_Calf_Raises', 3, 15, 15, 60)]}]},
  {id: 'wq-classic-ppl', name: 'Classic push, pull, legs (free weights)', u: 0,
    src: {name: 'Workout Quest: The Classic 3-Day PPL', url: 'https://www.workoutquestapp.com/push-pull-legs-routine'}, days: [
    {name: 'Push', items: [item('Barbell_Bench_Press_-_Medium_Grip', 4, 6, 8, 150), item('Incline_Dumbbell_Press', 3, 8, 10, 120), item('Barbell_Shoulder_Press', 3, 6, 8, 150),
      item('Side_Lateral_Raise', 3, 12, 15, 75), item('Triceps_Pushdown', 3, 10, 12, 75)]},
    {name: 'Pull', items: [item('Wide-Grip_Lat_Pulldown', 4, 6, 8, 150), item('Bent_Over_Barbell_Row', 4, 6, 8, 150), item('Seated_Cable_Rows', 3, 8, 10, 120),
      item('Face_Pull', 3, 12, 15, 75), item('Barbell_Curl', 3, 8, 10, 75)]},
    {name: 'Legs', items: [item('Barbell_Squat', 4, 6, 8, 180), item('Romanian_Deadlift', 3, 8, 10, 150), item('Leg_Press', 3, 10, 12, 120),
      item('Lying_Leg_Curls', 3, 10, 12, 90), item('Standing_Calf_Raises', 4, 12, 15, 75)]}]}
];
const RETIRED = ['machine3', 'barbell3', 'machineppl'];   // earlier home-made defaults
export function seedPlans(){
  // Drop the retired defaults unless someone edited them, and move anyone who was on one to the new default.
  S.programs = S.programs.filter(p => !(RETIRED.includes(p.id) && !p.u));
  for (const b of BUILTIN) if (!S.programs.some(p => p.id === b.id)) S.programs.push(clone(b));
  const rank = p => { const i = BUILTIN.findIndex(x => x.id === p.id); return i < 0 ? 99 : i; };
  S.programs.sort((a, b) => rank(a) - rank(b));
  for (const p of S.profiles) if (p.train && !S.programs.some(x => x.id === p.train.prog)){ p.train = {prog: BUILTIN[0].id, next: 0}; p.u = Date.now(); }
}
export function planOf(p){ const id = p.train && p.train.prog; return S.programs.find(x => x.id === id) || S.programs.find(x => x.id === BUILTIN[0].id) || S.programs[0]; }
export const nextDay = p => { const pl = planOf(p); return ((p.train && p.train.next) || 0) % Math.max(1, pl.days.length); };
export const range = it => it.lo === it.hi ? String(it.hi) : it.lo + '\u2013' + it.hi;
export const myWorkouts = () => S.workouts.filter(w => w.p === S.active).sort(byT);
export const volume = w => w.sets.reduce((s, x) => s + x.kg * x.reps, 0);
export const e1rm = s => s.kg > 0 && s.reps >= 1 && s.reps <= 12 ? s.kg * (1 + s.reps / 30) : 0;   // Epley estimate
export const dayMinutes = d => Math.round(d.items.reduce((s, it) => s + it.sets * (it.rest + 45), 0) / 60 / 5) * 5;   // rough guide, to the nearest 5 minutes

// Earlier performances of one exercise, newest first. Prefers the same day of the same plan, like for like.
export function lastPerf(ex, pid, prog, day){
  const ws = S.workouts.filter(w => w.p === pid && w.sets.some(s => s.ex === ex)).sort((a, b) => b.t - a.t);
  const same = ws.filter(w => w.prog === prog && w.day === day);
  return (same.length ? same : ws).map(w => ({t: w.t, sets: w.sets.filter(s => s.ex === ex)}));
}
// Double progression: stay at a weight until every set reaches the top of the rep range, then add weight.
export function suggest(it, pid, prog, day){
  const hist = lastPerf(it.ex, pid, prog, day), last = hist[0], inc = stepOf(it.ex);
  if (!last) return {kg: null, last: null, text: 'First time. Pick a weight you can move for ' + it.hi + ' clean reps.'};
  const topOf = h => Math.max(...h.sets.map(s => s.kg)), top = topOf(last), work = last.sets.filter(s => s.kg === top);
  const missed = h => h.sets.filter(s => s.kg === topOf(h)).some(s => s.reps < it.lo);
  if (work.length >= it.sets && work.every(s => s.reps >= it.hi)) return {kg: top + inc, last, up: true, text: 'Every set reached ' + it.hi + ' reps last time. Up ' + num(inc) + ' kg.'};
  if (missed(last) && hist[1] && missed(hist[1])) return {kg: Math.max(inc, Math.round(top * 0.9 / inc) * inc), last, text: 'Under ' + it.lo + ' reps twice in a row. 10% lighter to rebuild.'};
  return {kg: top, last, text: 'Same weight. Aim for ' + range(it) + ' reps in every set.'};
}
export function plates(kg){
  let side = (kg - 20) / 2; if (!(side > 0)) return '';
  const out = []; for (const p of [25, 20, 15, 10, 5, 2.5, 1.25]) while (side >= p - 1e-9){ out.push(num(p)); side -= p; }
  return 'Per side on a 20 kg bar: ' + out.join(' + ');
}

/* ----- the workout in progress ----- */
let audio = null;
export function armAudio(){ try{ audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); }catch(e){} }
export function beep(){ try{ const o = audio.createOscillator(), g = audio.createGain(); o.connect(g); g.connect(audio.destination); o.frequency.value = 880; g.gain.value = 0.15; o.start(); o.stop(audio.currentTime + 0.35); }catch(e){} }
export function sessionItem(it, prog, day){
  const sg = suggest(it, S.active, prog, day);
  return {ex: it.ex, lo: it.lo, hi: it.hi, rest: it.rest, tip: sg.text,
    last: sg.last ? sg.last.sets.map(s => num(s.kg) + '\u00d7' + s.reps) : [],
    sets: Array.from({length: it.sets}, (_, i) => { const l = sg.last && sg.last.sets[i]; return {kg: sg.kg, reps: l && l.kg === sg.kg ? l.reps : it.lo, done: false}; })};
}
export function startWorkout(day){
  const pl = planOf(prof()); armAudio();
  const d = day == null ? null : pl.days[day];
  S.session = {id: uid(), p: S.active, t: Date.now(), prog: d ? pl.id : '', day: d ? day : -1, name: d ? d.name : 'Free workout', cur: 0, rest: 0, restLen: 0,
    items: d ? d.items.map(it => sessionItem(it, pl.id, day)) : []};
  S.view.inWorkout = true; saveSession(); window.scrollTo(0, 0);
}
export function tickSet(i, j){
  const it = S.session.items[i], s = it.sets[j]; armAudio();
  if (!s.done && !(+s.reps > 0)){ toast('Fill in the reps for this set first.'); return; }
  s.done = !s.done; if (s.kg == null) s.kg = 0;
  if (s.done){
    if (S.ui.restTimer){ S.session.rest = Date.now() + it.rest * 1000; S.session.restLen = it.rest; }   // the rest timer is optional, off by default
    for (const later of it.sets.slice(j + 1)) if (!later.done && later.kg == null) later.kg = s.kg;   // carry the weight down
  }
  saveSession();
}
export function discardWorkout(){
  const keep = S.session; S.session = null; S.view.inWorkout = false; saveSession();
  toast('Workout discarded.', 'Undo', () => { S.session = keep; S.view.inWorkout = true; saveSession(); });
}
export function finishWorkout(){
  const ses = S.session, sets = [];
  for (const it of ses.items) for (const s of it.sets) if (s.done && s.reps > 0) sets.push({ex: it.ex, kg: +s.kg || 0, reps: +s.reps});
  if (!sets.length){ toast('No sets ticked yet. Tick a set, or discard the workout.'); return; }
  const before = S.workouts.filter(w => w.p === ses.p), prs = [];
  for (const ex of [...new Set(sets.map(s => s.ex))]){
    const old = before.flatMap(w => w.sets.filter(s => s.ex === ex)), now = sets.filter(s => s.ex === ex); if (!old.length) continue;
    const bestKg = Math.max(0, ...old.map(s => s.kg)), best1 = Math.max(0, ...old.map(e1rm)), nk = Math.max(...now.map(s => s.kg)), n1 = Math.max(...now.map(e1rm));
    if (nk > bestKg) prs.push(exInfo(ex).n + ': heaviest set, ' + num(nk) + ' kg');
    else if (n1 > best1 + 0.05) prs.push(exInfo(ex).n + ': best estimated 1RM, ' + f1(n1) + ' kg');
  }
  const w = {id: ses.id, p: ses.p, t: ses.t, end: Date.now(), prog: ses.prog, day: ses.day, name: ses.name, u: Date.now(), sets};
  S.workouts.push(w);
  const p = S.profiles.find(x => x.id === ses.p);
  if (p && ses.day >= 0){ const pl = planOf(p); p.train = {prog: pl.id, next: (ses.day + 1) % pl.days.length}; p.u = Date.now(); }
  S.session = null; S.view.inWorkout = false; S.view.daySel = null; saveSession();
  S.sheet = {type: 'summary', w, prs}; saveData();
}
export function deleteWorkout(id){
  const w = S.workouts.find(x => x.id === id); if (!w) return;
  S.workouts = S.workouts.filter(x => x !== w); S.deleted[id] = Date.now(); saveData();
  toast('Workout deleted.', 'Undo', () => { delete S.deleted[id]; w.u = Date.now(); S.workouts.push(w); saveData(); });
}
/* ----- plans ----- */
export const touchPlan = pl => { pl.u = Date.now(); saveData(); };
export function usePlan(id){ const p = prof(); p.train = {prog: id, next: 0}; p.u = Date.now(); S.view.daySel = null; saveData(); toast(p.name + ' now trains with this plan.'); }
export function newPlan(){ const pl = {id: uid(), name: 'My plan', u: Date.now(), days: [{name: 'Day A', items: []}]}; S.programs.push(pl); saveData(); setView({planId: pl.id, planDay: 0}); }
export function dupPlan(pl){ const c = clone(pl); c.id = uid(); c.name += ' (copy)'; c.u = Date.now(); S.programs.push(c); saveData(); setView({planId: c.id}); toast('Copy made. You are now editing the copy.'); }
export function deletePlan(pl){
  S.programs = S.programs.filter(x => x !== pl); S.deleted[pl.id] = Date.now(); saveData(); setView({planId: null});
  toast('Plan deleted.', 'Undo', () => { delete S.deleted[pl.id]; pl.u = Date.now(); S.programs.push(pl); saveData(); });
}
export function resetPlan(pl){ const b = BUILTIN.find(x => x.id === pl.id), old = clone(pl); Object.assign(pl, clone(b)); touchPlan(pl); toast('Plan reset.', 'Undo', () => { Object.assign(pl, old); touchPlan(pl); }); }
export const newItem = id => item(id, 3, 8, 12, 90);
