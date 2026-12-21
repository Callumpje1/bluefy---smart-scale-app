// Small pure helpers shared by everything.
export const DAY = 864e5;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const f1 = n => (+n).toFixed(1);
export const num = n => String(Math.round(n * 100) / 100);                 // 62.5, 100, 7.25
export const signed = n => (n > 0.04 ? '+' : n < -0.04 ? '\u2212' : '') + Math.abs(n).toFixed(1);
export const dShort = t => new Date(t).toLocaleDateString(undefined, {day: 'numeric', month: 'short'});
export const dYear = t => dShort(t) + ' ' + new Date(t).getFullYear();
export const dLong = t => new Date(t).toLocaleString(undefined, {weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
export const euro = v => v.toLocaleString(undefined, {style: 'currency', currency: 'EUR', maximumFractionDigits: v >= 100 ? 0 : 2});
export const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export const dayIdx = t => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / DAY);   // local calendar day number
export const weekIdx = t => Math.floor((dayIdx(t) + 3) / 7);                                 // weeks start on Monday
export const weekStart = k => (k * 7 - 3) * DAY + 12 * 36e5;
export const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
export const byT = (a, b) => a.t - b.t || (a.id < b.id ? -1 : 1);
export const clone = o => JSON.parse(JSON.stringify(o));
export const toNum = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
