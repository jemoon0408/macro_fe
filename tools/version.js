/* =========================================================
   CSS·JS 캐시 버전 갱신
   - 서버가 Cache-Control 을 보내지 않아 브라우저가 예전 CSS·JS 를 계속 쓰는 문제 방지
   - 파일 주소 뒤 ?v=버전 을 바꾸면 브라우저가 새 파일로 인식해 다시 받음
   - 사용 : node tools/version.js            → 지금 시각(YYYYMMDDHHmm)으로 갱신
            node tools/version.js 20261214  → 원하는 값으로 갱신
   - 갱신 대상
       1. 국문 HTML(pages/**, common/*.html)의 css/ · js/ 파일 주소
       2. css/common.css 가 불러오는(@import) 프로젝트 CSS 주소
       3. js/include.js 가 불러오는 header.js · main.js · 공통 조각 HTML 은
          include.js 주소의 ?v= 값을 그대로 이어 붙임 (따로 수정할 필요 없음)
   - 끝나면 영문 페이지(en/)를 다시 생성 (i18n/build-en.js)
   - CSS·JS 를 수정한 뒤 배포 전에 한 번 실행
========================================================= */
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const files = require("../i18n/files.js")(ROOT);

function now() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours()) + p(d.getMinutes());
}

const version = process.argv[2] || now();

if (!/^[\w.-]+$/.test(version)) {
  console.error("버전 값은 영문·숫자·.-_ 만 사용할 수 있습니다.");
  process.exit(1);
}

/* 프로젝트 css/ · js/ 폴더 파일만 (vendor 라이브러리는 제외) */
const HTML_RE = /((?:href|src)="(?:\.\.\/)*(?:css|js)\/[^"?]+\.(?:css|js))(?:\?v=[^"]*)?"/g;
const CSS_RE = /(@import url\("\.\/[^"?]+\.css)(?:\?v=[^"]*)?"\)/g;

let changed = 0;

function update(rel, re) {
  const file = path.join(ROOT, rel);
  const src = fs.readFileSync(file, "utf8");
  const out = src.replace(re, `$1?v=${version}"` + (re === CSS_RE ? ")" : ""));

  if (out !== src) {
    fs.writeFileSync(file, out);
    changed++;
  }
}

files.forEach((f) => update(f, HTML_RE));
update("index.html", HTML_RE);
update("css/common.css", CSS_RE);

console.log(`version ${version} : ${changed} files updated.`);

execFileSync(process.execPath, [path.join(ROOT, "i18n/build-en.js")], { stdio: "inherit" });
