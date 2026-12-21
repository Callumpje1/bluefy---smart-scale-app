// Smoke-free extra: savings and the general NHS recovery timeline.
import { S, saveData } from './store.js';
import { DAY } from './util.js';

export const RECOVERY = [
  [20 * 60e3, 'After 20 minutes', 'Pulse starts returning to normal.'],
  [8 * 36e5, 'After 8 hours', 'Oxygen levels recovering; carbon monoxide in the blood halved.'],
  [48 * 36e5, 'After 48 hours', 'Carbon monoxide flushed out; taste and smell improving.'],
  [72 * 36e5, 'After 72 hours', 'Breathing feels easier and energy goes up.'],
  [14 * DAY, 'After 2 to 12 weeks', 'Circulation improves, so blood reaches heart and muscles better.'],
  [91 * DAY, 'After 3 to 9 months', 'Coughing and wheezing ease; lung function up by as much as 10%.'],
  [365 * DAY, 'After 1 year', 'Heart attack risk about half that of a smoker.'],
  [3650 * DAY, 'After 10 years', 'Risk of dying from lung cancer about half that of a smoker.']
];
// The extra shows when it has been switched on, or was already set up before the switch existed.
export const quitOn = () => S.ui.quitOn == null ? !!(S.shared.quit && S.shared.quit.start) : S.ui.quitOn;
export function quitState(){
  const q = S.shared.quit; if (!q || !q.start || !q.perDay) return null;
  const days = Math.max(0, (Date.now() - q.start) / DAY), total = days * q.perDay;
  const steps = [100, 250, 500, 1000, 2500, 5000, 7500, 10000, 15000, 20000, 30000, 50000, 100000];
  const next = steps.find(x => x > total) || Math.ceil((total + 1) / 50000) * 50000, prev = [0].concat(steps).filter(x => x <= total).pop() || 0;
  const done = RECOVERY.filter(r => days * DAY >= r[0]).length;
  return {q, days, total, next, nextAt: q.start + next / q.perDay * DAY, nextPct: (total - prev) / (next - prev) * 100,
    cigs: q.cigs ? Math.floor(days * q.cigs) : null, pot: +q.potAmount || 0, potAt: q.potAmount ? q.start + q.potAmount / q.perDay * DAY : 0, recDone: done, recNext: RECOVERY[done], elapsed: days * DAY};
}
export function saveQuit(v){ S.shared.quit = Object.assign({}, v, {u: Date.now()}); saveData(); }
export function logCraving(){ (S.shared.cravings = S.shared.cravings || []).push({t: Date.now(), p: S.active}); saveData(); }
