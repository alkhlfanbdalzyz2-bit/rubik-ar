// SVG case diagrams built from a facelet string (cubejs order: U R F D L B).
import Cube from "cubejs";

// Learning sets: yellow on top, green in front.
export const LEARN = { U: "#FFD21F", D: "#F7F9FB", F: "#12A150", B: "#1F5FD6", R: "#FF6A13", L: "#D7263D" };
// Timer / solver: WCA orientation, white on top, green in front.
export const WCA = { U: "#F7F9FB", D: "#FFD21F", F: "#12A150", B: "#1F5FD6", R: "#D7263D", L: "#FF6A13" };
const GREY = "#9AA3AE";
const BODY = "#151a21";

const off = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 };
const at = (f, face, i) => f[off[face] + i - 1];

// facelet indices of each corner/edge position (Kociemba order)
const CF = [[8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11], [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51]];
const EF = [[5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25], [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14]];

/** Apply a random/explicit pre-AUF to a case state. */
export function withAUF(s, auf) {
  if (!auf) return s;
  const c = new Cube();
  c.cp = [...s.cp]; c.co = [...s.co]; c.ep = [...s.ep]; c.eo = [...s.eo];
  if (s.center) c.center = [...s.center];
  c.move(auf);
  return { f: c.asString(), cp: [...c.cp], co: [...c.co], ep: [...c.ep], eo: [...c.eo] };
}

function sq(x, y, w, fill, r = 2.2) {
  return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${w.toFixed(2)}" rx="${r}" fill="${fill}"/>`;
}
function bar(x, y, w, h, fill) {
  return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="1.6" fill="${fill}"/>`;
}

/** Top-view last-layer diagram. mode: 'oll' | 'eo' | 'pll' */
export function llSVG(s, mode = "pll", scheme = LEARN) {
  const f = s.f;
  const corner = new Set([1, 3, 7, 9]);
  const col = (face, i, isCorner) => {
    const c = at(f, face, i);
    if (mode === "pll") return scheme[c];
    if (mode === "eo" && isCorner) return GREY;
    return c === "U" ? scheme.U : GREY;
  };
  const u = 20, g = 2, o = 16; // sticker, gap, offset for side strips
  let out = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" direction="ltr" class="cd">`;
  out += `<rect x="${o - 2}" y="${o - 2}" width="${3 * u + 2 * g + 4 + 4}" height="${3 * u + 2 * g + 4 + 4}" rx="6" fill="${BODY}"/>`;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const i = r * 3 + c + 1;
    out += sq(o + 2 + c * (u + g), o + 2 + r * (u + g), u, col("U", i, corner.has(i)));
  }
  const L = o + 2, T = o + 2, S = u + g, th = 8;
  const top = ["B", 3, 2, 1], right = ["R", 3, 2, 1], bottom = ["F", 1, 2, 3], left = ["L", 1, 2, 3];
  for (let k = 0; k < 3; k++) {
    const isC = k !== 1;
    out += bar(L + k * S + 1, T - th - 5, u - 2, th, col(top[0], top[k + 1], isC));
    out += bar(L + k * S + 1, T + 3 * S + 3, u - 2, th, col(bottom[0], bottom[k + 1], isC));
    out += bar(L - th - 5, T + k * S + 1, th, u - 2, col(left[0], left[k + 1], isC));
    out += bar(L + 3 * S + 3, T + k * S + 1, th, u - 2, col(right[0], right[k + 1], isC));
  }
  return out + "</svg>";
}

/** Isometric U/F/R view for F2L: last-layer pieces greyed out. */
export function isoSVG(s, scheme = LEARN, greyLL = true) {
  const f = s.f;
  const grey = new Set();
  if (greyLL) {
    s.cp.forEach((p, i) => { if (p < 4) CF[i].forEach((x) => grey.add(x)); });
    s.ep.forEach((p, i) => { if (p < 4) EF[i].forEach((x) => grey.add(x)); });
  }
  const k = 15, cx = 50, cy = 12;
  const P = (x, y, z) => [cx + (x - z) * k * 0.866, cy + (x + z) * k * 0.5 + (3 - y) * k];
  const poly = (pts, fill) => `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ")}" fill="${fill}" stroke="${BODY}" stroke-width="1.6" stroke-linejoin="round"/>`;
  const fc = (idx) => (grey.has(idx) ? GREY : scheme[f[idx]]);
  const ins = 0.09;
  let out = `<svg viewBox="0 0 100 104" xmlns="http://www.w3.org/2000/svg" direction="ltr" class="cd">`;
  out += poly([P(0, 3, 0), P(3, 3, 0), P(3, 3, 3), P(3, 0, 3), P(0, 0, 3), P(0, 3, 3)], BODY);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const a = ins, b = 1 - ins;
    out += poly([P(c + a, 3, r + a), P(c + b, 3, r + a), P(c + b, 3, r + b), P(c + a, 3, r + b)], fc(off.U + r * 3 + c));
    out += poly([P(c + a, 3 - r - a, 3), P(c + b, 3 - r - a, 3), P(c + b, 3 - r - b, 3), P(c + a, 3 - r - b, 3)], fc(off.F + r * 3 + c));
    out += poly([P(3, 3 - r - a, 3 - c - a), P(3, 3 - r - a, 3 - c - b), P(3, 3 - r - b, 3 - c - b), P(3, 3 - r - b, 3 - c - a)], fc(off.R + r * 3 + c));
  }
  return out + "</svg>";
}

/** Flat net (cross layout) — used by the timer scramble preview. */
export function netSVG(f, scheme = WCA) {
  const u = 7, g = 0.8, F = 3 * u + 2 * g + 2;
  const pos = { U: [1, 0], L: [0, 1], F: [1, 1], R: [2, 1], B: [3, 1], D: [1, 2] };
  let out = `<svg viewBox="0 0 ${4 * F + 6} ${3 * F + 4}" xmlns="http://www.w3.org/2000/svg" direction="ltr" class="net">`;
  for (const face of "ULFRBD") {
    const [px, py] = pos[face];
    const x0 = 2 + px * (F + 0.6), y0 = 2 + py * (F + 0.6);
    out += `<rect x="${x0}" y="${y0}" width="${F}" height="${F}" rx="1.5" fill="${BODY}"/>`;
    for (let i = 0; i < 9; i++) {
      const r = Math.floor(i / 3), c = i % 3;
      out += sq(x0 + 1 + c * (u + g), y0 + 1 + r * (u + g), u, scheme[f[off[face] + i]], 1);
    }
  }
  return out + "</svg>";
}

export function diagram(item, auf = "") {
  const s = withAUF(item.s, auf);
  if (item.id.startsWith("f2l") || item.view === "iso") return isoSVG(s);
  const mode = item.view || (item.id.startsWith("oll") ? "oll" : item.id.startsWith("b-") ? "iso" : "pll");
  if (mode === "iso") return isoSVG(s, LEARN, false);
  return llSVG(s, mode);
}

/**
 * Picture of the cube after beginner step n (1..7).
 * Pieces not solved yet are grey. Steps 1–2 are drawn white-side-up so the cross/layer is visible.
 * Piece ids (Kociemba): corners 0–3 / edges 0–3 = yellow layer, corners 4–7 / edges 4–7 = white layer, edges 8–11 = middle.
 */
export function stageSVG(n) {
  const c = new Cube();
  if (n === 6) c.co = [1, 2, 1, 2, 0, 0, 0, 0]; // corners in place, still twisted
  const show = (kind, piece, color) => {
    if (kind === "c") {
      if (piece >= 4) return n >= 2;
      return n >= 6;
    }
    if (piece >= 8) return n >= 3;
    if (piece >= 4) return true;
    if (n >= 5) return true;
    if (n === 4) return color === "U"; // yellow cross: only the yellow side of the edge
    return false;
  };
  const f0 = c.asString();
  const vis = new Array(54).fill(false);
  [4, 13, 22, 31, 40, 49].forEach((k) => (vis[k] = true));
  c.cp.forEach((p, i) => CF[i].forEach((k) => (vis[k] = show("c", p, f0[k]))));
  c.ep.forEach((p, i) => EF[i].forEach((k) => (vis[k] = show("e", p, f0[k]))));
  let f = f0.split("").map((ch, k) => (vis[k] ? ch : "."));
  if (n <= 2) {
    // view with white on top (z2): rebuild facelets through a rotated cube carrying marks
    const map = rotMapZ2();
    f = map.map((src) => f[src]);
  }
  return isoFacelets(f.join(""));
}
// After a z2 rotation, which original facelet lands on each position (from sticker geometry).
function rotMapZ2() {
  const out = [];
  const FACES = "URFDLB";
  const pos = (k) => { const face = FACES[Math.floor(k / 9)], i = k % 9, r = Math.floor(i / 3), c = i % 3;
    if (face === "U") return [c - 1, 1, r - 1, 0, 1, 0];
    if (face === "R") return [1, 1 - r, 1 - c, 1, 0, 0];
    if (face === "F") return [c - 1, 1 - r, 1, 0, 0, 1];
    if (face === "D") return [c - 1, -1, 1 - r, 0, -1, 0];
    if (face === "L") return [-1, 1 - r, c - 1, -1, 0, 0];
    return [1 - c, 1 - r, -1, 0, 0, -1]; };
  // z2: (x,y,z) -> (-x,-y,z)
  const key = (p) => p.join(",");
  const where = {};
  for (let k = 0; k < 54; k++) where[key(pos(k))] = k;
  for (let k = 0; k < 54; k++) { const p = pos(k); out[where[key([-p[0], -p[1], p[2], -p[3], -p[4], p[5]])]] = k; }
  return out;
}
function isoFacelets(f) {
  const k = 15, cx = 50, cy = 12;
  const P = (x, y, z) => [cx + (x - z) * k * 0.866, cy + (x + z) * k * 0.5 + (3 - y) * k];
  const poly = (pts, fill) => `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ")}" fill="${fill}" stroke="${BODY}" stroke-width="1.6" stroke-linejoin="round"/>`;
  const col = (ch) => (ch === "." ? GREY : LEARN[ch]);
  const a = 0.09, b = 0.91;
  let out = `<svg viewBox="0 0 100 104" xmlns="http://www.w3.org/2000/svg" direction="ltr" class="cd">`;
  out += poly([P(0, 3, 0), P(3, 3, 0), P(3, 3, 3), P(3, 0, 3), P(0, 0, 3), P(0, 3, 3)], BODY);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    out += poly([P(c + a, 3, r + a), P(c + b, 3, r + a), P(c + b, 3, r + b), P(c + a, 3, r + b)], col(f[off.U + r * 3 + c]));
    out += poly([P(c + a, 3 - r - a, 3), P(c + b, 3 - r - a, 3), P(c + b, 3 - r - b, 3), P(c + a, 3 - r - b, 3)], col(f[off.F + r * 3 + c]));
    out += poly([P(3, 3 - r - a, 3 - c - a), P(3, 3 - r - a, 3 - c - b), P(3, 3 - r - b, 3 - c - b), P(3, 3 - r - b, 3 - c - a)], col(f[off.R + r * 3 + c]));
  }
  return out + "</svg>";
}
