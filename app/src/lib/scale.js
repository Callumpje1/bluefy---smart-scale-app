// The scale: Bluetooth connection and the LG1178 (Fitdays) packet format.
import { S, bump, log, prof, other, mine, touch, saveData, toast, setActive } from './store.js';
import { wait, f1 } from './util.js';
import { addEntry, recognise, importStored } from './weight.js';

const SERVICES = ['ffb0', '180a', '181d', '181b', '180f', 'ffe0', 'fff0'].map(s => '0000' + s + '-0000-1000-8000-00805f9b34fb');
const short = u => { u = String(u).toLowerCase(); return /^0000[0-9a-f]{4}-0000-1000-8000-00805f9b34fb$/.test(u) ? u.slice(4, 8) : u; };
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join(' ');
let device = null, stage = '';
function setStatus(s, text, hint){ S.scale = {s, text, hint: hint == null ? S.scale.hint : hint}; bump(); }
function errText(e){
  if (e == null) return 'no details given'; if (typeof e === 'string') return e;
  const parts = [e.name, e.message].filter(Boolean); if (parts.length) return parts.join(': ');
  try{ const j = JSON.stringify(e); if (j && j !== '{}') return j; }catch(_){}
  return String(e);
}
// Manual connect. Every tap cancels whatever was going on and starts clean.
let flowId = 0, lastTap = 0;
export async function connectScale(){
  if (!navigator.bluetooth){ setStatus('off', 'No Bluetooth', 'This browser cannot use Bluetooth. Open the page in Bluefy on your iPhone. You can still add weights by hand under Weight, Log.'); return; }
  if (Date.now() - lastTap < 1200) return;
  lastTap = Date.now();
  const my = ++flowId, old = device; device = null;
  try{ if (old && old.gatt) old.gatt.disconnect(); }catch(e){}
  try{
    stage = 'picking the scale'; setStatus('busy', 'Looking for the scale', '');
    const tries = [{acceptAllDevices: true, optionalServices: SERVICES}, {filters: [{namePrefix: 'LG'}], optionalServices: SERVICES}, {acceptAllDevices: true}];
    let picked = null, lastErr = null;
    for (const opts of tries){
      const t0 = Date.now();
      try{ picked = await navigator.bluetooth.requestDevice(opts); break; }
      catch(e){ lastErr = e; const ms = Date.now() - t0; log('Device request rejected after ' + ms + ' ms: ' + errText(e)); if (ms > 1500) break; }
    }
    if (my !== flowId) return;
    if (!picked) throw lastErr;
    device = picked;
    try{ device.addEventListener('gattserverdisconnected', onDisconnect); }catch(e){}
    log('Chosen device: ' + (device.name || '(no name)'));
    setStatus('busy', 'Connecting'); stage = 'connecting to the scale';
    let server = null;
    for (let i = 0; i < 3 && !server; i++){
      try{ server = await Promise.race([picked.gatt.connect(), wait(12000).then(() => { throw new Error('the scale did not answer within 12 seconds'); })]); }
      catch(e){ lastErr = e; log('Connect attempt ' + (i + 1) + ' failed: ' + errText(e)); await wait(700); }
      if (my !== flowId) return;
    }
    if (!server) throw lastErr;
    stage = 'reading what the scale offers';
    const subs = await listen(server);
    if (my !== flowId) return;
    setStatus('on', picked.name || 'Connected', subs ? 'Connected. Step on the scale, barefoot.' : 'Connected, but the scale offers nothing to listen to. Send the log under You, Scale to Claude.');
  }catch(e){
    if (my !== flowId) return;
    const txt = errText(e); log('Error while ' + stage + ': ' + txt);
    if (stage === 'picking the scale'){ device = null; setStatus('off', 'Not connected', 'No scale found or picked. Step on the scale so its display lights up, then tap Connect right away and choose LG1178.'); }
    else setStatus('off', 'Not connected', 'Failed while ' + stage + ' (' + txt + '). Step on the scale so the display is lit and tap Connect again.');
  }
}
const heard = new WeakSet();
async function listen(server){
  let services = [];
  try{ services = await server.getPrimaryServices(); }
  catch(e){ for (const u of SERVICES){ try{ services.push(await server.getPrimaryService(u)); }catch(_){} } }
  let subs = 0;
  for (const s of services){
    let cs = []; try{ cs = await s.getCharacteristics(); }catch(e){ continue; }
    for (const c of cs){
      if (!(c.properties.notify || c.properties.indicate)) continue;
      const sid = short(s.uuid); if (sid.length > 4 && sid !== 'ffb0') continue;   // skip the firmware-update service
      if (!heard.has(c)){ c.addEventListener('characteristicvaluechanged', ev => onPacket(c.uuid, ev.target.value)); heard.add(c); }
      try{ await c.startNotifications(); subs++; log('Listening on ' + short(c.uuid)); }catch(e){ log('Subscribe ' + short(c.uuid) + ' failed: ' + errText(e)); }
    }
  }
  return subs;
}
function onDisconnect(ev){
  if (ev && ev.target && device && ev.target !== device) return;
  S.live = null; S.liveBal = null; cur = null; S.stepNote = ''; log('Disconnected');
  setStatus('off', 'Scale asleep', 'The scale went to sleep. Step on it and tap Connect to weigh again.');
}

/* 20-byte packets starting with ac; byte 18 is the type:
   d5 weight: bytes 3-5 (lowest 18 bits) = grams, byte 2 top bit = stable
   d0 second value (balance or impedance, see setting): bytes 3-4, byte 2 = 1 when final
   d6 third value: bytes 3-4, byte 2 = 1 when final
   d8 stored weigh-in from the scale's memory: bytes 3-6 = time (seconds), 8-10 = grams, 15-16 = second value
   d7 end marker */
export function parsePacket(b){
  if (b.length < 20 || b[0] !== 0xac) return null;
  const type = b[18], v = b[3] << 8 | b[4];
  if (type === 0xd5) return {type: 'weight', kg: ((b[3] << 16 | b[4] << 8 | b[5]) & 0x3ffff) / 1000, stable: !!(b[2] & 0x80)};
  if (type === 0xd0) return {type: 'second', v, final: b[2] === 1};
  if (type === 0xd6) return {type: 'third', v, final: b[2] === 1};
  if (type === 0xd8) return {type: 'stored', t: (b[3] * 16777216 + (b[4] << 16) + (b[5] << 8) + b[6]) * 1000, kg: ((b[8] << 16 | b[9] << 8 | b[10]) & 0x3ffff) / 1000, c: b[15] << 8 | b[16]};
  return {type: 'other'};
}
let cur = null;   // id of the weigh-in being measured right now
let storedBuf = [], storedTimer = null;
export function flushStored(){ clearTimeout(storedTimer); const b = storedBuf; storedBuf = []; return importStored(b); }
export function onPacket(uuid, dv){
  const b = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
  log(short(uuid) + ' ' + hex(b));
  const p = parsePacket(b); if (!p) return;
  const e = cur && S.entries.find(x => x.id === cur);
  if (p.type === 'weight'){
    if (p.kg < 5){
      if (e && !e.c && !e.z) toast('Saved the weight only. For the body reading, step on again barefoot and stay on until it says done.');
      S.live = null; S.liveBal = null; cur = null; S.stepNote = '';
    } else if (p.stable){
      S.live = null;
      if (!e || Math.abs(e.kg - p.kg) > 0.05) saveWeighIn(p.kg);
      S.stepNote = 'Weight saved. Stay on for the body reading.';
    } else {
      if (e && Math.abs(e.kg - p.kg) > 1) cur = null;
      if (!cur){ S.live = p.kg; S.stepNote = 'Weighing. Stand still.'; }
    }
  } else if (p.type === 'second'){
    if (p.final){ S.liveBal = null; if (e && p.v > 0){ e.c = p.v; touch(e); saveData(); } S.stepNote = 'Almost done.'; }
    else { if (S.ui.mode === 'balance' && p.v > 500 && p.v < 9500) S.liveBal = p.v / 100; S.stepNote = S.ui.mode === 'balance' ? 'Measuring balance. Stand still.' : 'Measuring. Stand still.'; }
  } else if (p.type === 'third'){
    if (p.final && e && p.v > 0){ e.z = p.v; touch(e); saveData(); }
    if (cur) S.stepNote = 'Done. You can step off.';
  } else if (p.type === 'stored'){ storedBuf.push(p); clearTimeout(storedTimer); storedTimer = setTimeout(flushStored, 1500); return;
  } else return;
  bump();
}
function saveWeighIn(kg){
  const rid = recognise(kg, Date.now());   // pick the person by weight when it is clear-cut
  if (rid && rid !== S.active) setActive(rid);
  const list = mine(), last = list[list.length - 1], who = prof(), o = other();
  let e;
  if (last && Date.now() - last.t < 3 * 60000){ e = last; e.kg = Math.round(kg * 100) / 100; e.t = Date.now(); delete e.c; delete e.z; touch(e); saveData(); }
  else e = addEntry(kg);
  cur = e.id;
  toast('Saved ' + f1(kg) + ' kg for ' + who.name + '.', o ? 'Move to ' + o.name : '', o ? () => { e.p = o.id; touch(e); saveData(); } : null);
}
