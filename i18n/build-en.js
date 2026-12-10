/* =========================================================
   영문 페이지 생성 : node i18n/build-en.js

   - 국문 원본(pages/**, common/*.html)을 그대로 복사하면서
     한글 문장만 en.json(국문 → 영문 사전)으로 바꿔 씀
       pages/main-ko.html        → en/main-en.html
       pages/about/overview.html → en/about/overview.html (폴더 깊이가 같아 ../ 경로 그대로 사용)
       common/header.html        → common/header-en.html
   - 국문 페이지를 고친 뒤 : node i18n/extract.js → i18n/_todo.json 에 새 문장이 나오면
     en.json 에 "국문": "영문" 으로 추가하고 다시 build
   - 사전에 없는 문장은 국문 그대로 두고 목록으로 알려 줌
   - 특정 파일에서만 다르게 번역할 때 : en.json 의 "@common/header.html": { "국문": "영문" }
     (헤더 · 푸터는 기존 영문 사이트 macrocare.net/eng 문구 그대로)
========================================================= */
"use strict";
const fs = require("fs");
const path = require("path");
const { findSegments, HANGUL } = require("./lib");
const ROOT = path.join(__dirname, "..");
const files = require("./files")(ROOT);
const dict = JSON.parse(fs.readFileSync(path.join(__dirname, "en.json"), "utf8"));

function outPath(f) {
  if (f === "pages/main-ko.html") return "en/main-en.html";
  if (f.startsWith("pages/")) return "en/" + f.slice(6);
  return f.replace(/\.html$/, "-en.html");
}

const escAttr = (s) => s.replace(/&(?!(?:[a-z]+|#\d+);)/g, "&amp;").replace(/"/g, "&quot;").replace(/<[^>]*>/g, "");

/* ?cat= 값은 원료 목록 페이지(cosmetic · food)의 분류 번역을 우선 사용 */
const catDict = Object.assign({}, dict, dict["@pages/product/cosmetic.html"], dict["@pages/product/food.html"]);

const missing = {};
for (const f of files) {
  let html = fs.readFileSync(path.join(ROOT, f), "utf8");
  /* 언어별 블록 : 국문 원본 사이트와 영문 원본 사이트 내용이 다를 때
     data-lang="ko" 요소는 영문에서 빼고, data-lang="en" 요소(국문에서는 css 로 숨김)는 표시 (같은 태그가 안에 겹치지 않는 요소만) */
  html = html.replace(/[ \t]*<([a-z][a-z0-9]*)\b[^>]*\sdata-lang="ko"[^>]*>[\s\S]*?<\/\1>[ \t]*\r?\n?/g, "");
  html = html.replace(/(<[a-z][a-z0-9]*\b[^>]*?)\sdata-lang="en"/g, "$1");
  const segs = findSegments(html);
  /* 이 파일에만 쓰는 번역 (en.json 의 "@파일경로") 이 있으면 그것을 먼저 사용 */
  const local = dict["@" + f] || {};
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i];
    const tr = s.key in local ? local[s.key] : dict[s.key];
    if (tr === undefined) { (missing[f] = missing[f] || []).push(s.key); continue; }
    html = html.slice(0, s.start) + (s.kind === "text" ? tr : escAttr(tr)) + html.slice(s.end);
  }

  // 문서 언어
  html = html.replace(/<html lang="ko">/, '<html lang="en">');

  // 주소의 분류 값 (?cat=미백) → 영문 분류 값 (목록 페이지의 data-cat 번역과 같은 값)
  html = html.replace(/([?&]cat=)([^"#&]+)/g, (m, p, v) => {
    const k = decodeURIComponent(v);
    const tr = catDict[k];
    return tr ? p + encodeURIComponent(tr) : m;
  });

  // 원료 상세 퀵메뉴 문의 버튼 : 태블릿·모바일 원형 버튼에서는 "Contact" 만 (" Us" 는 PC 카드에서만, TDS 다운로드와 같은 방식)
  html = html.replace(/<strong>Contact Us<\/strong>(<span class="pd-quick__sub">)/g, '<strong>Contact<span class="pd-quick__pc"> Us</span></strong>$1');

  // 메인 링크
  html = html.replace(/main-ko\.html/g, "main-en.html");

  // 공통 조각(header 등)의 페이지 링크 : pages/ → en/
  if (f.startsWith("common/")) {
    html = html.replace(/(href=")pages\//g, "$1en/");
  }

  const out = path.join(ROOT, outPath(f));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

const n = Object.values(missing).reduce((a, b) => a + b.length, 0);
console.log("built", files.length, "files.", n ? "untranslated: " + n : "all translated.");
for (const [f, ks] of Object.entries(missing)) console.log(" ", f, ks.slice(0, 5));
