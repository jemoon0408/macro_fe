/* 번역 대상 파일 : pages/**.html + common/*.html (영문 공통 파일 제외) */
"use strict";
const fs = require("fs");
const path = require("path");
module.exports = function (ROOT) {
  const out = [];
  (function walk(dir) {
    for (const n of fs.readdirSync(path.join(ROOT, dir))) {
      const p = dir + "/" + n;
      if (fs.statSync(path.join(ROOT, p)).isDirectory()) walk(p);
      else if (n.endsWith(".html")) out.push(p);
    }
  })("pages");
  for (const n of fs.readdirSync(path.join(ROOT, "common"))) {
    if (n.endsWith(".html") && !n.endsWith("-en.html")) out.push("common/" + n);
  }
  return out;
};
