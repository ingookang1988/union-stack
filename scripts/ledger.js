// scripts/ledger.js
// 원장 저장소의 **경로 정본** — 머리(`archive_ledger.md`) + 회전본(`archive_ledger/ADR-a_b.md`).
//
// 왜 모듈 하나인가([PRO-18] §3-3): 원장을 읽는 곳이 5군데(`ref-linter` 행 앵커 · `blocks-index`
// 차단 표식 · `dashboard` 시간축 · `health` 동기화 관측 · `leakage-guard` 누설 스캔)인데 전부
// 단일 경로를 하드코딩하고 있었다. 회전은 이들에게 **보이지 않아야** 하므로 경로 지식을 한 벌로
// 모은다 — 실측상 안 모으면 회전이 유령 참조 24종과 **차단 표식 6→0**을 만든다.
//
// 회전의 불변식([PRO-18] §2): append-only 가 지키는 것은 "줄이 파일에서 사라지지 않는 것"이 아니라
// **"항목이 기록에서 사라지지 않는 것"**이다. 그래서 회전본은 삭제 대상이 아니라 *같은 저장소의
// 다른 조각*이고, `read()` 가 그 조각들을 문서 순서로 다시 이어 붙여 소비자에게 하나로 보인다.
const fs = require('fs');
const path = require('path');

const HEAD = '.union-stack/archive_ledger.md';
const DIR = '.union-stack/archive_ledger';
// 회전본 파일명 — `ADR-<첫>_<끝>.md`. 첫 번호로 정렬하므로 이름이 곧 순서다.
const SHARD_RE = /^ADR-(\d+)_(\d+)\.md$/;

/** 경로가 원장 저장소인가(순수) — 가드의 append-only 판정이 쓴다. `_GUIDE.md` 는 저장소가 아니다. */
function isLedgerStore(p) {
  const s = String(p).split('\\').join('/');
  if (s === HEAD) return true;
  const m = s.startsWith(`${DIR}/`) && s.slice(DIR.length + 1);
  return !!m && SHARD_RE.test(m);
}

/** 회전본 목록(오래된 것부터). 디렉터리가 없으면 빈 배열 — **부재는 정상**(회전 전). */
function shards(root) {
  let entries = [];
  try { entries = fs.readdirSync(path.join(root, DIR)); } catch { return []; }
  return entries
    .map(e => ({ e, m: e.match(SHARD_RE) }))
    .filter(x => x.m)
    .sort((a, b) => Number(a.m[1]) - Number(b.m[1]))
    .map(x => `${DIR}/${x.e}`);
}

/** 원장을 이루는 파일 전부(회전본 → 머리 순). 머리는 항상 마지막 = 최신. */
function files(root = path.resolve(__dirname, '..')) {
  const out = shards(root);
  if (fs.existsSync(path.join(root, HEAD))) out.push(HEAD);
  return out;
}

/** 원장 전문(문서 순서로 이어 붙임). 소비자는 파일이 몇 개인지 알 필요가 없다. */
function read(root = path.resolve(__dirname, '..')) {
  return files(root)
    .map(rel => { try { return fs.readFileSync(path.join(root, rel), 'utf8'); } catch { return ''; } })
    .join('\n');
}

/**
 * 펜스 코드블록(```)과 인라인 코드 스팬을 지운 줄 배열(순수).
 * ⚠ 존재 이유: [ADR-07] — 자기 도메인 용어를 다루는 레포에서 문자열 매칭 계측은 **항상** 자기 언급에
 *   오염된다. 실측 재현: [PRO-14] §3 의 *가공 예시* 표식이 실제 항목으로 집계됐다.
 * 원장 표식을 읽는 곳(차단 색인 · 영향 선언 · 무력화 파생)이 전부 이 한 벌을 쓴다.
 */
function stripFences(txt) {
  let fenced = false;
  return String(txt || '').split(/\r?\n/).map(l => {
    if (/^\s*```/.test(l)) { fenced = !fenced; return ''; }
    if (fenced) return '';
    return l.replace(/`[^`]*`/g, ''); // 인라인 코드 스팬도 인용이지 표식이 아니다
  });
}

const REF_TOKEN = /^[A-Z]{2,6}-[0-9][0-9a-z-]*$/;
const LINE_ID_RE = /\[([A-Z]{2,6}-[0-9A-Za-z-]+)\]/g;

/** 참조 목록 값 → `DOMAIN-ID` 배열(순수). 쉼표·공백 구분, 브래킷·따옴표는 벗기고 ID 꼴이 아닌 토큰(`up:` 포함)은 버린다. */
function parseRefs(v) {
  const out = [];
  for (const t of String(v || '').split(/[\s,]+/)) {
    const id = t.replace(/^["'[]+|["'\]]+$/g, '');
    if (REF_TOKEN.test(id) && !out.includes(id)) out.push(id);
  }
  return out;
}

/**
 * 원장의 **참조 목록 메타 행**(순수) — `  - [ADR-70] <key>: "PLAN-01a, ARCH-02"`. `blocks:` 와 같은 문법([PRO-31]).
 * 귀속 ID 는 그 줄에서 `<key>:` 앞의 마지막 `[ID]`. 없으면 버린다(잘못된 결정에 붙이지 않는다).
 * 같은 결정의 행이 여럿이면 합친다 — 원장은 append-only 라 선언을 고치는 길은 **덧붙이기**뿐이다.
 * 반환: [{id, refs}] (문서 순서).
 */
function metaRows(txt, key) {
  const re = new RegExp(`(?:^|[\\s·])${key}: *["“]([^"”]+)["”]`);
  const out = [];
  for (const raw of stripFences(txt)) {
    const m = raw.match(re);
    if (!m) continue;
    const ids = [...raw.slice(0, m.index).matchAll(LINE_ID_RE)].map(x => x[1]);
    if (!ids.length) continue;
    const refs = parseRefs(m[1]);
    if (!refs.length) continue;
    const id = ids[ids.length - 1];
    const prev = out.find(o => o.id === id);
    if (prev) refs.forEach(r => { if (!prev.refs.includes(r)) prev.refs.push(r); });
    else out.push({ id, refs });
  }
  return out;
}

module.exports = { HEAD, DIR, SHARD_RE, isLedgerStore, shards, files, read, stripFences, parseRefs, metaRows };
