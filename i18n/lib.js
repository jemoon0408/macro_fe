/* 영문 번역 도구 공통 : HTML 에서 번역할 한글 문장 단위(run) 찾기 */
"use strict";
const HANGUL = /[가-힣ㄱ-ㆎ]/;
const INLINE = new Set(["br", "strong", "em", "b", "sup", "sub", "small", "u", "mark", "span", "abbr", "time"]);
const ATTRS = ["alt", "title", "aria-label", "placeholder", "content", "data-cat", "data-filter-btn", "data-keywords", "value", "label", "data-empty"];

function tokenize(html) {
  const re = /<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<\/?[a-zA-Z][^>]*>|<!DOCTYPE[^>]*>/gi;
  const out = [];
  let last = 0, m;
  while ((m = re.exec(html))) {
    if (m.index > last) out.push({ t: "text", s: html.slice(last, m.index), i: last });
    const s = m[0];
    let kind = "tag", name = "";
    if (s.startsWith("<!--")) kind = "comment";
    else if (/^<(script|style)\b/i.test(s)) kind = "raw";
    else if (/^<!/.test(s)) kind = "raw";
    else name = s.match(/^<\/?([a-zA-Z0-9-]+)/)[1].toLowerCase();
    out.push({ t: kind, s, i: m.index, name });
    last = m.index + s.length;
  }
  if (last < html.length) out.push({ t: "text", s: html.slice(last), i: last });
  return out;
}

const norm = (s) => s.replace(/\s+/g, " ").trim();

/* 반환 : [{start, end, key}] — 텍스트 런 · 속성값 */
function findSegments(html) {
  const toks = tokenize(html);
  const segs = [];
  // 1) 텍스트 런
  let run = [];
  const flush = () => {
    // 앞뒤 태그 · 공백 제거
    while (run.length && (run[0].t !== "text" || !run[0].s.trim())) run.shift();
    while (run.length && (run[run.length - 1].t !== "text" || !run[run.length - 1].s.trim())) run.pop();
    if (run.length) {
      const a = run[0], b = run[run.length - 1];
      let start = a.i + (a.s.length - a.s.trimStart().length);
      let end = b.i + b.s.trimEnd().length;
      const raw = html.slice(start, end);
      if (HANGUL.test(raw.replace(/<[^>]*>/g, ""))) segs.push({ start, end, key: norm(raw), kind: "text" });
    }
    run = [];
  };
  for (const t of toks) {
    if (t.t === "text" || (t.t === "tag" && INLINE.has(t.name))) run.push(t);
    else flush();
  }
  flush();
  // 2) 속성
  for (const t of toks) {
    if (t.t !== "tag") continue;
    const are = /\s([a-zA-Z-:]+)="([^"]*)"/g;
    let m;
    while ((m = are.exec(t.s))) {
      if (!ATTRS.includes(m[1].toLowerCase()) || !HANGUL.test(m[2])) continue;
      const vstart = t.i + m.index + m[0].length - 1 - m[2].length;
      segs.push({ start: vstart, end: vstart + m[2].length, key: norm(m[2]), kind: "attr:" + m[1] });
    }
  }
  return segs.sort((x, y) => x.start - y.start);
}

module.exports = { tokenize, findSegments, HANGUL, norm };
