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
fs.writeFileSync("dist/index.html", html);
console.log("built", fs.readdirSync("dist/assets").length, "assets");
