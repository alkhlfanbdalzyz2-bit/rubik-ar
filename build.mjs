import { build } from "esbuild";
import fs from "fs";
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist/assets", { recursive: true });
await build({ entryPoints: ["src/main.js"], bundle: true, format: "esm", splitting: true, outdir: "dist/assets", minify: true, target: "es2020",
  loader: { ".woff2": "file", ".woff": "file", ".json": "json" }, assetNames: "[name]-[hash]", chunkNames: "c-[hash]", logLevel: "warning" });
await build({ entryPoints: ["src/solver-worker.js"], bundle: true, format: "iife", outfile: "dist/assets/solver-worker.js", minify: true, target: "es2020", logLevel: "warning" });
for (const f of fs.readdirSync("public")) fs.copyFileSync("public/" + f, "dist/" + f);
// cache-bust entry files
const v = Date.now().toString(36);
let html = fs.readFileSync("index.html", "utf8").replace("/assets/main.css", "/assets/main.css?v=" + v).replace("/assets/main.js", "/assets/main.js?v=" + v);
void v;
fs.writeFileSync("dist/index.html", html);
// service worker: precache every built file
import crypto from "crypto";
const files = [];
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = d + "/" + f; if (fs.statSync(p).isDirectory()) walk(p); else files.push(p); } };
walk("dist");
const h = crypto.createHash("sha256");
for (const f of files.sort()) if (!f.endsWith("sw.js")) h.update(f).update(fs.readFileSync(f));
const version = h.digest("hex").slice(0, 12);
const urls = ["/", ...files.filter((f) => !f.endsWith("sw.js") && !f.endsWith("index.html")).map((f) => f.slice(4))];
fs.writeFileSync("dist/sw.js", fs.readFileSync("public/sw.js", "utf8").replace("__VERSION__", version).replace("__PRECACHE__", JSON.stringify(urls)));
console.log("built", fs.readdirSync("dist/assets").length, "assets");
