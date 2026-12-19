import fs from "fs";
import { cube3x3x3 } from "cubing/puzzles";
import { Alg } from "cubing/alg";
const kp = await cube3x3x3.kpuzzle(); const S = kp.defaultPattern();
const mv=(a,o)=>{const d=S.applyAlg(a).patternData[o];return d.pieces.map((p,i)=>p!==i||d.orientation[i]!==0)};
const UE=mv("U","EDGES"),UC=mv("U","CORNERS"),RE=mv("R","EDGES"),RC=mv("R","CORNERS"),FE=mv("F","EDGES"),FC=mv("F","CORNERS");
const frE=UE.map((u,i)=>!u&&RE[i]&&FE[i]), frC=UC.map((u,i)=>!u&&RC[i]&&FC[i]);
const f2l=JSON.parse(fs.readFileSync(new URL("./f2l_gen.json", import.meta.url)));
let bad=0; const seen=new Set();
for(const [k,x] of f2l.entries()){
  // after alg on solved: all non-U except FR pair solved; FR pair must be NOT solved for case (inverse)
  const p=S.applyAlg(x.alg).patternData; let ok=true;
  for(let i=0;i<12;i++) if(!UE[i]&&!frE[i]&&(p.EDGES.pieces[i]!==i||p.EDGES.orientation[i])) ok=false;
  for(let i=0;i<8;i++) if(!UC[i]&&!frC[i]&&(p.CORNERS.pieces[i]!==i||p.CORNERS.orientation[i])) ok=false;
  // case signature: location of FR edge & corner in inverse state mod AUF
  const sig=[];for(const a of["","U","U2","U'"]){const q=S.applyAlg(new Alg(x.alg).invert()).applyAlg(a||"U4").patternData;
    const ei=frE.indexOf(true),ci=frC.indexOf(true);const ep=q.EDGES.pieces.indexOf(ei),cp=q.CORNERS.pieces.indexOf(ci);
    sig.push([ep,q.EDGES.orientation[ep],cp,q.CORNERS.orientation[cp]].join(","));}
  const s=sig.sort()[0]; if(seen.has(s)){console.log("DUP",k+1);bad++} seen.add(s);
  if(!ok){bad++;console.log("BAD",k+1,x.alg)}
}
console.log("F2L checked",f2l.length,"distinct",seen.size,"bad",bad);
