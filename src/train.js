import { diagram } from "./cube2d.js";
import { mountPlayer } from "./player.js";
import * as store from "./store.js";
import { SETS, ALL, fmt, algHTML, onLeave, openCase } from "./main.js";

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const AUF = ["", "U", "U2", "U'"];

export function pageTrain(root, q) {
  const tab = q.get("mode") || "trainer";
  const set = q.get("set") || store.pref("trainSet", "pll");
  root.innerHTML = `<article class="train">
    <h1>تدرّب</h1>
    <div class="overview">${Object.entries(SETS).map(([k, s]) => {
      const c = store.countStatus(s.items.map((x) => x.id));
      return `<a class="ov" href="#/${k}"><b>${s.short}</b><span dir="ltr">${c.learned} / ${c.total}</span><i style="--p:${(c.learned / c.total) * 100}%"></i></a>`; }).join("")}</div>
    <nav class="tabs" role="tablist">
      ${[["trainer", "مدرّب الخوارزميات"], ["recog", "اعرف الحالة"], ["moves", "اقرأ الحركة"]].map(([k, l]) => `<a role="tab" aria-selected="${k === tab}" href="#/train?mode=${k}&set=${set}">${l}</a>`).join("")}
    </nav>
    <section id="pane"></section></article>`;
  const pane = root.querySelector("#pane");
  if (tab === "trainer") trainer(pane, set);
  if (tab === "recog") recog(pane);
  if (tab === "moves") moves(pane);
}

/* ---- 1. trainer: random case from chosen set, solve on your real cube ---- */
function trainer(pane, setKey) {
  const only = store.pref("trainOnly", "all");
  pane.innerHTML = `<div class="tr-controls">
      <label>المجموعة <select id="set">${Object.entries(SETS).map(([k, s]) => `<option value="${k}" ${k === setKey ? "selected" : ""}>${s.short}</option>`).join("")}</select></label>
      <label>الحالات <select id="only"><option value="all">الكل</option><option value="1">اللي أتعلّمها</option><option value="2">اللي أتقنتها</option><option value="12">أتعلّمها + أتقنتها</option></select></label>
    </div>
    <div class="tr-card" id="card"></div>
    <p class="muted center">طبّق الحالة على مكعبك. المسطرة أو الضغط: يبدأ ويوقف التوقيت. بعدها شوف الخوارزمية وقيّم نفسك.</p>`;
  const $ = (s) => pane.querySelector(s);
  $("#only").value = only;
  $("#set").onchange = (e) => { store.setPref("trainSet", e.target.value); location.hash = `#/train?mode=trainer&set=${e.target.value}`; };
  $("#only").onchange = (e) => { store.setPref("trainOnly", e.target.value); next(); };
  let cur, auf, t0 = 0, running = false, raf = 0, shown = false;
  function pool() {
    const v = $("#only").value;
    const items = SETS[$("#set").value].items;
    const f = items.filter((x) => v === "all" || v.includes(String(store.status(x.id))));
    return f.length ? f : null;
  }
  function next() {
    const p = pool();
    if (!p) { $("#card").innerHTML = `<div class="empty">ما في حالات بهالتصفية. علّم على حالات من <a href="#/${$("#set").value}">المكتبة</a> بـ "أتعلّمها"، أو اختر "الكل".</div>`; return; }
    let c; do { c = rnd(p); } while (p.length > 1 && cur && c.id === cur.id);
    cur = c; auf = $("#set").value === "f2l" ? "" : rnd(AUF); shown = false; running = false;
    $("#card").innerHTML = `<div class="tr-fig">${diagram(cur, auf)}</div>
      <button class="tr-time" id="tt" dir="ltr">0.00</button>
      <div class="tr-answer" id="ans" hidden>
        <h3>${cur.name}</h3>${auf ? `<p class="muted">الحالة مدوّرة — ابدأ بـ <span class="alg" dir="ltr">${auf === "U" ? "U'" : auf === "U'" ? "U" : "U2"}</span></p>` : ""}${algHTML(cur.alg)}
        <div class="seg">${["لسه", "أتعلّمها", "أتقنتها"].map((s, k) => `<button data-st="${k}" aria-checked="${store.status(cur.id) === k}" role="radio">${s}</button>`).join("")}</div>
        <button class="btn ghost sm" data-open="${cur.id}">شوفها ثلاثي الأبعاد</button>
      </div>
      <div class="tr-act"><button class="btn ghost" id="reveal">اعرض الحل</button><button class="btn" id="nx">الحالة التالية</button></div>`;
    $("#tt").onclick = toggle;
    $("#reveal").onclick = reveal;
    $("#nx").onclick = next;
  }
  function toggle() {
    if (!running) { running = true; t0 = performance.now(); const tick = () => { if (!running) return; $("#tt").textContent = fmt(performance.now() - t0); raf = requestAnimationFrame(tick); }; tick(); $("#tt").classList.add("on"); }
    else { running = false; cancelAnimationFrame(raf); $("#tt").classList.remove("on"); reveal(); }
  }
  function reveal() { shown = true; $("#ans").hidden = false; }
  pane.addEventListener("click", (e) => {
    const s = e.target.closest("[data-st]");
    if (s && cur) { store.setStatus(cur.id, Number(s.dataset.st)); pane.querySelectorAll("[data-st]").forEach((b) => b.setAttribute("aria-checked", b === s)); }
    const o = e.target.closest("[data-open]");
    if (o) openCase(o.dataset.open, [o.dataset.open]);
  });
  const kd = (e) => {
    if (/INPUT|SELECT/.test(e.target.tagName)) return;
    if (e.code === "Space") { e.preventDefault(); if (!e.repeat) toggle(); }
    else if (e.key === "Enter") { e.preventDefault(); shown ? next() : reveal(); }
  };
  window.addEventListener("keydown", kd);
  onLeave(() => { window.removeEventListener("keydown", kd); running = false; });
  next();
}

/* ---- 2. recognition game ---- */
function recog(pane) {
  let set = store.pref("recogSet", "pll");
  let score = 0, streak = 0, round = 0, lives = 3, cur, locked = false;
  const key = () => "recog-" + set;
  pane.innerHTML = `<div class="game">
    <div class="game-top">
      <div class="chips">${[["pll", "PLL"], ["oll2", "الزوايا (4LLL)"], ["oll", "OLL"]].map(([k, l]) => `<button class="chip" data-set="${k}" aria-pressed="${k === set}">${l}</button>`).join("")}</div>
      <div class="hud"><span>النقاط <b id="sc">0</b></span><span>سلسلة <b id="sk">0</b></span><span id="lv" aria-label="المحاولات"></span><span class="muted">أفضل: <b id="best">${store.game(key())}</b></span></div>
    </div>
    <div class="q-fig" id="fig"></div>
    <div class="opts" id="opts"></div>
    <p class="msg center" id="fb" role="status"></p></div>`;
  const $ = (s) => pane.querySelector(s);
  const items = () => set === "pll" ? SETS.pll.items : set === "oll" ? SETS.oll.items : SETS["4lll"].items.filter((x) => x.id.startsWith("co-"));
  function hud() { $("#sc").textContent = score; $("#sk").textContent = streak; $("#lv").textContent = "●".repeat(lives) + "○".repeat(3 - lives); $("#best").textContent = store.game(key()); }
  function ask() {
    locked = false; round++;
    const it = items();
    cur = rnd(it);
    $("#fig").innerHTML = diagram(cur, rnd(AUF));
    const similar = it.filter((x) => x.id !== cur.id);
    const same = similar.filter((x) => x.group === cur.group);
    const opts = shuffle([cur, ...shuffle(same.length >= 3 ? same : similar).slice(0, 3)]);
    $("#opts").innerHTML = opts.map((o) => `<button class="opt" data-id="${o.id}">${o.name}</button>`).join("");
    $("#fb").textContent = "";
  }
  pane.addEventListener("click", (e) => {
    const c = e.target.closest("[data-set]");
    if (c) { set = c.dataset.set; store.setPref("recogSet", set); pane.querySelectorAll("[data-set]").forEach((b) => b.setAttribute("aria-pressed", b === c)); score = 0; streak = 0; lives = 3; hud(); ask(); return; }
    const o = e.target.closest(".opt");
    if (!o || locked) return;
    locked = true;
    const right = o.dataset.id === cur.id;
    pane.querySelectorAll(".opt").forEach((b) => b.classList.toggle("right", b.dataset.id === cur.id));
    if (right) { streak++; score += 10 + Math.min(streak - 1, 10) * 2; $("#fb").textContent = streak >= 3 ? `صح — ${streak} ورا بعض 🔥` : "صح"; }
    else { o.classList.add("wrong"); lives--; streak = 0; $("#fb").innerHTML = `هذي <b>${cur.name}</b>`; }
    const nb = store.setGameBest(key(), score);
    hud();
    if (lives <= 0) {
      $("#opts").innerHTML = `<div class="over"><b>انتهت الجولة — ${score} نقطة</b>${nb && score ? "<span>رقم قياسي جديد 🎉</span>" : ""}<button class="btn" id="again">جولة جديدة</button></div>`;
      $("#again").onclick = () => { score = 0; streak = 0; lives = 3; hud(); ask(); };
      return;
    }
    setTimeout(ask, right ? 650 : 1500);
  });
  hud(); ask();
}

/* ---- 3. read-the-move game: watch one turn, pick its name ---- */
function moves(pane) {
  const POOL = ["R", "R'", "L", "L'", "U", "U'", "D", "D'", "F", "F'", "B", "B'", "R2", "U2", "M", "M'", "r", "r'"];
  let score = 0, streak = 0, lives = 3, cur, locked = false, p;
  const key = "moves";
  pane.innerHTML = `<div class="game">
    <div class="game-top"><p class="muted">شوف الحركة، واختر اسمها. الأبيض فوق والأخضر قدام.</p>
      <div class="hud"><span>النقاط <b id="sc">0</b></span><span>سلسلة <b id="sk">0</b></span><span id="lv"></span><span class="muted">أفضل: <b id="best">${store.game(key)}</b></span></div></div>
    <div class="mv-player" id="mp"></div>
    <div class="opts" id="opts"></div>
    <p class="msg center" id="fb" role="status"></p></div>`;
  const $ = (s) => pane.querySelector(s);
  function hud() { $("#sc").textContent = score; $("#sk").textContent = streak; $("#lv").textContent = "●".repeat(lives) + "○".repeat(3 - lives); $("#best").textContent = store.game(key); }
  function ask() {
    locked = false;
    cur = rnd(POOL);
    p = mountPlayer($("#mp"), { alg: cur, anchor: "start", scheme: "wca", bar: false, controls: false, autoplay: true, autoplayDelay: 500, loop: true });
    const base = cur[0];
    const near = POOL.filter((m) => m !== cur && (m[0] === base || m.replace(/['2]/, "") === cur.replace(/['2]/, "")));
    const opts = shuffle([cur, ...shuffle(near.length >= 3 ? near : POOL.filter((m) => m !== cur)).slice(0, 3)]);
    $("#opts").innerHTML = opts.map((o) => `<button class="opt alg-opt" dir="ltr" data-m="${o}">${o}</button>`).join("");
    $("#fb").textContent = "";
  }
  pane.addEventListener("click", (e) => {
    const o = e.target.closest(".opt");
    if (!o || locked) return;
    locked = true;
    const right = o.dataset.m === cur;
    pane.querySelectorAll(".opt").forEach((b) => b.classList.toggle("right", b.dataset.m === cur));
    if (right) { streak++; score += 10 + Math.min(streak - 1, 10) * 2; $("#fb").textContent = "صح"; }
    else { o.classList.add("wrong"); lives--; streak = 0; $("#fb").innerHTML = `الحركة كانت <span class="alg" dir="ltr">${cur}</span>`; }
    store.setGameBest(key, score); hud();
    if (lives <= 0) {
      $("#opts").innerHTML = `<div class="over"><b>انتهت الجولة — ${score} نقطة</b><button class="btn" id="again">جولة جديدة</button></div>`;
      $("#again").onclick = () => { score = 0; streak = 0; lives = 3; hud(); ask(); };
      return;
    }
    setTimeout(ask, right ? 700 : 1600);
  });
  hud(); ask();
  void ALL;
}
