// Local storage wrapper (per-browser). Everything fails soft.
const KEY = "rubik-ar:v1";
let mem = { learn: {}, times: [], games: {}, prefs: {} };
try {
  const raw = localStorage.getItem(KEY);
  if (raw) mem = { ...mem, ...JSON.parse(raw) };
} catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };

// learning status: 0 = لم أبدأ, 1 = أتعلّمها, 2 = أتقنتها
export const status = (id) => mem.learn[id] || 0;
export function setStatus(id, v) { if (v) mem.learn[id] = v; else delete mem.learn[id]; save(); }
export function countStatus(ids) {
  let a = 0, b = 0;
  for (const id of ids) { const s = status(id); if (s === 1) a++; if (s === 2) b++; }
  return { learning: a, learned: b, total: ids.length };
}

export const times = () => mem.times;
export function addTime(t) { mem.times.push(t); if (mem.times.length > 2000) mem.times.shift(); save(); }
export function updateTime(i, patch) { Object.assign(mem.times[i], patch); save(); }
export function removeTime(i) { mem.times.splice(i, 1); save(); }
export function clearTimes() { mem.times = []; save(); }

export const game = (k) => mem.games[k] || 0;
export function setGameBest(k, v) { if (v > (mem.games[k] || 0)) { mem.games[k] = v; save(); return true; } return false; }

export const pref = (k, d) => (k in mem.prefs ? mem.prefs[k] : d);
export function setPref(k, v) { mem.prefs[k] = v; save(); }
