import { cube3x3x3 } from "cubing/puzzles";
import { Alg } from "cubing/alg";
import { PLL, OLL } from "./data_ll.mjs";

const kp = await cube3x3x3.kpuzzle();
const solved = kp.defaultPattern();
const moved = (alg, orbit) => {
  const d = solved.applyAlg(alg).patternData[orbit];
  return d.pieces.map((p, i) => p !== i || d.orientation[i] !== 0);
};
const U_E = moved("U", "EDGES"), U_C = moved("U", "CORNERS");
const R_E = moved("R", "EDGES"), R_C = moved("R", "CORNERS");
const F_E = moved("F", "EDGES"), F_C = moved("F", "CORNERS");
export const FR_E = U_E.map((u, i) => !u && R_E[i] && F_E[i]);
export const FR_C = U_C.map((u, i) => !u && R_C[i] && F_C[i]);
const ROTS = ["", "x", "x2", "x'", "y", "y2", "y'", "z", "z'", "z2"];
const ALLROT = [];
for (const a of ["", "x", "x2", "x'", "z", "z'"]) for (const b of ["", "y", "y2", "y'"]) ALLROT.push((a + " " + b).trim());

export function normalize(pat) {
  for (const r of ALLROT) {
    const p = r ? pat.applyAlg(r) : pat;
    const c = p.patternData.CENTERS.pieces;
    if (c.every((x, i) => x === i)) return { p, rot: r };
  }
  throw new Error("no rot");
}
export function afterAlg(alg) { return normalize(solved.applyAlg(alg)); }

function nonUSolved(p, except = { E: [], C: [] }) {
  const e = p.patternData.EDGES, c = p.patternData.CORNERS;
  for (let i = 0; i < 12; i++) if (!U_E[i] && !except.E[i] && (e.pieces[i] !== i || e.orientation[i])) return false;
  for (let i = 0; i < 8; i++) if (!U_C[i] && !except.C[i] && (c.pieces[i] !== i || c.orientation[i])) return false;
  return true;
}
// LL signature: the case = inverse(alg) applied to solved
function caseOf(alg) { return normalize(solved.applyAlg(new Alg(alg).invert())).p; }
function orientSig(p) {
  const e = p.patternData.EDGES, c = p.patternData.CORNERS;
  const ue = [...U_E.keys()].filter(i => U_E[i]), uc = [...U_C.keys()].filter(i => U_C[i]);
  return { eo: ue.map(i => e.orientation[i]), co: uc.map(i => c.orientation[i]), ue, uc };
}
const AUF = ["", "U", "U2", "U'"];
function canonOLL(alg) {
  const sigs = [];
  for (const a of AUF) { const p = normalize(caseOf(alg).applyAlg(a || "U4")).p; const s = orientSig(p); sigs.push(s.eo.join("") + "|" + s.co.join("")); }
  return sigs.sort()[0];
}
function permSig(p) {
  const e = p.patternData.EDGES, c = p.patternData.CORNERS;
  return e.pieces.join(",") + "/" + c.pieces.join(",");
}
function canonPLL(alg) {
  const sigs = [];
  for (const a of AUF) for (const b of AUF) {
    // conjugate-free: pre and post AUF
    const p = normalize(solved.applyAlg(new Alg(`${a} ${new Alg(alg).invert().toString()} ${b}`.trim()))).p;
    sigs.push(permSig(p));
  }
  return sigs.sort()[0];
}

let bad = 0;
const seenP = new Map();
for (const x of PLL) for (const a of [x.alg, ...x.alts]) {
  const { p, rot } = afterAlg(a);
  const e = p.patternData.EDGES, c = p.patternData.CORNERS;
  const okF2L = nonUSolved(p);
  const okOri = e.orientation.every(o => o === 0) && c.orientation.every(o => o === 0);
  const s = canonPLL(a);
  const isMain = a === x.alg;
  if (!okF2L || !okOri) { bad++; console.log("PLL BAD", x.id, a, { okF2L, okOri }); }
  if (rot) console.log("PLL rot-needed", x.id, a, "->", rot);
  if (isMain) { if (seenP.has(s)) console.log("PLL DUP", x.id, seenP.get(s)); seenP.set(s, x.id); }
  else if (seenP.get(s) !== x.id) console.log("PLL alt mismatch", x.id, a);
}
console.log("PLL distinct", seenP.size);
const seenO = new Map();
for (const x of OLL) {
  const { p, rot } = afterAlg(x.alg);
  const okF2L = nonUSolved(p);
  if (!okF2L) { bad++; console.log("OLL BAD", x.n, x.alg); continue; }
  if (rot) console.log("OLL rot-needed", x.n, rot);
  const s = canonOLL(x.alg);
  if (seenO.has(s)) console.log("OLL DUP", x.n, seenO.get(s));
  seenO.set(s, x.n);
}
console.log("OLL distinct", seenO.size, "bad", bad);
