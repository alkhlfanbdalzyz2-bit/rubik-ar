import Cube from "cubejs";
import { randomScrambleForEvent } from "cubing/scramble";
import { netSVG } from "./cube2d.js";
import * as store from "./store.js";
import { fmt, onLeave } from "./main.js";

const val = (t) => (t.dnf ? Infinity : t.ms + (t.plus2 ? 2000 : 0));
const show = (v) => (v === Infinity ? "DNF" : v == null ? "—" : fmt(v));
export function avg(list, n) {
  if (list.length < n) return null;
  const v = list.slice(-n).map(val).sort((a, b) => a - b);
  const trim = Math.ceil(n * 0.05) || 1;
  const mid = v.slice(trim, n - trim);
  if (mid.includes(Infinity)) return Infinity;
  return mid.reduce((a, b) => a + b, 0) / mid.length;
}

export async function pageTimer(root) {
  root.innerHTML = `<div class="timer">
    <section class="scr">
      <div class="scr-row"><p class="scr-text" dir="ltr" id="scr">جاري تجهيز الخلط…</p>
        <button class="icon-btn" id="newScr" aria-label="خلط جديد" title="خلط جديد">↻</button></div>
      <div class="scr-net" id="net" aria-label="شكل المكعب بعد الخلط: الأبيض فوق والأخضر قدام"></div>
    </section>
    <button class="clock" id="clock" aria-live="off"><span id="time" dir="ltr">0.00</span><small id="hint">اضغط مطولاً على المسطرة أو الشاشة، وأفلت للبدء</small></button>
    <div class="timer-opts">
      <label class="switch"><input type="checkbox" id="insp"> <span>فحص 15 ثانية (مثل البطولات)</span></label>
    </div>
    <section class="tstats" id="stats"></section>
    <section class="tlist"><header><h2>الحلول</h2><button class="btn ghost sm" id="clear">مسح الكل</button></header><ol id="list" reversed></ol></section>
  </div>`;
  const $ = (s) => root.querySelector(s);
  const clock = $("#clock"), timeEl = $("#time"), hint = $("#hint");
  $("#insp").checked = store.pref("insp", false);
  $("#insp").onchange = (e) => store.setPref("insp", e.target.checked);

  let scramble = "";
  let next = null;
  const gen = () => randomScrambleForEvent("333").then((a) => a.toString());
  async function newScramble() {
    $("#scr").textContent = "جاري تجهيز الخلط…";
    scramble = await (next || gen());
    next = gen();
    $("#scr").textContent = scramble;
    const c = new Cube(); c.move(scramble);
    $("#net").innerHTML = netSVG(c.asString());
  }
  newScramble();
  $("#newScr").onclick = newScramble;

  // state machine: idle -> (hold) ready -> running -> idle ; with inspection: idle -> inspecting -> hold -> ready -> running
  let state = "idle", t0 = 0, raf = 0, holdTimer = 0, inspStart = 0, inspPenalty = null;
  const setCls = (c) => { clock.dataset.state = c; };
  function tick() {
    if (state === "running") timeEl.textContent = fmt(performance.now() - t0);
    else if (state === "inspecting" || state === "inspect-hold" || state === "inspect-ready") {
      const left = 15 - (performance.now() - inspStart) / 1000;
      timeEl.textContent = left > 0 ? Math.ceil(left) : left > -2 ? "+2" : "DNF";
    }
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  function press() {
    if (state === "running") return stop();
    if (state === "idle" && $("#insp").checked) { state = "inspecting"; inspStart = performance.now(); setCls("insp"); hint.textContent = "افحص المكعب، بعدها اضغط مطولاً للبدء"; return; }
    if (state === "idle" || state === "inspecting") {
      const was = state;
      state = was === "idle" ? "hold" : "inspect-hold";
      setCls("hold");
      holdTimer = setTimeout(() => { state = was === "idle" ? "ready" : "inspect-ready"; setCls("ready"); if (was === "idle") timeEl.textContent = "0.00"; }, 300);
    }
  }
  function release() {
    if (state === "hold") { clearTimeout(holdTimer); state = "idle"; setCls(""); }
    else if (state === "inspect-hold") { clearTimeout(holdTimer); state = "inspecting"; setCls("insp"); }
    else if (state === "ready" || state === "inspect-ready") {
      inspPenalty = null;
      if (state === "inspect-ready") { const s = (performance.now() - inspStart) / 1000; if (s > 17) inspPenalty = "dnf"; else if (s > 15) inspPenalty = "plus2"; }
      state = "running"; t0 = performance.now(); setCls("run"); hint.textContent = "اضغط أي زر للإيقاف";
    }
  }
  function stop() {
    const ms = Math.round(performance.now() - t0);
    state = "idle"; setCls("");
    timeEl.textContent = fmt(ms);
    const rec = { ms, scramble, at: Date.now() };
    if (inspPenalty === "plus2") rec.plus2 = true;
    if (inspPenalty === "dnf") rec.dnf = true;
    const before = store.times().filter((x) => !x.dnf).map(val);
    const prevBest = before.length ? Math.min(...before) : Infinity;
    store.addTime(rec);
    hint.textContent = val(rec) < prevBest && before.length ? "رقم شخصي جديد! 🎉" : "اضغط مطولاً للحل اللي بعده";
    render();
    newScramble();
  }
  const isTyping = (e) => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  const kd = (e) => {
    if (isTyping(e)) return;
    if (state === "running") { e.preventDefault(); stop(); return; }
    if (e.code === "Space") { e.preventDefault(); if (!e.repeat) press(); }
  };
  const ku = (e) => { if (e.code === "Space" && !isTyping(e)) { e.preventDefault(); release(); } };
  window.addEventListener("keydown", kd);
  window.addEventListener("keyup", ku);
  clock.addEventListener("pointerdown", (e) => { e.preventDefault(); press(); });
  clock.addEventListener("pointerup", (e) => { e.preventDefault(); release(); });
  clock.addEventListener("pointercancel", () => release());
  clock.addEventListener("contextmenu", (e) => e.preventDefault());
  onLeave(() => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); cancelAnimationFrame(raf); });

  function render() {
    const T = store.times();
    const ok = T.filter((x) => !x.dnf).map(val);
    const best = ok.length ? Math.min(...ok) : null;
    const mean = ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null;
    let bestAo5 = null;
    for (let i = 5; i <= T.length; i++) { const a = avg(T.slice(0, i), 5); if (a != null && (bestAo5 == null || a < bestAo5)) bestAo5 = a; }
    $("#stats").innerHTML = [
      ["أفضل حل", show(best)], ["المعدل (ao5)", show(avg(T, 5))], ["أفضل ao5", show(bestAo5)],
      ["ao12", show(avg(T, 12))], ["ao100", show(avg(T, 100))], ["المتوسط العام", show(mean)],
    ].map(([k, v]) => `<div><span>${k}</span><b dir="ltr">${v}</b></div>`).join("") + spark(T.slice(-40));
    $("#list").innerHTML = T.map((t, i) => [t, i]).reverse().slice(0, 200).map(([t, i]) => `
      <li><b dir="ltr" class="${t.dnf ? "dnf" : ""}">${t.dnf ? "DNF" : fmt(val(t))}${t.plus2 && !t.dnf ? "+" : ""}</b>
      <span class="scr-mini" dir="ltr" title="${t.scramble}">${t.scramble}</span>
      <span class="row-act"><button data-i="${i}" data-a="plus2" aria-pressed="${!!t.plus2}">+2</button><button data-i="${i}" data-a="dnf" aria-pressed="${!!t.dnf}">DNF</button><button data-i="${i}" data-a="del" aria-label="حذف">✕</button></span></li>`).join("") || `<li class="empty">ما في حلول للحين. اخلط المكعب حسب الخلط اللي فوق، وابدأ أول حل.</li>`;
  }
  function spark(T) {
    const v = T.map(val).filter((x) => x !== Infinity);
    if (v.length < 3) return "";
    const max = Math.max(...v), min = Math.min(...v), w = 300, h = 54;
    const pts = v.map((x, i) => `${(i / (v.length - 1)) * w},${h - 4 - ((x - min) / (max - min || 1)) * (h - 8)}`).join(" ");
    return `<figure class="spark" aria-label="آخر ${v.length} حل"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" direction="ltr"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><figcaption>آخر ${v.length} حل — الأقل تحت أفضل</figcaption></figure>`;
  }
  $("#list").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-a]");
    if (!b) return;
    const i = Number(b.dataset.i), t = store.times()[i];
    if (b.dataset.a === "del") store.removeTime(i);
    else store.updateTime(i, { [b.dataset.a]: !t[b.dataset.a] });
    render();
  });
  $("#clear").onclick = () => { if (confirm("تبي تمسح كل الحلول المسجلة؟ ما تقدر ترجعها.")) { store.clearTimes(); render(); } };
  render();
}
