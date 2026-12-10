/* 번역할 한글 문장 목록 뽑기 : node i18n/extract.js → i18n/_todo.json (en.json 에 없는 것만) */
"use strict";
const fs = require("fs");
const path = require("path");
const { findSegments } = require("./lib");
const ROOT = path.join(__dirname, "..");
const files = require("./files")(ROOT);
const dictPath = path.join(__dirname, "en.json");
const dict = fs.existsSync(dictPath) ? JSON.parse(fs.readFileSync(dictPath, "utf8")) : {};
const todo = {};
const order = [];
for (const f of files) {
  const html = fs.readFileSync(path.join(ROOT, f), "utf8");
  for (const s of findSegments(html)) {
    if (s.key in dict || s.key in (dict["@" + f] || {})) continue;
    if (!(s.key in todo)) { todo[s.key] = f; order.push(s.key); }
  }
}
const out = {};
for (const k of order) out[k] = todo[k];
fs.writeFileSync(path.join(__dirname, "_todo.json"), JSON.stringify(out, null, 1));
console.log("todo:", order.length, "chars:", order.join("").length);
