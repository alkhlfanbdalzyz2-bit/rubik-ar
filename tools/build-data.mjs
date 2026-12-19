// Builds src/data.json: every algorithm set with its case state (facelets + pieces),
// computed from the algorithm itself so the picture always matches the alg.
import fs from "fs";
import Cube from "cubejs";
import { Alg } from "cubing/alg";
import { PLL, OLL } from "./data_ll.mjs";

const f2l = JSON.parse(fs.readFileSync(new URL("./f2l_gen.json", import.meta.url)));
const inv = (a) => new Alg(a).invert().toString().replace(/([A-Za-z])2'/g, "$12");
function caseState(alg) {
  const c = new Cube();
  c.move(inv(alg));
  // remove whole-cube rotation effect: cubejs keeps centers, so re-orient by facelets of centers
  return { f: c.asString(), cp: [...c.cp], co: [...c.co], ep: [...c.ep], eo: [...c.eo], center: [...c.center] };
}
const moveCount = (a) => a.trim().split(/\s+/).filter((m) => m && !/^[xyz]/.test(m)).length;

const out = { pll: [], oll: [], f2l: [], oll2: [], pll2: [], beginner: [] };
for (const p of PLL) out.pll.push({ id: "pll-" + p.id, name: p.id, group: p.group, alg: p.alg, alts: p.alts, moves: moveCount(p.alg), s: caseState(p.alg) });
for (const o of OLL) out.oll.push({ id: "oll-" + o.n, name: "OLL " + o.n, n: o.n, group: o.group, alg: o.alg, alts: [], moves: moveCount(o.alg), s: caseState(o.alg) });

// F2L groups
f2l.forEach((x, i) => {
  const s = caseState(x.alg);
  const cpos = s.cp.indexOf(4), epos = s.ep.indexOf(8);
  const cUp = cpos < 4, eUp = epos < 4;
  let group;
  if (moveCount(x.alg) <= 4 && cUp && eUp) group = "الإدخال الأساسي";
  else if (cUp && eUp && s.co[cpos] === 0) group = "الأبيض للأعلى";
  else if (cUp && eUp) group = "الزاوية والحافة في الأعلى";
  else if (!cUp && eUp) group = "الزاوية في مكانها";
  else if (cUp && !eUp) group = "الحافة في مكانها";
  else group = "القطعتان في المكان";
  out.f2l.push({ alg: x.alg, alts: [], group, moves: moveCount(x.alg), s });
});
const order = ["الإدخال الأساسي", "الزاوية والحافة في الأعلى", "الأبيض للأعلى", "الزاوية في مكانها", "الحافة في مكانها", "القطعتان في المكان"];
out.f2l.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.moves - b.moves);
out.f2l.forEach((x, i) => { x.id = "f2l-" + (i + 1); x.name = "F2L " + (i + 1); });

// 2-look OLL
const eoCases = [
  { id: "eo-line", name: "خط", alg: "F R U R' U' F'", note: "امسك الخط أفقياً (يمين-يسار)" },
  { id: "eo-l", name: "زاوية L", alg: "f R U R' U' f'", note: "خلّ ضلعي الـ L الأصفرين قدام ويمين — مثل الرسمة" },
  { id: "eo-dot", name: "نقطة", alg: "F R U R' U' F' f R U R' U' f'", note: "خوارزمية الخط، يطلع لك L جاهز، وبعدها خوارزمية الـ L" },
];
for (const e of eoCases) out.oll2.push({ ...e, group: "توجيه الحواف (الزائد)", view: "eo", moves: moveCount(e.alg), alts: [], s: caseState(e.alg) });
const coNames = { 21: "H", 22: "Pi", 23: "المصابيح (U)", 24: "T", 25: "L (ربطة)", 26: "Antisune", 27: "Sune" };
for (const n of [27, 26, 21, 22, 23, 24, 25]) {
  const o = OLL.find((x) => x.n === n);
  out.oll2.push({ id: "co-" + n, name: coNames[n], alg: o.alg, group: "توجيه الزوايا", view: "oll", moves: moveCount(o.alg), alts: [], s: caseState(o.alg) });
}
// 2-look PLL
const pick = (id) => PLL.find((p) => p.id === id);
out.pll2.push({ id: "cp-head", name: "مصابيح (زاويتان متجاورتان)", alg: pick("T").alg, group: "ترتيب الزوايا", note: "ضع المصابيح على اليسار ثم طبّق T-Perm", view: "pll", alts: [] });
out.pll2.push({ id: "cp-diag", name: "تبديل قطري", alg: pick("Y").alg, group: "ترتيب الزوايا", note: "ما في مصابيح؟ طبّق Y-Perm من أي اتجاه", view: "pll", alts: [] });
for (const id of ["Ua", "Ub", "H", "Z"]) out.pll2.push({ id: "ep-" + id, name: id + " Perm", alg: pick(id).alg, group: "ترتيب الحواف", view: "pll", alts: [] });
for (const x of out.pll2) { x.moves = moveCount(x.alg); x.s = caseState(x.alg); }

// Beginner method algs (verified by eff.mjs inspection)
const B = [
  { id: "b-corner", name: "تنزيل زاوية بيضاء", alg: "R U R' U'", note: "كرّرها حتى تنزل الزاوية في مكانها (بحد أقصى 5 مرات)" },
  { id: "b-right", name: "حافة الطبقة الوسطى لليمين", alg: "U R U' R' U' F' U F" },
  { id: "b-left", name: "حافة الطبقة الوسطى لليسار", alg: "U' L' U L U F U' F'" },
  { id: "b-cross", name: "الزائد الأصفر", alg: "F R U R' U' F'" },
  { id: "b-edges", name: "ترتيب حواف الزائد", alg: "R U R' U R U2 R' U" },
  { id: "b-cpos", name: "ترتيب الزوايا الصفراء", alg: "U R U' L' U R' U' L" },
  { id: "b-corient", name: "توجيه الزوايا الصفراء", alg: "R' D' R D", note: "كرّرها حتى يصير الأصفر فوق، ثم U للزاوية اللي بعدها" },
];
for (const b of B) out.beginner.push({ ...b, moves: moveCount(b.alg), alts: [], s: caseState(b.alg) });

fs.mkdirSync("src", { recursive: true }); // run from repo root
fs.writeFileSync("src/data.json", JSON.stringify(out));
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])));
console.log(order.map((g) => g + ":" + out.f2l.filter((x) => x.group === g).length).join(" | "));
