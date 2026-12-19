import "./styles.css";
import DATA from "./data.json";
import { diagram, stageSVG } from "./cube2d.js";
import { mountPlayer, tokens } from "./player.js";
import { mountHeroCube } from "./herocube.js";
import * as store from "./store.js";
import { NOTATION, BEGINNER, CFOP, F2L_INTRO, LL4, ROUX, ZZ } from "./content.js";

export const ALL = {};
for (const k of Object.keys(DATA)) for (const it of DATA[k]) ALL[it.id] = { ...it, set: k };
export const SETS = {
  pll: { title: "PLL — ترتيب الطبقة الأخيرة", short: "PLL", items: DATA.pll, intro: `<p class="lead">21 حالة. الوجه العلوي كله أصفر، والباقي ترتيب القطع. تعرّف على الحالة من "المصابيح" (زاويتين بنفس اللون على جانب) و"الكتل" (زاوية وحافة متطابقات).</p>` },
  oll: { title: "OLL — توجيه الطبقة الأخيرة", short: "OLL", items: DATA.oll, intro: `<p class="lead">57 حالة تخلّي الوجه العلوي كله أصفر بخطوة وحدة. لا تحفظهم دفعة وحدة — ابدأ بمجموعة "الزائد" لأنها نفسها حالات الزوايا في الطريقة الرباعية.</p>` },
  f2l: { title: "F2L — أول طبقتين", short: "F2L", items: DATA.f2l, intro: F2L_INTRO },
  "4lll": { title: "الطبقة الأخيرة بأربع خطوات", short: "4LLL", items: [...DATA.oll2, ...DATA.pll2], intro: LL4 },
};
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const STATUS = ["لم أبدأ", "أتعلّمها", "أتقنتها"];
const view = () => $("#view");
let cleanup = [];
export const onLeave = (fn) => cleanup.push(fn);

/* ---------- shared pieces ---------- */
export const algHTML = (a) => `<span class="alg" dir="ltr">${esc(a)}</span>`;
function statusChip(id) {
  const s = store.status(id);
  return `<span class="st st-${s}" title="${STATUS[s]}" aria-label="${STATUS[s]}"></span>`;
}
function tile(it) {
  return `<button class="tile" data-open="${it.id}">
    <span class="tile-fig">${diagram(it)}</span>
    <span class="tile-name">${esc(it.name)}${statusChip(it.id)}</span>
    ${algHTML(it.alg)}
  </button>`;
}
function progressLine(ids) {
  const c = store.countStatus(ids);
  const pct = c.total ? Math.round((c.learned / c.total) * 100) : 0;
  return `<div class="prog" role="img" aria-label="أتقنت ${c.learned} من ${c.total}">
    <div class="prog-bar"><i style="width:${pct}%"></i><b style="width:${c.total ? (c.learning / c.total) * 100 : 0}%"></b></div>
    <span>أتقنت <b>${c.learned}</b> من ${c.total}${c.learning ? ` · تتعلّم ${c.learning}` : ""}</span></div>`;
}

/* ---------- inline <x-alg> demo ---------- */
function hydrateAlgs(root) {
  root.querySelectorAll("x-stage").forEach((x) => {
    const fig = document.createElement("figure");
    fig.className = "stage-fig";
    fig.innerHTML = `<div class="stage-svg">${stageSVG(Number(x.getAttribute("n")))}</div><figcaption>${esc(x.getAttribute("cap"))}</figcaption>`;
    x.replaceWith(fig);
  });
  root.querySelectorAll("x-alg").forEach((x) => {
    const it = ALL[x.id];
    if (!it) return;
    const card = document.createElement("figure");
    card.className = "demo";
    card.innerHTML = `<div class="demo-head"><span class="demo-fig">${diagram(it)}</span>
      <figcaption><b>${esc(it.name)}</b>${it.note ? `<small>${esc(it.note)}</small>` : ""}</figcaption></div>
      <div class="demo-player"></div>`;
    x.replaceWith(card);
    lazyPlayer(card.querySelector(".demo-player"), { alg: it.alg });
  });
}
// Mount 3D players only when visible (WebGL contexts are limited).
const io = "IntersectionObserver" in window ? new IntersectionObserver((ents) => {
  for (const e of ents) if (e.isIntersecting && !e.target._mounted) { e.target._mounted = true; mountPlayer(e.target, e.target._opts); io.unobserve(e.target); }
}, { rootMargin: "200px" }) : null;
function lazyPlayer(el, opts) {
  el._opts = opts;
  el.innerHTML = `<button class="ph" aria-label="عرض ثلاثي الأبعاد">ثلاثي الأبعاد</button>`;
  if (io) io.observe(el); else mountPlayer(el, opts);
}

/* ---------- detail sheet ---------- */
let sheetList = [];
export function openCase(id, list) {
  const it = ALL[id];
  if (!it) return;
  if (list) sheetList = list;
  const i = sheetList.indexOf(id);
  const sh = $("#sheet");
  sh.innerHTML = `<div class="sheet-card" role="dialog" aria-modal="true" aria-label="${esc(it.name)}">
    <header class="sheet-top">
      <button class="icon-btn" data-close aria-label="إغلاق">✕</button>
      <h2>${esc(it.name)}</h2>
      <span class="muted">${esc(it.group || "")}</span>
    </header>
    <div class="sheet-body">
      <div class="sheet-fig">${diagram(it)}</div>
      <div class="sheet-player"></div>
      ${it.note ? `<p class="tip">${esc(it.note)}</p>` : ""}
      <div class="sheet-meta"><span>${it.moves} حركة</span></div>
      ${it.alts && it.alts.length ? `<div class="alts"><h3>بدائل</h3>${it.alts.map((a) => `<button class="alt" data-alt="${esc(a)}">${algHTML(a)}</button>`).join("")}</div>` : ""}
      <div class="seg" role="radiogroup" aria-label="حالة التعلّم">
        ${STATUS.map((s, k) => `<button role="radio" aria-checked="${store.status(id) === k}" data-st="${k}">${s}</button>`).join("")}
      </div>
    </div>
    <footer class="sheet-nav">
      <button class="btn ghost" data-step="-1" ${i <= 0 ? "disabled" : ""}>السابقة</button>
      <span class="muted">${i >= 0 ? `${i + 1} / ${sheetList.length}` : ""}</span>
      <button class="btn ghost" data-step="1" ${i < 0 || i >= sheetList.length - 1 ? "disabled" : ""}>التالية</button>
    </footer></div>`;
  sh.hidden = false;
  document.body.classList.add("locked");
  let p = mountPlayer(sh.querySelector(".sheet-player"), { alg: it.alg, autoplay: true, autoplayDelay: 500 });
  sh.onclick = (e) => {
    if (e.target === sh || e.target.closest("[data-close]")) return closeSheet();
    const st = e.target.closest("[data-st]");
    if (st) {
      store.setStatus(id, Number(st.dataset.st));
      sh.querySelectorAll("[data-st]").forEach((b) => b.setAttribute("aria-checked", b === st));
      document.querySelectorAll(`[data-open="${id}"] .st`).forEach((n) => (n.outerHTML = statusChip(id)));
      refreshProgress();
    }
    const alt = e.target.closest("[data-alt]");
    if (alt) p = mountPlayer(sh.querySelector(".sheet-player"), { alg: alt.dataset.alt, autoplay: true, autoplayDelay: 300 });
    const stp = e.target.closest("[data-step]");
    if (stp) openCase(sheetList[i + Number(stp.dataset.step)]);
  };
  sh.querySelector("[data-close]").focus();
}
function closeSheet() {
  const sh = $("#sheet");
  sh.hidden = true;
  sh.innerHTML = "";
  document.body.classList.remove("locked");
}
document.addEventListener("keydown", (e) => {
  if ($("#sheet").hidden) return;
  if (e.key === "Escape") closeSheet();
});
function refreshProgress() {
  const box = document.querySelector("[data-progress]");
  if (box) box.innerHTML = progressLine(box.dataset.progress.split(","));
}

/* ---------- pages ---------- */
const HERO_ALG = "R U R' U R U2 R'";
function pageHome() {
  const learned = Object.values(SETS).flatMap((s) => s.items.map((i) => i.id));
  const c = store.countStatus(DATA.pll.map((x) => x.id).concat(DATA.oll.map((x) => x.id), DATA.f2l.map((x) => x.id)));
  const t = store.times().filter((x) => !x.dnf);
  const best = t.length ? Math.min(...t.map((x) => x.ms + (x.plus2 ? 2000 : 0))) : null;
  view().innerHTML = `
  <section class="hero">
    <div class="hero-text">
      <h1>المكعب ينحل<br>لما تفهم الحركة</h1>
      <p>من أول زائد أبيض لين 119 خوارزمية CFOP، مع مكعب ثلاثي الأبعاد يطبّق كل حركة قدامك، ومؤقت، وحلّال لمكعبك.</p>
      <div class="hero-cta">
        <a class="btn" href="#/learn">ابدأ من الصفر</a>
        <a class="btn ghost" href="#/timer">افتح المؤقت</a>
      </div>
    </div>
    <figure class="hero-cube"><div id="heroCube" role="img" aria-label="مكعب يطبّق خوارزمية Sune حركة حركة"></div>
      <figcaption class="hero-alg" dir="ltr" id="heroAlg">${tokens(HERO_ALG).map((t) => `<span>${t}</span>`).join("")}</figcaption></figure>
  </section>

  <section class="band">
    <h2>اختر طريقك</h2>
    <div class="paths">
      <a class="path" href="#/learn"><b>طريقة المبتدئين</b><span>7 خطوات، 7 خوارزميات قصيرة. أول حل كامل.</span><em>مبتدئ</em></a>
      <a class="path" href="#/4lll"><b>الطبقة الأخيرة بأربع خطوات</b><span>16 خوارزمية تختصر نص وقتك.</span><em>متوسط</em></a>
      <a class="path" href="#/cfop"><b>CFOP الكامل</b><span>F2L و OLL و PLL — طريقة أغلب المتسابقين.</span><em>متقدم</em></a>
      <a class="path" href="#/roux"><b>Roux</b><span>كتل وحركات M. فهم أكثر وحفظ أقل.</span><em>بديل</em></a>
      <a class="path" href="#/zz"><b>ZZ</b><span>وجّه الحواف أول، وحل بـ R U L بس.</span><em>بديل</em></a>
      <a class="path" href="#/notation"><b>الرموز</b><span>R و U' و M2… كل رمز يتحرك قدامك.</span><em>أساس</em></a>
    </div>
  </section>

  <section class="band stats-band">
    <div class="stat"><b>${c.learned}</b><span>خوارزمية أتقنتها من ${c.total}</span></div>
    <div class="stat"><b dir="ltr">${best != null ? fmt(best) : "—"}</b><span>أفضل حل بالمؤقت</span></div>
    <div class="stat"><b>${t.length}</b><span>حل مسجّل</span></div>
    <a class="btn" href="#/train">${c.learned || c.learning ? "كمّل تدريبك" : "ابدأ التدريب"}</a>
  </section>

  <section class="band facts">
    <div><b dir="ltr">43,252,003,274,489,856,000</b><span>عدد الحالات الممكنة للمكعب</span></div>
    <div><b>20</b><span>أقصى عدد حركات يحتاجه أي خلط لو انحل بأقصر طريق ممكن</span></div>
  </section>`;
  const spans = [...document.querySelectorAll("#heroAlg span")];
  const hero = mountHeroCube($("#heroCube"), HERO_ALG, {
    onMove: (i) => spans.forEach((s, k) => { s.classList.toggle("now", k === i); s.classList.toggle("done", k < i); }),
  });
  onLeave(() => hero.stop());
  void learned;
}
export const fmt = (ms) => {
  const s = ms / 1000;
  if (s < 60) return s.toFixed(2);
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(2).padStart(5, "0")}`;
};

function pageGuide(title, html, extra = "") {
  view().innerHTML = `<article class="guide"><h1>${title}</h1>${html}${extra}</article>`;
  hydrateAlgs(view());
}

function pageNotation() {
  view().innerHTML = `<article class="guide"><h1>الرموز</h1>
  <p class="lead">كل خوارزمية مكتوبة بحروف. الحرف = الوجه، والإضافة تقول لك الاتجاه. اضغط على أي رمز وشوفه يتحرك.</p>
  <div class="notation">
    <div class="note-player" id="np"></div>
    <div class="note-list">${NOTATION.map((n, i) => `<button class="note ${i === 0 ? "on" : ""}" data-m="${n.m}"><span class="alg" dir="ltr">${n.m}</span><span><b>${n.t}</b><small>${n.d}</small></span></button>`).join("")}</div>
  </div>
  <p class="tip">الأوجه: <b>R</b> يمين، <b>L</b> يسار، <b>U</b> فوق، <b>D</b> تحت، <b>F</b> قدام، <b>B</b> ورا. الاتجاه دايماً كأنك تطالع الوجه نفسه.</p>
  </article>`;
  const np = $("#np");
  const play = (m) => mountPlayer(np, { alg: m, anchor: "start", autoplay: true, autoplayDelay: 250, loop: true });
  play("R");
  view().querySelector(".note-list").addEventListener("click", (e) => {
    const b = e.target.closest(".note");
    if (!b) return;
    view().querySelectorAll(".note").forEach((x) => x.classList.toggle("on", x === b));
    play(b.dataset.m);
  });
}

function pageSet(key) {
  const S = SETS[key];
  const groups = [...new Set(S.items.map((x) => x.group))];
  const ids = S.items.map((x) => x.id);
  const f = store.pref("filter-" + key, "all");
  view().innerHTML = `<article class="lib"><header class="lib-head"><h1>${S.title}</h1>${S.intro}
    <div data-progress="${ids.join(",")}">${progressLine(ids)}</div>
    <div class="chips" role="group" aria-label="تصفية">
      ${[["all", "الكل"], ["0", "لم أبدأ"], ["1", "أتعلّمها"], ["2", "أتقنتها"]].map(([v, l]) => `<button class="chip" aria-pressed="${f === v}" data-f="${v}">${l}</button>`).join("")}
      <a class="chip link" href="#/train?set=${key}">تدرّب على هالمجموعة</a>
    </div></header>
    ${groups.map((g) => `<section class="grp" data-g="${esc(g)}"><h2>${esc(g)}</h2><div class="grid">${S.items.filter((x) => x.group === g).map(tile).join("")}</div></section>`).join("")}
  </article>`;
  const apply = (v) => {
    view().querySelectorAll(".tile").forEach((t) => { t.hidden = v !== "all" && String(store.status(t.dataset.open)) !== v; });
    view().querySelectorAll(".grp").forEach((g) => { g.hidden = ![...g.querySelectorAll(".tile")].some((t) => !t.hidden); });
  };
  apply(f);
  view().addEventListener("click", (e) => {
    const c = e.target.closest("[data-f]");
    if (c) { view().querySelectorAll("[data-f]").forEach((x) => x.setAttribute("aria-pressed", x === c)); store.setPref("filter-" + key, c.dataset.f); apply(c.dataset.f); }
    const t = e.target.closest("[data-open]");
    if (t) openCase(t.dataset.open, ids);
  });
}

/* ---------- router ---------- */
const ROUTES = {
  "": pageHome,
  learn: () => pageGuide("طريقة المبتدئين", BEGINNER),
  notation: pageNotation,
  cfop: () => pageGuide("CFOP", CFOP),
  roux: () => pageGuide("طريقة Roux", ROUX),
  zz: () => pageGuide("طريقة ZZ", ZZ),
  pll: () => pageSet("pll"),
  oll: () => pageSet("oll"),
  f2l: () => pageSet("f2l"),
  "4lll": () => pageSet("4lll"),
  timer: async () => (await import("./timer.js")).pageTimer(view()),
  solver: async () => (await import("./solver.js")).pageSolver(view()),
  train: async (q) => (await import("./train.js")).pageTrain(view(), q),
};
async function route() {
  closeSheet();
  cleanup.forEach((f) => { try { f(); } catch {} });
  cleanup = [];
  const [path, qs] = location.hash.replace(/^#\/?/, "").split("?");
  const fn = ROUTES[path] || pageHome;
  const v = view();
  const nv = v.cloneNode(false);
  v.replaceWith(nv);
  document.querySelectorAll("[data-nav]").forEach((a) => a.setAttribute("aria-current", a.dataset.nav === (path.split("/")[0] || "home") ? "page" : "false"));
  const navKey = { pll: "lib", oll: "lib", f2l: "lib", "4lll": "lib", cfop: "lib", roux: "learn", zz: "learn", notation: "learn" }[path];
  if (navKey) document.querySelectorAll(`.tabbar [data-nav="${navKey}"]`).forEach((a) => a.setAttribute("aria-current", "page"));
  await fn(new URLSearchParams(qs || ""));
  window.scrollTo(0, 0);
  nv.focus({ preventScroll: true });
}
window.addEventListener("hashchange", route);
route();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((e) => console.warn("SW", e)));
}
