// All app state lives in one object, S. Change it, then call bump() so the screens redraw.
// Storage keys are unchanged from the first version of the app, so existing data keeps loading.
import { useSyncExternalStore } from 'react';
import { byT } from './util.js';

const K = k => 'scale.' + k + '.v1';
const ls = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){ S.storageOk = false; } }
};
const idb = {
  open(){ return new Promise((res, rej) => { const r = indexedDB.open('weigh-in', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async set(v){ try{ const db = await this.open(); db.transaction('kv', 'readwrite').objectStore('kv').put(v, 'data'); }catch(e){} },
  async get(){ try{ const db = await this.open(); return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get('data');
    q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); }catch(e){ return null; } }
};

export const S = {
  profiles: ls.get(K('profiles'), null) || [{id: 'callum', name: 'Callum', u: 0}, {id: 'bette', name: 'Bette', u: 0}],
  entries: ls.get(K('entries'), []),       // weigh-ins {id,t,kg,p,u,c?,z?,n?,src?}
  deleted: ls.get(K('deleted'), {}),       // id -> time deleted (weigh-ins, workouts, plans)
  shared: ls.get(K('shared'), {}),         // {quit, cravings, ex}: things both profiles share
  workouts: ls.get(K('workouts'), []),     // finished workouts {id,p,t,end,prog,day,name,u,sets:[{ex,kg,reps}]}
  programs: ls.get(K('programs'), []),     // training plans {id,name,u,days:[{name,items:[{ex,sets,lo,hi,rest}]}]}
  session: ls.get(K('session'), null),     // workout in progress (this device only)
  active: ls.get(K('active'), ''),
  syncCfg: ls.get(K('sync'), {repo: '', token: '', last: 0}),
  ui: Object.assign({tab: 'today', wsub: 'overview', tsub: 'workout', range: ls.get(K('range'), 30), metric: ls.get(K('metric'), 'kg'),
    morning: ls.get(K('morning'), false), mode: ls.get(K('mode'), 'balance'), flip: ls.get(K('flip'), false), quitOn: null, exSel: ''}, ls.get('scale.ui.v2', {})),
  // not saved:
  view: {inWorkout: false, daySel: null, planId: null, planDay: 0, quitOpen: false},
  scale: {s: 'off', text: 'Not connected', hint: ''}, live: null, liveBal: null, stepNote: '',
  sync: {busy: false, msg: ''}, log: [], toast: null, sheet: null, storageOk: true, exReady: false
};
if (!S.profiles.some(p => p.id === S.active)) S.active = S.profiles[0].id;
for (const e of S.entries){ if (!e.p) e.p = S.profiles[0].id; if (!e.u) e.u = e.t; }
if (S.ui.tab === 'home') S.ui.tab = 'today';

let version = 0;
const subs = new Set();
export function bump(){ version++; subs.forEach(f => f()); }
export const useStore = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => version);

export const prof = () => S.profiles.find(p => p.id === S.active) || S.profiles[0];
export const other = () => S.profiles.find(p => p.id !== S.active);
export const mine = () => S.entries.filter(e => e.p === S.active).sort(byT);
export const touch = e => { e.u = Date.now(); };
export function setActive(id){ S.active = id; ls.set(K('active'), id); S.view.daySel = null; bump(); }
export function setUi(patch){ Object.assign(S.ui, patch); ls.set('scale.ui.v2', S.ui); bump(); }
export function setView(patch){ Object.assign(S.view, patch); bump(); }
export function toast(text, label, fn){ S.toast = {text, label, fn, id: Date.now()}; bump(); }
export function log(s){
  const t = new Date(), ts = t.toTimeString().slice(0, 8) + '.' + String(t.getMilliseconds()).padStart(3, '0').slice(0, 1);
  S.log.push(ts + ' ' + s); if (S.log.length > 400) S.log.shift();
}

export function saveData(skipSync){
  ls.set(K('entries'), S.entries); ls.set(K('deleted'), S.deleted); ls.set(K('profiles'), S.profiles); ls.set(K('shared'), S.shared);
  ls.set(K('workouts'), S.workouts); ls.set(K('programs'), S.programs);
  idb.set({entries: S.entries, deleted: S.deleted, profiles: S.profiles, shared: S.shared, workouts: S.workouts, programs: S.programs, saved: Date.now()});
  const back = ls.get(K('entries'), null);                       // read back to be sure the write landed
  S.storageOk = Array.isArray(back) && back.length === S.entries.length;
  if (!skipSync) syncSoon();
  bump();
}
export const saveSession = () => { ls.set(K('session'), S.session); bump(); };

function mergeById(mineList, theirs){
  const m = new Map(mineList.map(x => [x.id, x]));
  for (const x of theirs || []){ const l = m.get(x.id); if (!l || (x.u || 0) > (l.u || 0)) m.set(x.id, x); }
  return [...m.values()].filter(x => !(S.deleted[x.id] >= (x.u || 0)));
}
export function mergeData(r){
  if (!r) return;
  for (const [id, t] of Object.entries(r.deleted || {})) S.deleted[id] = Math.max(S.deleted[id] || 0, t);
  S.entries = mergeById(S.entries, r.entries); S.workouts = mergeById(S.workouts, r.workouts); S.programs = mergeById(S.programs, r.programs);
  const rs = r.shared || {}, sh = S.shared;
  const rc = (sh.cravings || []).concat(rs.cravings || []);
  if (rc.length) sh.cravings = [...new Map(rc.map(c => [c.t + '|' + c.p, c])).values()].sort((a, b) => a.t - b.t);
  if (rs.quit && (!sh.quit || (rs.quit.u || 0) > (sh.quit.u || 0))) sh.quit = rs.quit;
  for (const [id, v] of Object.entries(rs.ex || {})){ sh.ex = sh.ex || {}; if (!sh.ex[id] || (v.u || 0) > (sh.ex[id].u || 0)) sh.ex[id] = v; }
  for (const p of r.profiles || []){
    const i = S.profiles.findIndex(x => x.id === p.id);
    if (i < 0) S.profiles.push(p); else if ((p.u || 0) > (S.profiles[i].u || 0)) S.profiles[i] = p;
  }
}
export const payload = () => ({v: 1, profiles: S.profiles, deleted: S.deleted, shared: S.shared,
  entries: S.entries.slice().sort(byT), workouts: S.workouts.slice().sort(byT), programs: S.programs});

/* GitHub sync: one JSON file in a private repo */
const SYNC_FILE = 'weigh-ins.json';
const b64e = s => btoa(unescape(encodeURIComponent(s)));
const b64d = s => decodeURIComponent(escape(atob(s.replace(/\s/g, ''))));
let syncTimer = null;
function syncSoon(){ if (!S.syncCfg.repo || !S.syncCfg.token) return; clearTimeout(syncTimer); syncTimer = setTimeout(sync, 1500); }
export function setSync(repo, token){ S.syncCfg = {repo, token, last: repo && token ? S.syncCfg.last : 0}; ls.set(K('sync'), S.syncCfg); S.sync.msg = ''; bump(); }
async function gh(method, body){
  const url = 'https://api.github.com/repos/' + S.syncCfg.repo + '/contents/' + SYNC_FILE + (method === 'GET' ? '?t=' + Date.now() : '');
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
  try{
    const r = await fetch(url, {method, cache: 'no-store', signal: ctl.signal, body: body ? JSON.stringify(body) : undefined,
      headers: {'Accept': 'application/vnd.github+json', 'Authorization': 'Bearer ' + S.syncCfg.token}});
    log('Sync ' + method + ' -> ' + r.status); return r;
  }catch(e){
    log('Sync ' + method + ' failed: ' + (e && (e.name + ' ' + e.message)));
    throw new Error(e && e.name === 'AbortError' ? 'GitHub did not answer within 20 seconds' : 'could not reach GitHub (' + (e && e.message || e) + ')');
  }finally{ clearTimeout(timer); }
}
async function ghWhy(r){ try{ const j = await r.json(); return j && j.message ? ' GitHub says: ' + j.message : ''; }catch(e){ return ''; } }
export async function sync(attempt, loud){
  if (!S.syncCfg.repo || !S.syncCfg.token) return;
  if (S.sync.busy){ if (loud) toast('Still syncing, one moment.'); return; }
  S.sync = {busy: true, msg: 'Syncing'}; bump();
  try{
    const r = await gh('GET'); let sha, remoteText = '';
    if (r.status === 200){
      const j = await r.json(); sha = j.sha; remoteText = b64d(j.content || '');
      const before = JSON.stringify(payload());
      try{ mergeData(JSON.parse(remoteText)); }catch(e){ throw new Error('the file in the repo is not valid JSON'); }
      if (JSON.stringify(payload()) !== before) saveData(true);
    } else if (r.status === 401 || r.status === 403){ throw new Error('GitHub refused the token (' + r.status + ').' + await ghWhy(r));
    } else if (r.status !== 404){ throw new Error('GitHub answered ' + r.status + '. Check the repo name.'); }
    const mineText = JSON.stringify(payload(), null, 1);
    if (mineText !== remoteText){
      const w = await gh('PUT', {message: 'Update weigh-ins', content: b64e(mineText), sha});
      if (w.status === 409 || w.status === 422){ S.sync.busy = false; if (!attempt) return sync(1, loud); throw new Error('the file changed while saving.' + await ghWhy(w)); }
      if (w.status === 404 || w.status === 403) throw new Error('the token cannot write to ' + S.syncCfg.repo + ' (' + w.status + '). It needs Contents: Read and write on that repo.' + await ghWhy(w));
      if (!w.ok) throw new Error('GitHub answered ' + w.status + ' while saving.' + await ghWhy(w));
    }
    S.syncCfg.last = Date.now(); ls.set(K('sync'), S.syncCfg); S.sync = {busy: false, msg: ''};
    if (loud) toast('Synced with ' + S.syncCfg.repo + '.');
  }catch(e){ S.sync = {busy: false, msg: 'Sync failed: ' + (e.message || e)}; log(S.sync.msg); if (loud) toast(S.sync.msg); }
  bump();
}
// On start: restore from the IndexedDB copy if the browser emptied localStorage, then sync.
export async function boot(){
  try{ if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); }catch(e){}
  const snap = await idb.get();
  if (snap && ((snap.entries || []).length > S.entries.length || (snap.workouts || []).length > S.workouts.length || (snap.shared && snap.shared.quit && !S.shared.quit))){ mergeData(snap); saveData(true); }
  sync();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
}
// Bottom sheets: {type:'exercise', id} | {type:'picker', onPick} | {type:'summary', w, prs}
export function openSheet(sheet){ S.sheet = sheet; bump(); }
export function closeSheet(){ S.sheet = null; bump(); }
