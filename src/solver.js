import Cube from "cubejs";
import { WCA } from "./cube2d.js";
import { mountPlayer } from "./player.js";
import { onLeave } from "./main.js";

const FACES = "URFDLB";
const NAMES = { U: "أبيض", R: "أحمر", F: "أخضر", D: "أصفر", L: "برتقالي", B: "أزرق" };
const CF = [[8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11], [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51]];
const EF = [[5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25], [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14]];
const CC = ["URF", "UFL", "ULB", "UBR", "DFR", "DLF", "DBL", "DRB"];
const EC = ["UR", "UF", "UL", "UB", "DR", "DF", "DL", "DB", "FR", "FL", "BL", "BR"];

/** Returns null if valid, else an Arabic explanation. f: 54 chars of URFDLB or '.' */
export function validate(f) {
  if (f.includes(".")) return "باقي مربعات ما لونتها.";
  for (const x of FACES) {
    const n = [...f].filter((c) => c === x).length;
    if (n !== 9) return `اللون ${NAMES[x]} مكرر ${n} مرات — لازم 9 بالضبط.`;
  }
  const cp = [], co = [], ep = [], eo = [];
  for (let i = 0; i < 8; i++) {
    const cols = CF[i].map((k) => f[k]);
    const o = cols.findIndex((c) => c === "U" || c === "D");
    if (o < 0) return "في زاوية ألوانها مستحيلة (ما فيها أبيض ولا أصفر).";
    const rot = [cols[o], cols[(o + 1) % 3], cols[(o + 2) % 3]].join("");
    const j = CC.indexOf(rot);
    if (j < 0) return `في زاوية ألوانها ما تنفع مع بعض (${[...cols].map((c) => NAMES[c]).join("، ")}).`;
    cp.push(j); co.push(o);
  }
  for (let i = 0; i < 12; i++) {
    const [a, b] = EF[i].map((k) => f[k]);
    let j = EC.indexOf(a + b), o = 0;
    if (j < 0) { j = EC.indexOf(b + a); o = 1; }
    if (j < 0) return `في حافة ألوانها ما تنفع مع بعض (${NAMES[a]} و${NAMES[b]}).`;
    ep.push(j); eo.push(o);
  }
  if (new Set(cp).size !== 8) return "في زاوية مكررة — راجع ألوان الزوايا.";
  if (new Set(ep).size !== 12) return "في حافة مكررة — راجع ألوان الحواف.";
  if (co.reduce((a, b) => a + b, 0) % 3) return "في زاوية ملفوفة لحالها. هذي حالة ما تنحل بالحركات — يمكن أحد لف زاوية بإيده، أو في خطأ بالتلوين.";
  if (eo.reduce((a, b) => a + b, 0) % 2) return "في حافة مقلوبة لحالها. هذي حالة ما تنحل بالحركات — لازم تطلّع القطعة وتقلبها، أو راجع التلوين.";
  const par = (p) => { let s = 0; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) s++; return s % 2; };
  if (par(cp) !== par(ep)) return "في قطعتين متبدلات ببعض. هذي حالة ما تنحل بالحركات — غالباً المكعب انفك ورجع غلط، أو في خطأ بالتلوين.";
  return null;
}

export function pageSolver(root) {
  let f = new Cube().asString().split("");
  let paint = "U";
  root.innerHTML = `<article class="solver">
    <h1>حلّال مكعبك</h1>
    <p class="lead">لوّن مكعبك هنا وخذ الحل خطوة بخطوة. أمسك مكعبك <b>والأبيض فوق والأخضر قدامك</b> — المراكز ثابتة.</p>
    <div class="palette" role="radiogroup" aria-label="اللون">${FACES.split("").map((x) => `<button role="radio" aria-checked="${x === paint}" data-c="${x}" style="--c:${WCA[x]}" aria-label="${NAMES[x]}"><i></i>${NAMES[x]}</button>`).join("")}</div>
    <div class="editor">
      <div class="ed-head"><button class="icon-btn" id="prevF" aria-label="الوجه السابق">→</button>
        <div><b id="fName"></b><small id="fHint"></small></div>
        <button class="icon-btn" id="nextF" aria-label="الوجه التالي">←</button></div>
      <div class="face-big" id="big" dir="ltr"></div>
    </div>
    <p class="muted small">اضغط أي وجه بالخريطة تحت عشان تلوّنه:</p>
    <div class="net-edit" id="net" dir="ltr"></div>
    <div class="solver-actions">
      <button class="btn" id="solve">حلّ المكعب</button>
      <button class="btn ghost" id="blank">امسح الألوان</button>
      <button class="btn ghost" id="reset">رجّعه محلول</button>
    </div>
    <details class="from-scr"><summary>عندك خلط مكتوب؟ أدخله بدل التلوين</summary>
      <div class="row"><input id="scrIn" dir="ltr" placeholder="R U R' U' F2 …" aria-label="الخلط"><button class="btn ghost" id="applyScr">طبّق</button></div></details>
    <p class="msg" id="msg" role="status"></p>
    <section id="out" hidden>
      <h2>الحل</h2>
      <div class="sol-player" id="sp"></div>
    </section>
  </article>`;
  const $ = (s) => root.querySelector(s);
  const order = { U: [1, 0], L: [0, 1], F: [1, 1], R: [2, 1], B: [3, 1], D: [1, 2] };
  const off = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 };
  const SEQ = ["F", "R", "B", "L", "U", "D"];
  const FN = { U: "الوجه الأبيض (فوق)", D: "الوجه الأصفر (تحت)", F: "الوجه الأخضر (قدام)", R: "الوجه الأحمر (يمين)", B: "الوجه الأزرق (ورا)", L: "الوجه البرتقالي (يسار)" };
  const FH = { U: "اقلب المكعب لين تشوف الأبيض، والأزرق يكون فوقه بالرسمة.", D: "اقلب المكعب لين تشوف الأصفر، والأخضر يكون فوقه بالرسمة.", F: "الأبيض فوق.", R: "الأبيض فوق.", B: "الأبيض فوق.", L: "الأبيض فوق." };
  let cur = "F";
  const col = (c) => (c === "." ? "#c8cdd3" : WCA[c]);
  function draw() {
    $("#net").innerHTML = Object.entries(order).map(([face, [x, y]]) => `<button class="nface ${face === cur ? "on" : ""}" data-face="${face}" style="grid-column:${x + 1};grid-row:${y + 1}" aria-label="${FN[face]}">${
      Array.from({ length: 9 }, (_, i) => `<i style="background:${col(f[off[face] + i])}"></i>`).join("")}</button>`).join("");
    $("#fName").textContent = FN[cur];
    $("#fHint").textContent = FH[cur];
    $("#big").innerHTML = Array.from({ length: 9 }, (_, i) => { const k = off[cur] + i; const c = f[k];
      return `<button class="stk" data-k="${k}" ${i === 4 ? "disabled" : ""} style="background:${col(c)}" aria-label="مربع ${i + 1}: ${c === "." ? "فاضي" : NAMES[c]}"></button>`; }).join("");
  }
  draw();
  const go = (d) => { cur = SEQ[(SEQ.indexOf(cur) + d + 6) % 6]; draw(); };
  $("#prevF").onclick = () => go(-1);
  $("#nextF").onclick = () => go(1);
  root.addEventListener("click", (e) => {
    const p = e.target.closest("[data-c]");
    if (p) { paint = p.dataset.c; root.querySelectorAll("[data-c]").forEach((b) => b.setAttribute("aria-checked", b === p)); }
    const nf = e.target.closest("[data-face]");
    if (nf) { cur = nf.dataset.face; draw(); }
    const s = e.target.closest(".stk");
    if (s && !s.disabled) { f[Number(s.dataset.k)] = paint; $("#msg").textContent = ""; draw(); }
  });
  $("#blank").onclick = () => { f = f.map((c, i) => (i % 9 === 4 ? c : ".")); draw(); $("#out").hidden = true; };
  $("#reset").onclick = () => { f = new Cube().asString().split(""); draw(); $("#out").hidden = true; };
  $("#applyScr").onclick = () => {
    try { const c = new Cube(); c.move($("#scrIn").value.trim().replace(/[’‘`]/g, "'")); f = c.asString().split(""); draw(); $("#msg").textContent = "تم. اضغط «حلّ المكعب»."; }
    catch { $("#msg").textContent = "في حركة مو مفهومة بالخلط. استخدم R L U D F B مع ' أو 2."; }
  };
  let worker = null;
  onLeave(() => worker && worker.terminate());
  $("#solve").onclick = () => {
    const s = f.join("");
    const err = validate(s);
    if (err) { $("#msg").textContent = err; $("#msg").className = "msg err"; return; }
    if (s === new Cube().asString()) { $("#msg").textContent = "مكعبك محلول أصلاً 👌"; $("#msg").className = "msg"; return; }
    $("#msg").className = "msg"; $("#msg").textContent = "أحسب الحل… (أول مرة تاخذ ثواني)";
    $("#solve").disabled = true;
    worker = worker || new Worker("/assets/solver-worker.js");
    worker.onmessage = (e) => {
      $("#solve").disabled = false;
      if (!e.data.ok) { $("#msg").textContent = "ما قدرت أحسب الحل. راجع الألوان وجرّب مرة ثانية."; $("#msg").className = "msg err"; return; }
      const sol = e.data.solution.trim();
      const n = sol.split(/\s+/).length;
      $("#msg").textContent = `الحل في ${n} حركة. طبّقها على مكعبك وأنت ماسكه نفس الوضعية.`;
      $("#out").hidden = false;
      mountPlayer($("#sp"), { alg: sol, anchor: "end", scheme: "wca", tempo: 0.5 });
      $("#out").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    worker.postMessage({ facelets: s });
  };
}
