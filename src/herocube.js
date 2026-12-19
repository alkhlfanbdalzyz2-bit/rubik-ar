// Lightweight CSS-3D cube for the home hero: solid full colours, no WebGL.
// The model is a facelet string (cubejs); each move animates one layer, then snaps.
import Cube from "cubejs";
import { LEARN } from "./cube2d.js";
import { tokens } from "./player.js";

const OFF = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 };
// facelet -> [x, y, z, side]   (x right, y up, z front)
const FMAP = [];
for (const face of "URFDLB") for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
  let p;
  if (face === "U") p = [c - 1, 1, r - 1];
  if (face === "R") p = [1, 1 - r, 1 - c];
  if (face === "F") p = [c - 1, 1 - r, 1];
  if (face === "D") p = [c - 1, -1, 1 - r];
  if (face === "L") p = [-1, 1 - r, c - 1];
  if (face === "B") p = [1 - c, 1 - r, -1];
  FMAP[OFF[face] + r * 3 + c] = [...p, face];
}
// move -> axis, layer filter, CSS angle for a quarter turn
const AX = {
  R: ["X", (x) => x === 1, 90], L: ["X", (x) => x === -1, -90], M: ["X", (x) => x === 0, -90], r: ["X", (x) => x >= 0, 90], l: ["X", (x) => x <= 0, -90], x: ["X", () => true, 90],
  U: ["Y", (y) => y === 1, -90], D: ["Y", (y) => y === -1, 90], E: ["Y", (y) => y === 0, 90], u: ["Y", (y) => y >= 0, -90], d: ["Y", (y) => y <= 0, 90], y: ["Y", () => true, -90],
  F: ["Z", (z) => z === 1, 90], B: ["Z", (z) => z === -1, -90], S: ["Z", (z) => z === 0, 90], f: ["Z", (z) => z >= 0, 90], b: ["Z", (z) => z <= 0, -90], z: ["Z", () => true, 90],
};
const SIDE = { U: "rotateX(90deg)", D: "rotateX(-90deg)", F: "", B: "rotateY(180deg)", R: "rotateY(90deg)", L: "rotateY(-90deg)" };

export function mountHeroCube(el, alg, { onMove, loop = true, speed = 420 } = {}) {
  const S = 1; // unit in CSS vars
  el.classList.add("hc");
  el.innerHTML = `<div class="hc-scene"><div class="hc-cube"></div></div>`;
  const cubeEl = el.querySelector(".hc-cube");
  const cubies = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const d = document.createElement("div");
    d.className = "hc-cubie";
    d.dataset.pos = `${x},${y},${z}`;
    d._p = [x, y, z];
    d.style.transform = base(x, y, z);
    d.innerHTML = Object.entries(SIDE).map(([f, t]) => `<i class="hc-f hc-${f}" style="transform:${t} translateZ(calc(var(--u) * 0.5))"><b></b></i>`).join("");
    cubeEl.appendChild(d);
    cubies.push(d);
  }
  function base(x, y, z) { return `translate3d(calc(var(--u) * ${x * S}), calc(var(--u) * ${-y * S}), calc(var(--u) * ${z * S}))`; }
  const at = {};
  cubies.forEach((c) => (at[c.dataset.pos] = c));
  function paint(f) {
    for (let k = 0; k < 54; k++) {
      const [x, y, z, side] = FMAP[k];
      const st = at[`${x},${y},${z}`].querySelector(`.hc-${side} b`);
      st.style.background = LEARN[f[k]];
    }
  }
  const toks = tokens(alg);
  const inv = toks.slice().reverse().map((m) => (m.endsWith("'") ? m.slice(0, -1) : m.endsWith("2") ? m : m + "'")).join(" ");
  let cube, i = 0, alive = true, timer = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function reset() { cube = new Cube(); cube.move(inv); paint(cube.asString()); i = 0; onMove && onMove(-1); }
  function step() {
    if (!alive) return;
    if (i >= toks.length) { onMove && onMove(toks.length); if (loop) timer = setTimeout(() => { reset(); timer = setTimeout(step, 900); }, 1800); return; }
    const m = toks[i];
    const [ax, sel, q] = AX[m[0]];
    const amt = m.endsWith("2") ? 2 : m.endsWith("'") ? -1 : 1;
    const ang = q * amt;
    const idx = ax === "X" ? 0 : ax === "Y" ? 1 : 2;
    const layer = cubies.filter((c) => sel(c._p[idx]));
    onMove && onMove(i);
    const dur = reduce ? 0 : speed * (amt === 2 ? 1.5 : 1);
    layer.forEach((c) => { c.style.transition = `transform ${dur}ms cubic-bezier(.45,.05,.3,1)`; c.style.transform = `rotate${ax}(${ang}deg) ${base(...c._p)}`; });
    timer = setTimeout(() => {
      cube.move(m);
      layer.forEach((c) => { c.style.transition = "none"; c.style.transform = base(...c._p); });
      paint(cube.asString());
      i++;
      timer = setTimeout(step, reduce ? 500 : 120);
    }, dur + 20);
  }
  reset();
  timer = setTimeout(step, 900);
  return { stop() { alive = false; clearTimeout(timer); } };
}
