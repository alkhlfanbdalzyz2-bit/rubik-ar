// 3D player: cubing.js TwistyPlayer with our own controls and a move-by-move alg readout.
import { TwistyPlayer } from "cubing/twisty";

const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  start: '<svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M18 5v14L7 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M6 5v14l11-7z"/></svg>',
};

export const tokens = (alg) => alg.trim().split(/\s+/).filter(Boolean);

/**
 * mount(el, {alg, setup, anchor, scheme:'learn'|'wca', size, controls, autoplay, loop})
 * learn scheme = yellow on top (setup z2), wca = white on top.
 */
export function mountPlayer(el, opts = {}) {
  const { alg = "", setup = "", anchor = "end", scheme = "learn", controls = true, tempo = 1 } = opts;
  el.classList.add("player");
  el.innerHTML = "";
  const stage = document.createElement("div");
  stage.className = "player-stage";
  const tp = new TwistyPlayer({
    puzzle: "3x3x3",
    alg,
    experimentalSetupAlg: (scheme === "learn" ? "z2 " : "") + setup,
    experimentalSetupAnchor: anchor,
    background: "none",
    controlPanel: "none",
    hintFacelets: "none",
    backView: "none",
    tempoScale: tempo,
    experimentalDragInput: "auto",
    cameraLatitude: 28,
    cameraLongitude: 32,
  });
  stage.appendChild(tp);
  el.appendChild(stage);

  let readout, bPlay;
  const toks = tokens(alg);
  if (controls) {
    readout = document.createElement("div");
    readout.className = "alg-readout";
    readout.dir = "ltr";
    readout.innerHTML = toks.map((t, i) => `<button class="mv" data-i="${i}" aria-label="الحركة ${i + 1}: ${t}">${t}</button>`).join("");
    el.appendChild(readout);

    const bar = document.createElement("div");
    bar.className = "player-bar";
    bar.dir = "ltr";
    bar.innerHTML = `
      <button class="pb" data-a="start" aria-label="من البداية">${ICON.start}</button>
      <button class="pb" data-a="prev" aria-label="الحركة السابقة">${ICON.prev}</button>
      <button class="pb pb-main" data-a="play" aria-label="تشغيل">${ICON.play}</button>
      <button class="pb" data-a="next" aria-label="الحركة التالية">${ICON.next}</button>
      <label class="speed" dir="rtl"><span>السرعة</span>
        <select aria-label="سرعة الحركة"><option value="0.5">بطيئة</option><option value="1" selected>عادية</option><option value="2">سريعة</option><option value="4">طيران</option></select>
      </label>`;
    if (opts.bar !== false) el.appendChild(bar);
    bPlay = bar.querySelector('[data-a="play"]');
    bar.querySelector("select").value = String(tempo);
    bar.addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const a = b.dataset.a;
      if (a === "play") toggle();
      if (a === "start") { tp.pause(); tp.jumpToStart(); }
      if (a === "prev" || a === "next") step(a === "next" ? 1 : -1);
    });
    bar.querySelector("select").addEventListener("change", (e) => (tp.tempoScale = Number(e.target.value)));
    readout.addEventListener("click", (e) => {
      const b = e.target.closest(".mv");
      if (b) seek(Number(b.dataset.i) + 1);
    });
  }

  async function seek(index) {
    tp.pause();
    const idx = await tp.experimentalModel.indexer.get();
    const n = idx.numAnimatedLeaves();
    const i = Math.max(0, Math.min(n, index));
    const t = i >= n ? idx.algDuration() : idx.indexToMoveStartTimestamp(i);
    tp.experimentalModel.timestampRequest.set(t);
  }
  async function step(d) {
    const info = await tp.experimentalModel.currentMoveInfo.get();
    const idx = await tp.experimentalModel.indexer.get();
    const tl = await tp.experimentalModel.detailedTimelineInfo.get();
    let cur = info.patternIndex;
    if (tl.atEnd) cur = idx.numAnimatedLeaves();
    seek(cur + d);
  }
  function toggle() { tp.togglePlay(); }

  tp.experimentalModel.playingInfo.addFreshListener((pi) => {
    if (bPlay) { bPlay.innerHTML = pi.playing ? ICON.pause : ICON.play; bPlay.setAttribute("aria-label", pi.playing ? "إيقاف" : "تشغيل"); }
    el.classList.toggle("is-playing", pi.playing);
  });
  if (readout) {
    tp.experimentalModel.currentMoveInfo.addFreshListener((info) => {
      tp.experimentalModel.detailedTimelineInfo.get().then((tl) => {
        const done = tl.atEnd ? toks.length : info.patternIndex;
        const active = new Set(info.currentMoves.length ? [info.patternIndex] : []);
        readout.querySelectorAll(".mv").forEach((m, i) => {
          m.classList.toggle("done", i < done && !active.has(i));
          m.classList.toggle("now", active.has(i));
        });
      });
    });
  }
  if (opts.autoplay) setTimeout(() => tp.play(), opts.autoplayDelay ?? 600);
  if (opts.loop) {
    tp.experimentalModel.detailedTimelineInfo.addFreshListener((tl) => {
      if (tl.atEnd && !el._looping) {
        el._looping = true;
        setTimeout(() => { tp.jumpToStart(); setTimeout(() => { tp.play(); el._looping = false; }, 700); }, 1600);
      }
    });
  }
  return { tp, seek, play: () => tp.play(), pause: () => tp.pause() };
}
