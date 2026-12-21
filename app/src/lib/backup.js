// CSV backup of weigh-ins. Workouts and plans are covered by sync.
import { S, saveData, payload } from './store.js';

export const csv = () => 'date,profile,kg,balance_raw,impedance_raw,note\n' + payload().entries
  .map(e => [new Date(e.t).toISOString(), e.p, e.kg, e.c || '', e.z || '', (e.n || '').replace(/[,;\n]/g, ' ')].join(',')).join('\n');
export function importCsv(text){
  let n = 0;
  for (const line of text.split(/\r?\n/)){
    const [d, pid, k, c, z, n0] = line.split(/[,;\t]/), t = Date.parse(d), kg = parseFloat(k);
    if (!isFinite(t) || !(kg > 0)) continue;
    const p = S.profiles.some(x => x.id === pid) ? pid : S.active;
    if (S.entries.some(e => e.p === p && Math.abs(e.t - t) < 1000)) continue;
    const e = {id: t + '-i' + n, t, kg, p, u: Date.now()}; if (+c) e.c = +c; if (+z) e.z = +z; if (n0 && n0.trim()) e.n = n0.trim();
    S.entries.push(e); n++;
  }
  if (n) saveData();
  return n;
}
export const fullJson = () => JSON.stringify(payload(), null, 1);
