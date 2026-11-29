#!/usr/bin/env node
// scripts/decision-sweep.js
// 주요 결정의 소급 검토 표 — [PRO-31] ①②.
//
// 왜: 피봇·아키텍처 결정을 **기록**하는 경로(HISTORY · 원장)와 문서를 **종결·보관**하는 수단은 있었지만
//   둘을 잇는 절차가 없었다. 결정 뒤에도 옛 문서가 현행처럼 읽히고, 어느 문서가 무효인지는 에이전트가
//   세션마다 스스로 추론했다. 이 도구는 "이 결정이 건드리는 문서"를 한 장의 표로 모은다.
//
// 넘지 않는 선([PRO-31] §2):
//   · **읽기 전용.** 문서를 고치지도, 상태를 바꾸지도 않는다(`--out` 은 표 한 장을 쓰는 것뿐).
//   · **판정하지 않는다.** 처분 칸은 비워서 낸다 — 유지·수정·무력화·보관은 사람이 채운다([ADR-12]).
//     역참조는 "언급"이지 "의존"이 아니어서 오탐이 본질적이다. 그래서 후보일 뿐이다.
//   · **선언은 한 방향.** 결정 → 문서(`affects:`)만 정본이다. 문서 쪽 `superseded_by` 는 판정의 결과다.
//
// 후보 = 선언(`affects:`) ∪ 각 선언 대상의 영향권([TOOL-03] — 계보 자손 · 선언 자식 · 계약 소비자)
//        ∪ 본문 역참조(선언 대상의 `[ID]` 를 인용하는 문서).
// 역참조의 기본 범위는 **Schema · lessons** 다(사람 판정 2026-11-13): Wiki·append-only 까지 훑으면
//   표가 길어져 판정이 안 된다. 전체는 `--all`.
//
// 실행: node scripts/decision-sweep.js <결정 ID> [--affects "A, B"] [--all] [--json] [--out 파일] [--contract]
const fs = require('fs');
const path = require('path');
const { withContract, OUTCOME, toShellExit } = require('./gate-contract');
const { buildIndex, parseList, applyDerivedSupersession } = require('./zfs_index');
const { blastRadius } = require('./query');
const { parseId } = require('./zfs_util');
const { read: readLedger, stripFences, parseRefs, metaRows } = require('./ledger');
const { classify } = require('./permission-guard');
const { isTerminal } = require('./adapter');

const CONTRACT = {
  gate: 'Decision Sweep Gate (decision-sweep)',
  input: '결정 ID + 그 결정의 affects: 선언(원장 메타 행 · proposals frontmatter · --affects 초안) + ZFS 색인 + 평면 문서 본문',
  predicate: '선언이 1건 이상이고 선언 대상이 전부 색인에서 해소된다',
  scope: '후보를 **모으기만** 한다 — 문서가 실제로 낡았는지, 인용이 의존인지 단순 언급인지는 판정하지 않는다. 역참조 기본 범위는 Schema·lessons(--all 로 전체). 선언 대상의 자손을 인용하는 문서, ZFS ID 가 없는 문서(HANDOFF·가이드·README)는 보지 않는다',
  outcomes: ['PASS', 'CLARIFY'],
  failure_mode: '선언 0건 · 미해소 선언을 stderr 로 표면화하고 CLARIFY(3) — 차단하지 않는다. 문서는 어떤 경우에도 고치지 않는다',
};

const PROPOSALS_DIR = '.union-stack/proposals';
const DISPOSITIONS = ['유지', '수정', '무력화', '보관'];
const ID_TOKEN = /^[A-Z]{2,6}-[0-9][0-9a-z-]*$/;
// 한 문서가 여러 경로로 잡히면 강한 경로 하나만 남긴다 — 표에 같은 문서가 두 번 나오면 판정이 갈린다.
const VIA_RANK = { 선언: 0, 계보: 1, 계약: 2, 인용: 3 };
const keyOf = d => `${d.domain}-${d.id}`;

/** `affects` 값 → ID 목록(순수). 쉼표·공백 구분, 브래킷·따옴표는 벗긴다. ID 꼴이 아닌 토큰과 `up:` 참조는 버린다. */
function parseAffectsValue(v) { return parseRefs(v); }   // 파서는 ledger.js 한 벌

/**
 * 원장 텍스트 → 결정별 선언(순수). `blocks:` 와 같은 문법의 메타 행:
 *   `  - [ADR-70] affects: "PLAN-01a, ARCH-02"`
 * 귀속 ID 는 그 줄에서 `affects:` 앞의 마지막 `[ID]`. 없으면 버린다(잘못된 결정에 붙이지 않는다).
 * 펜스·인라인 코드는 인용이지 표식이 아니다([ADR-07] — 자기 도메인 용어를 다루는 레포의 자기언급 오염).
 */
function extractAffects(ledgerTxt) {
  return metaRows(ledgerTxt, 'affects').map(r => ({ id: r.id, affects: r.refs }));
}

/** 제안 문서 → `{id, affects}`(순수). **frontmatter 만** 본다 — 본문은 제안을 서술하는 산문이라 예시가 섞인다. */
function proposalAffects(txt) {
  const fm = String(txt || '').match(/^(?:\s|<!--[\s\S]*?-->)*---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return { id: null, affects: [] };
  const idm = fm[1].match(/^\s*id:\s*(\S+)\s*$/m);
  let affects = parseList(fm[1], 'affects').filter(x => ID_TOKEN.test(x));
  if (!affects.length) {
    const s = fm[1].match(/^[ \t]*affects:[ \t]*["'“]([^"'”]+)["'”][ \t]*$/m);
    if (s) affects = parseAffectsValue(s[1]);
  }
  return { id: idm ? idm[1] : null, affects: [...new Set(affects)] };
}

/** 권한 성격(순수) — 처분의 반영 방식이 여기서 갈린다(Schema = 승인 트레일러 · Wiki = 행 단위 · append-only = 파일 무수정). */
function permOf(file) {
  const c = classify(String(file).split('\\').join('/'));
  return c === 'schema' ? 'Schema' : c === 'append-only' ? 'append-only' : 'Wiki';
}

/** 역참조 기본 범위(순수) — Schema(계약·도메인 포함) + lessons. 진입 의례가 규범·사전경고로 싣는 층이다. */
function inDefaultCiteScope(file) {
  return permOf(file) === 'Schema' || /^\.union-stack\/reference\/lessons\//.test(String(file).split('\\').join('/'));
}

/**
 * 검토 표의 재료(순수). bodies: Map(file → 본문 텍스트) — 없는 파일은 인용 0 으로 본다.
 * 반환: { decision, declared, rows:[{key,file,status,tier,perm,via,cites,disposition}], unresolved, all }
 */
function sweep(decision, declared, index, bodies = new Map(), opts = {}) {
  const rows = new Map();
  const unresolved = [];
  const put = (d, via, cite) => {
    if (keyOf(d) === decision) return;                       // 결정 문서 자신은 후보가 아니다
    const cur = rows.get(d.file);
    if (cur) {
      if (VIA_RANK[via] < VIA_RANK[cur.via]) cur.via = via;
      if (cite && !cur.cites.includes(cite)) cur.cites.push(cite);
      return;
    }
    rows.set(d.file, { key: keyOf(d), file: d.file, status: d.status || null, tier: d.tier || null, perm: permOf(d.file),
      via, cites: cite ? [cite] : [], disposition: '' });
  };
  const targets = [];
  for (const key of declared) {
    const hit = index.filter(d => keyOf(d) === key);
    if (!hit.length) { unresolved.push(key); continue; }
    targets.push(key);
    hit.forEach(d => put(d, '선언'));
  }
  for (const key of targets) {
    const id = parseId(key);
    if (!id) continue;
    const br = blastRadius(id, index);
    const contractFiles = new Set(br.viaContract.map(x => x.file));
    for (const a of br.affected) {
      const d = index.find(x => x.file === a.file);
      if (d) put(d, contractFiles.has(a.file) ? '계약' : '계보');
    }
  }
  for (const d of index) {
    if (!opts.all && !inDefaultCiteScope(d.file)) continue;
    const txt = bodies.get(d.file);
    if (!txt) continue;
    const clean = stripFences(txt).join('\n');
    for (const key of targets) {
      if (keyOf(d) === key) continue;                        // 자기 인용
      if (clean.includes(`[${key}]`)) put(d, '인용', key);
    }
  }
  const sorted = [...rows.values()].sort((a, b) => VIA_RANK[a.via] - VIA_RANK[b.via] || a.key.localeCompare(b.key) || a.file.localeCompare(b.file));
  return { decision, declared: [...declared], rows: sorted, unresolved, all: !!opts.all };
}

/** 판정(순수) — 차단하지 않는다. 선언 0 · 미해소는 질문으로 남긴다([PRO-07]). */
function outcomeOf(r) {
  return (!r.declared.length || r.unresolved.length || (r.misplaced || []).length) ? OUTCOME.CLARIFY : OUTCOME.PASS;
}

/** 검토 표(순수, 마크다운). 처분 칸은 비워서 낸다. */
function render(r) {
  const head = [
    `# 소급 검토 표 — [${r.decision}]`,
    '',
    `- 선언(affects): ${r.declared.length ? r.declared.map(k => `[${k}]`).join(' ') : '(없음)'}`,
    `- 역참조 범위: ${r.all ? '평면 전체(--all)' : 'Schema · lessons(기본 — 전체는 --all)'}`,
    `- 처분: ${DISPOSITIONS.join(' / ')}. **빈 칸은 유지가 아니라 미결이다** — 안 본 것과 보고 유지한 것을 구분한다.`,
    '- 인용은 언급일 뿐 의존이 아닐 수 있다. 후보이지 판정이 아니다.',
    '',
    '| 문서 | 상태 | tier | 권한 | 경로 | 처분 |',
    '|---|---|---|---|---|---|',
  ];
  const body = r.rows.map(x => {
    const via = x.via === '인용' ? `인용 ${x.cites.map(c => `[${c}]`).join(' ')}` : x.via;
    const perm = x.perm === 'append-only' ? 'append-only (유지 / 무력화만 · 파일 무수정)' : x.perm;
    return `| [${x.key}] ${x.file} | ${x.status || '(없음)'} | ${x.tier || '—'} | ${perm} | ${via} | |`;
  });
  const tail = r.unresolved.length ? ['', `미해소 선언(색인에 없음): ${r.unresolved.map(k => `[${k}]`).join(' ')}`] : [];
  return [...head, ...(body.length ? body : ['| (후보 없음) | | | | | |']), ...tail].join('\n');
}

/** 평면의 모든 영향 선언(얇은 FS 층) — 원장 메타 행 ∪ 제안 frontmatter. 같은 결정은 합친다. 반환: [{id, affects}] */
function allDeclarations(root) {
  const out = extractAffects(readLedger(root)).map(d => ({ id: d.id, affects: [...d.affects] }));
  const pdir = path.join(root, PROPOSALS_DIR);
  if (fs.existsSync(pdir)) {
    for (const e of fs.readdirSync(pdir)) {
      if (!e.endsWith('.md') || /_GUIDE\.md$/.test(e)) continue;
      let p;
      try { p = proposalAffects(fs.readFileSync(path.join(pdir, e), 'utf8')); } catch { continue; }
      if (!p.id || !p.affects.length) continue;
      const prev = out.find(o => o.id === p.id);
      if (prev) p.affects.forEach(a => { if (!prev.affects.includes(a)) prev.affects.push(a); });
      else out.push({ id: p.id, affects: [...p.affects] });
    }
  }
  return out;
}

/**
 * 미검토 결정(순수) — [PRO-31] ⑥. 선언은 했는데 소급 검토가 끝나지 않은 결정을 센다. **판정이 아니라 계기판**이다.
 *   미검토 = 검토 기록이 없고 **그리고** 선언 대상 중 비종결 문서가 남아 있다.
 *   · 검토 기록 = 그 결정 ID 를 인용하는 분석 기록(`ANL-*`). 채운 검토 표를 거기 남기는 것이 절차다(project 가이드).
 *     기록이 있으면 대상이 비종결이어도 미검토가 아니다 — "유지"로 판정했을 수 있다.
 *   · 대상이 전부 종결이면 기록이 없어도 끝난 것으로 본다(할 일이 남지 않았다).
 *   · 색인에 없는 대상만 가진 결정은 미검토가 아니라 **미해소**로 따로 낸다.
 * records: 분석 기록 본문 배열. 반환: { declared, pending:[{id, open}], unresolved:[{id, missing}] }
 */
function sweepBacklog(decls, index, records = []) {
  const cited = records.map(t => stripFences(t).join('\n'));
  const pending = [], unresolved = [];
  for (const { id, affects } of decls) {
    const missing = [], open = [];
    for (const key of affects) {
      const hit = index.filter(d => keyOf(d) === key);
      if (!hit.length) { missing.push(key); continue; }
      if (hit.some(d => !isTerminal(d.status))) open.push(key);
    }
    if (missing.length) unresolved.push({ id, missing });
    if (open.length && !cited.some(t => t.includes(`[${id}]`))) pending.push({ id, open });
  }
  return { declared: decls.length, pending, unresolved };
}

/** 미검토 결정 수집(얇은 FS 층) — health 가 쓴다. 쓰지 않는다. */
function gatherBacklog(root = path.resolve(__dirname, '..')) {
  const index = buildIndex(root);
  const records = [];
  for (const d of index.filter(x => x.domain === 'ANL')) {
    try { records.push(fs.readFileSync(path.join(root, d.file), 'utf8')); } catch { /* 읽기 실패 = 기록 없음 */ }
  }
  return sweepBacklog(allDeclarations(root), index, records);
}

/** 얇은 FS 층 — 선언을 읽고 색인·본문을 모아 sweep 에 넘긴다. 쓰지 않는다. */
function gather(root = path.resolve(__dirname, '..'), decision, opts = {}) {
  let declared = [];
  if (opts.affects) declared = parseAffectsValue(opts.affects);
  else {
    const mine = allDeclarations(root).find(o => o.id === decision);
    if (mine) declared = mine.affects;
  }
  const index = buildIndex(root);   // 파생 무력화(supersedes:)가 이미 적용된 색인 — 표의 상태 칸에 그대로 보인다
  const bodies = new Map();
  for (const d of index) {
    try { bodies.set(d.file, fs.readFileSync(path.join(root, d.file), 'utf8')); } catch { /* 읽기 실패 = 인용 0 */ }
  }
  const r = sweep(decision, declared, index, bodies, { all: !!opts.all });
  // `supersedes:` 는 append-only 문서 전용이다([PRO-31] ③). 수정 가능한 문서를 적으면 표시가 붙지 않는다 — 조용히 넘기지 않는다.
  const { ignored } = applyDerivedSupersession(index.map(d => ({ ...d })), readLedger(root), f => classify(f) === 'append-only');
  r.misplaced = [...new Set(ignored.filter(x => x.decision === decision).map(x => x.key))];
  return r;
}

function run(argv = process.argv.slice(2), root = path.resolve(__dirname, '..')) {
  const val = k => { const i = argv.indexOf(k); return i < 0 ? null : argv[i + 1]; };
  const skip = new Set([val('--affects'), val('--out')].filter(Boolean));
  const decision = argv.find(a => !a.startsWith('--') && !skip.has(a));
  if (!decision || !ID_TOKEN.test(decision)) {
    console.error('사용법: node scripts/decision-sweep.js <결정 ID> [--affects "A, B"] [--all] [--json] [--out 파일]');
    return OUTCOME.CLARIFY;
  }
  const r = gather(root, decision, { affects: val('--affects'), all: argv.includes('--all') });
  const outcome = outcomeOf(r);
  if (argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else {
    const md = render(r);
    const out = val('--out');
    if (out) { fs.writeFileSync(path.resolve(out), md + '\n'); console.log(`decision-sweep: 표 ${r.rows.length}행 → ${out}`); }
    else console.log(md);
  }
  if (!r.declared.length) {
    console.error(`\ndecision-sweep: [${decision}] 에 affects 선언이 없다 — 원장 메타 행(\`- [${decision}] affects: "…"\`)이나 제안 frontmatter 에 적거나, --affects 로 초안을 줘라.`);
  }
  if (r.unresolved.length) {
    console.error(`\ndecision-sweep: 선언 대상이 색인에 없다 — ${r.unresolved.join(', ')} (오타인가, 이미 지워진 문서인가?)`);
  }
  if ((r.misplaced || []).length) {
    console.error(`\ndecision-sweep: supersedes: 에 수정 가능한 문서가 있다 — ${r.misplaced.join(', ')}. 그 선언은 append-only 문서 전용이라 표시가 붙지 않는다. 문서 frontmatter 에 \`status: Superseded\` · \`superseded_by: ${decision}\` 로 적어라.`);
  }
  return outcome;
}

module.exports = { allDeclarations, sweepBacklog, gatherBacklog, parseAffectsValue, extractAffects, proposalAffects, permOf, inDefaultCiteScope, sweep, outcomeOf, render, gather, run, CONTRACT, DISPOSITIONS };

if (require.main === module) process.exit(toShellExit(withContract(CONTRACT, run)()));
