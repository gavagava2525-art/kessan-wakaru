// lib/sample.ts のサンプルを埋め込んで artifact/index.html を作る。
// 使い方: node --experimental-strip-types artifact/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
const m = await import("../lib/sample.ts");
const json = JSON.stringify({ A: m.SAMPLE, B: m.SAMPLE_B, C: m.SAMPLE_COMPARISON, INV: m.SAMPLE_INVEST }).replace(/</g, "\\u003c");
const dir = new URL(".", import.meta.url);
const src = readFileSync(new URL("index.src.html", dir), "utf8");
writeFileSync(new URL("index.html", dir), src.replace("__SAMPLES__", () => json));
console.log("artifact/index.html written");
