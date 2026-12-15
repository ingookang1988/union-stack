#!/usr/bin/env node
// scripts/context-budget.js
// 부트스트랩 컨텍스트 경제학 — "가장 작은 고신호 집합"(context engineering 1원칙)을 *측정 가능*하게 만든다.
// 세션 시작 시 주입되는 정적 컨텍스트(project + 활성 profile + HANDOFF)의 토큰을 추정하고
// 단계별 예산 상한과 대조한다. 초과 시 WARN — 하네스가 막으려던 context-rot의 자가 유발을 조기 경고.
// read-only·zero-dep. 실행: node scripts/context-budget.js [--json]
//
// 한계(정직히): 실 토크나이저가 아닌 문자 기반 근사다. 단 **스크립트별 계수**를 쓴다 —
//   라틴 ~4자/토큰, 한글·CJK·가나 ~1.5자/토큰. 단일 char/4는 한국어를 2~3배 *과소평가*해
//   "예산 내"를 낙관적으로 보고했다(이 레포는 문서 다수가 한국어라 직접 영향).
const fs = require('fs');
const path = require('path');
const { load: loadAdapter } = require('./adapter');

// 단계별 예산(토큰) — 부트스트랩이 비대해지면 분할/요약/링크-위임(extreme compression) 신호.
const BUDGETS = {
  project: 2000,   // IDENTITY(경계·어휘) + HISTORY(전략 분기점)
  profile: 800,    // 활성 user + agent 선호
  handoff: 1500,   // 세션 이어달리기(최신 1개)
};
const TOTAL_CAP = 4000; // 정적 부트스트랩 총합 목표

// --- 범위 비례 문서의 구간([PRO-36] ③) — 고정 상한 하나 대신 **목표**(넘으면 INFO)와 **경고**(넘으면 CLARIFY) ---
// 상시 필수(project·profile)는 구간이 없다(목표 = 경고). 범위에 따라 커져야 하는 문서만 구간을 갖는다.
// 수치는 측정 전 추정이다([PRO-36] §8-1) — adapter.json budgets 로 덮는다([ADR-29]).
const WARN = { handoff: 2500 };
const PER_PLAN = 100;                               // 묶음 실행 중·검토 대기 중인 HANDOFF: 범위의 PLAN 1개당
const WO_BAND = { target: 1500, warn: 2000 };       // 자주 넘으면 문서를 줄이지 말고 WO 를 나눈다
const BUNDLE_BAND = { target: 1500, perWo: 60 };    // 묶음 문서([PRO-35]): 포함 WO 1건당

// 스크립트별 문자/토큰 계수. CJK 계열은 현행 토크나이저에서 대략 1~2자당 1토큰이라 1.5로 잡는다.
const CJK_RE = /[가-힣ᄀ-ᇿ㄰-㆏぀-ヿ一-鿿㐀-䶿豈-﫿]/g;
const CHARS_PER_TOKEN = { cjk: 1.5, latin: 4 };

/** 거친 토큰 추정(스크립트 혼재 대응). 절대값이 아니라 추세·예산 대비를 본다. */
function estimateTokens(text) {
  const t = text || '';
  const cjk = (t.match(CJK_RE) || []).length;
  return Math.ceil(cjk / CHARS_PER_TOKEN.cjk + (t.length - cjk) / CHARS_PER_TOKEN.latin);
}

/** 유효 예산: 기본값 위에 adapter.json budgets(project·profile·handoff·total)를 덮는다([ADR-29] — 포크가 아니라 설정). */
function budgetsFor(root = path.resolve(__dirname, '..')) {
  const b = (loadAdapter(root).budgets) || {};
  return { ...BUDGETS, total: TOTAL_CAP, ...b };
}

/**
 * 구간(순수) — adapter budgets + 묶음 범위 → { project, profile, handoff, wo: {target, warn}, total: {target, warn} }.
 * 어답터가 목표만 덮었으면 경고 = 그 목표다(종전 동작 그대로 — 이미 재캘리브레이션한 어답터는 영향 없음, [PRO-36] §8-5).
 * scopePlans: 진행 중이거나 검토를 기다리는 묶음의 PLAN 수 — HANDOFF 목표·경고에 PLAN 1개당 PER_PLAN 을 더한다.
 * 손으로 상한을 올리는 칸은 없다: 비례 조건은 문서 frontmatter 의 사실에서만 읽는다.
 */
function bandsOf(b = {}, { scopePlans = 0 } = {}) {
  const pos = v => Number.isFinite(v) && v > 0;
  const band = (k, dflt, dfltWarn) => {
    const target = pos(b[k]) ? b[k] : dflt;
    const warn = pos(b[k + 'Warn']) ? b[k + 'Warn'] : (pos(b[k]) ? target : (dfltWarn || target));
    return { target, warn: Math.max(warn, target) };
  };
  const project = band('project', BUDGETS.project), profile = band('profile', BUDGETS.profile);
  const handoff = band('handoff', BUDGETS.handoff, WARN.handoff);
  const extra = PER_PLAN * Math.max(0, scopePlans | 0);
  handoff.target += extra; handoff.warn += extra; handoff.proportional = extra;
  const wo = band('wo', WO_BAND.target, WO_BAND.warn);
  const tTarget = pos(b.total) ? b.total : TOTAL_CAP;
  const tWarn = pos(b.totalWarn) ? b.totalWarn : (pos(b.total) ? tTarget : project.warn + profile.warn + handoff.warn);
  return { project, profile, handoff, wo, total: { target: tTarget + extra, warn: Math.max(tWarn, tTarget + extra) } };
}

/** 묶음 문서의 목표(순수) — 포함 WO 1건당 BUNDLE_BAND.perWo. 경고선은 없다(목표를 넘으면 INFO). */
function bundleTarget(woCount = 0) { return BUNDLE_BAND.target + BUNDLE_BAND.perWo * Math.max(0, woCount | 0); }

/**
 * 순수: 섹션별 {name, tokens, budget[, warn]} → 평가 리포트. (FS 비의존 → 테스트 용이)
 * warn 이 있으면 구간 판정([PRO-36] ③): 목표 이하 OK · 목표~경고 INFO · 경고 초과 OVER. 없으면 종전대로 목표 초과 = OVER.
 * over 는 경고 초과만 센다 — 목표를 넘은 것은 info 로 따로 낸다(차단도 경고도 아니다).
 */
function computeBudget(sections, totalCap = TOTAL_CAP, totalWarn = totalCap) {
  const st = (tokens, target, warn) => (!target || tokens <= target ? 'OK' : tokens <= warn ? 'INFO' : 'OVER');
  const rows = sections.map(s => {
    const warn = s.warn && s.warn > s.budget ? s.warn : s.budget;
    return { name: s.name, tokens: s.tokens, budget: s.budget, warn, status: st(s.tokens, s.budget, warn) };
  });
  const total = rows.reduce((a, r) => a + r.tokens, 0);
  const tw = Math.max(totalWarn || totalCap, totalCap);
  const totalStatus = st(total, totalCap, tw);
  const over = rows.filter(r => r.status === 'OVER').length + (totalStatus === 'OVER' ? 1 : 0);
  const info = rows.filter(r => r.status === 'INFO').length + (totalStatus === 'INFO' ? 1 : 0);
  return { rows, total, totalCap, totalWarn: tw, totalStatus, over, info, healthy: over === 0 };
}

function readIf(root, rel) {
  const p = path.join(root, rel);
  try { return fs.statSync(p).isFile() ? fs.readFileSync(p, 'utf8') : ''; } catch { return ''; }
}
// 디렉터리에서 패턴에 맞는 .md를 모아 텍스트 합산(활성 *.local.md 우선, 없으면 *_example.md).
function readDir(root, rel, match) {
  const abs = path.join(root, rel);
  let txt = '';
  try {
    const all = fs.readdirSync(abs).filter(e => e.endsWith('.md') && match.test(e));
    const local = all.filter(e => e.endsWith('.local.md'));
    (local.length ? local : all).forEach(e => { txt += readIf(root, `${rel}/${e}`); });
  } catch { /* 없음 */ }
  return txt;
}

// --- advisory: AGENTS.md 계측 + PRO `injects:` 대조([PRO-28] ⑤ 판정 2026-10-18, [WO-28a-6]) ---
// AGENTS.md 는 가장 큰 상시 주입 표면이지만 예산(게이트·상한)은 [PRO-13] §4-4 인간 판정 전이다.
// 그래서 총합·over·exit code 에 넣지 않고 수치만 보인다(회귀 0).
const MARKER_RE = /<!--\s*([\w-]+):begin[\s\S]*?<!--\s*\1:end\s*-->/g;

/** 순수: AGENTS.md 텍스트 → {tokens, markers(생성 블록 토큰), blocks} | null(없음). */
function measureAgents(text) {
  if (!text) return null;
  const blocks = text.match(MARKER_RE) || [];
  return { tokens: estimateTokens(text), markers: blocks.reduce((a, b) => a + estimateTokens(b), 0), blocks: blocks.length };
}

/** 순수: frontmatter `injects:` 값 → {tok, reason} | {error}. 형식: "+N tok — 이유". */
function parseInjects(raw) {
  const v = String(raw || '').trim().replace(/^["']|["']$/g, '').trim();
  if (!v) return { error: '빈 값' };
  const m = v.match(/^\+?(\d+)\s*tok\s*[—–-]\s*(\S.*)$/);
  return m ? { tok: Number(m[1]), reason: m[2].trim() } : { error: `형식 오류 — "+N tok — 이유" 가 아니다: ${v}` };
}

/** proposals/PRO-*.md 의 `injects:` 를 모은다. 필드 없음 = 신고 0(소급 없음). */
function gatherInjects(root = path.resolve(__dirname, '..')) {
  const rel = '.union-stack/proposals';
  const declared = [], clarify = [];
  let files = [];
  try { files = fs.readdirSync(path.join(root, rel)).filter(e => /^PRO-.*\.md$/.test(e)); } catch { /* 없음 */ }
  for (const f of files) {
    const fm = (readIf(root, `${rel}/${f}`).match(/^[\s\S]*?^---\r?\n([\s\S]*?)\r?\n---/m) || [])[1] || '';
    const line = fm.match(/^injects:[ \t]*(.*)$/m);
    if (!line) continue;
    const id = (f.match(/^(PRO-\d+[a-z]?)/) || [])[1] || f;
    const p = parseInjects(line[1]);
    (p.error ? clarify : declared).push({ id, ...p });
  }
  return { declared, clarify, sum: declared.reduce((a, d) => a + d.tok, 0) };
}

/**
 * 진행 중이거나 검토를 기다리는 묶음([PRO-35] ② — sprint/WF-*.md, status Active·Verifying)의 범위(읽기 전용).
 * 반환 { plans, wos, bundles:[id] } — 비례 증분([PRO-36] ③)의 유일한 근거다. 묶음이 닫히면 0 으로 돌아간다(HANDOFF 는 다시 ID 만 남긴다).
 */
function bundleScope(root = path.resolve(__dirname, '..')) {
  const out = { plans: 0, wos: 0, bundles: [] };
  let files = [];
  try { files = fs.readdirSync(path.join(root, '.union-stack/sprint')).filter(e => /^WF-.*\.md$/.test(e)); } catch { return out; }
  const { parseRefList } = require('./zfs_index'); // 늦은 require — 색인 계층은 이 모듈을 읽지 않지만 순환 여지를 두지 않는다.
  for (const f of files) {
    const fm = (readIf(root, `.union-stack/sprint/${f}`).match(/^(?:\s|<!--[\s\S]*?-->)*---\r?\n([\s\S]*?)\r?\n---/) || [])[1];
    if (!fm) continue;
    const status = ((fm.match(/^status:[ \t]*(\S+)/m) || [])[1] || '');
    if (!['Active', 'Verifying'].includes(status)) continue;
    out.plans += parseRefList(fm, 'scope').filter(r => r.startsWith('PLAN-')).length;
    out.wos += parseRefList(fm, 'wos').filter(r => r.startsWith('WO-')).length;
    out.bundles.push((f.match(/^(WF-[0-9][0-9a-z-]*)/) || [])[1] || f);
  }
  return out;
}

function gather(root = path.resolve(__dirname, '..')) {
  const projectTxt = readDir(root, '.union-stack/project', /^IDENTITY.*\.md$/) + readIf(root, '.union-stack/project/HISTORY.md');
  const profileTxt = readDir(root, '.union-stack/profile/human', /^(user|team|org)/) + readDir(root, '.union-stack/profile/agent', /^agent/);
  // Lazy loading avoids a module-load cycle with profile-resolve's estimateTokens import.
  const selected = fs.existsSync(path.join(root, '.union-stack/profile/active.local.json'))
    ? require('./profile-resolve').resolve(root) : null;
  const handoffTxt = readIf(root, '.union-stack/sprint/HANDOFF.md');
  const scope = bundleScope(root);
  const bands = bandsOf(loadAdapter(root).budgets || {}, { scopePlans: scope.plans });
  const r = computeBudget([
    { name: 'project', tokens: estimateTokens(projectTxt), budget: bands.project.target, warn: bands.project.warn },
    { name: 'profile', tokens: selected ? (selected.budget?.profile || 0) : estimateTokens(profileTxt), budget: bands.profile.target, warn: bands.profile.warn },
    { name: 'handoff', tokens: estimateTokens(handoffTxt), budget: bands.handoff.target, warn: bands.handoff.warn },
  ], bands.total.target, bands.total.warn);
  r.bands = bands;
  r.scope = scope;
  r.advisory = { agents: measureAgents(readIf(root, 'AGENTS.md')), injects: gatherInjects(root) };
  r.movable = gatherMovable(root, handoffTxt);
  if (selected) r.advisory.profile = { diagnostics: selected.diagnostics, task: 'unspecified; task-scoped increments measured by profile-resolve --task' };
  return r;
}

/**
 * 이동 가능분([PRO-36] ④⑤) — "옮길 수 있는데 안 옮긴 양". 옮길 곳이 정해진 항목만 센다:
 *   tools-index  도구 색인에서 줄 길이 상한을 넘은 줄(넘은 글자만큼) → 카드의 한 줄 요약을 고쳐 쓴다.
 *   handoff      3세션 넘게 머문 인계 항목 → WO · 원장 · 교훈 후보 · 삭제 중 하나.
 * 반환 { items:[{kind, id, tokens, note}], total }. 계측 실패(도구 부재·git 없음)는 0 으로 둔다 — 못 잰 것을 넘침으로 쓰지 않는다.
 */
function gatherMovable(root, handoffTxt) {
  const items = [];
  try {
    const ti = require('./tools-index');
    for (const l of ti.overlong(ti.gather(root))) items.push({ kind: 'tools-index', id: l.id, tokens: estimateTokens(l.excess), note: `${l.length}자 > ${ti.LINE_MAX}` });
  } catch { /* 도구 색인 없음 */ }
  try {
    const hl = require('./handoff-linter');
    for (const s of hl.staleItems(handoffTxt, hl.priorHandoffs(root))) items.push({ kind: 'handoff', id: s.item.slice(0, 40), tokens: estimateTokens(s.item), note: `${s.sessions}세션 체류` });
  } catch { /* 인계 이력 없음 */ }
  return { items, total: items.reduce((a, i) => a + i.tokens, 0) };
}

function run(root) {
  const r = gather(root);
  if (process.argv.includes('--json')) { console.log(JSON.stringify(r, null, 2)); return r.over ? 1 : 0; }
  // 보고는 세 묶음([PRO-36] ⑤): 범위 비례(목표/경고) · 이동 가능분(옮길 곳이 정해진 초과) · 상시 필수(참고 — 총량 상한 없음).
  const sym = { OK: '✓', INFO: '·', OVER: '!' };
  const band = (t, w) => (w > t ? `목표 ${t} · 경고 ${w}` : `예산 ${t}`);
  console.log('# union-stack context budget (정적 부트스트랩 주입)\n');
  console.log('## 1. 범위 비례 — 목표를 넘으면 INFO, 경고를 넘으면 CLARIFY\n');
  for (const row of r.rows) console.log(`  ${sym[row.status]} ${row.name.padEnd(10)} ${String(row.tokens).padStart(5)} tok  / ${band(row.budget, row.warn)}`);
  if (r.scope && r.scope.plans) console.log(`    (handoff 비례 증분 +${r.bands.handoff.proportional} — 진행 중 묶음 ${r.scope.bundles.join(' ')} 의 PLAN ${r.scope.plans}개)`);
  console.log(`\n  ${sym[r.totalStatus]} 총합 ${r.total} tok / ${band(r.totalCap, r.totalWarn)}`);
  console.log(r.over
    ? '\n경고 초과 — 자르지 말고 라우팅하라([PRO-13] §3): 결정→원장 · 반복 함정→교훈 · 과정·측정값→실행 일지·회차 기록.'
    : r.info ? '\n목표를 넘었으나 경고 아래다 — 범위가 커서인가, 옮길 것이 남아서인가(아래 2번을 먼저 본다).'
      : '\n목표 내. (작업별 Upward Fetching 증분은 별도 — 계보 깊이에 비례)');
  const mv = r.movable || { items: [], total: 0 };
  console.log(`\n## 2. 이동 가능분 — 옮길 수 있는데 안 옮긴 양: ${mv.total} tok (${mv.items.length}건)\n`);
  for (const i of mv.items) console.log(`  ? ${i.kind.padEnd(11)} ${i.id} — ${i.note} (~${i.tokens} tok)`);
  if (!mv.items.length) console.log('  ✓ 없음');
  const { agents, injects } = r.advisory;
  console.log('\n## 3. 상시 필수 (참고 — 총량 상한 없음. 더할 때는 "온디맨드로 읽으면 늦는가"를 injects 에 적는다, [PRO-36] ②)\n');
  console.log(agents
    ? `  · AGENTS.md   ${String(agents.tokens).padStart(5)} tok  (생성 마커 블록 ${agents.blocks}개 ${agents.markers} tok)`
    : '  · AGENTS.md   없음');
  console.log(`  · injects 신고 ${injects.declared.length}건 합 +${injects.sum} tok`);
  for (const d of injects.declared) console.log(`      ${d.id}  +${d.tok} tok — ${d.reason}`);
  for (const c of injects.clarify) console.log(`  ? ${c.id} injects: ${c.error}`);
  return r.over ? 1 : 0;
}

module.exports = { estimateTokens, computeBudget, bandsOf, bundleTarget, bundleScope, gatherMovable, gather, budgetsFor, measureAgents, parseInjects, gatherInjects, BUDGETS, TOTAL_CAP, WARN, PER_PLAN, WO_BAND, BUNDLE_BAND, CHARS_PER_TOKEN };

if (require.main === module) process.exit(run());
