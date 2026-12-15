#!/usr/bin/env node
// scripts/direction-check.js
// 방향 확인([PRO-35] ⓪) — 실행 묶음을 고르기 **전에** 상위 축(정체성 · 로드맵)이 채워져 있는지 사실만 계산한다.
//
// 종전의 진입 전제(check-prereqs)는 정체성 문서의 **존재**만 봤다. 예시·TODO 가 그대로 남았는지, 활성 마일스톤이 있는지,
// 열린 PLAN 이 어느 마일스톤에 닿는지는 보지 않았다 — 그래서 "무엇을 향해 돌리는가"를 묻는 계기가 없었다.
//
// 하는 것(읽기 전용): ① 정체성 문서의 잔존 표식(예시 파일 · 예시 표식 · TODO) ② 활성 PHASE 와 그 exit gate 유무
//                    ③ 열린 PLAN 의 PHASE 연결(무연결 목록) ④ 묶음 문서에 적을 `direction:` 한 줄 제안.
// 하지 않는 것: 정체성·로드맵을 쓰거나 고치지 않는다(Schema — 사람 소유). 인터뷰를 진행하지 않는다 —
//   인터뷰는 이 계산이 "비어 있다"고 할 때 **프로젝트(하류)에서** 에이전트와 사람이 하는 절차다(project/_GUIDE).
//   차단하지 않는다: 방향이 미확인이어도 묶음은 진행할 수 있고, 그 사실이 묶음 문서에 남는다.
// 실행: node scripts/direction-check.js [--scope PLAN-01a,PLAN-02] [--json] [--contract]
const fs = require('fs');
const path = require('path');
const { buildIndex } = require('./zfs_index');
const { lineageAncestors, roadmapWiring } = require('./query');
const { TERMINAL_STATUS, isWaiting } = require('./adapter');
const { withContract, OUTCOME } = require('./gate-contract');

const CONTRACT = {
  gate: 'Direction Check (direction-check — 묶음 전 상위 축 확인)',
  input: 'project/IDENTITY*.md 본문 · project/roadmap 의 PHASE 문서(frontmatter status + 본문) · ZFS 색인(PLAN 의 PHASE 도달) · --scope 의 PLAN 목록',
  predicate: '정체성 문서에 예시·TODO 잔존 표식이 없고, 활성 PHASE 가 1개 이상이며 그 exit gate 가 적혀 있고, 범위의 PLAN 이 전부 PHASE 에 닿는다',
  scope: '표식과 연결의 **존재**만 본다 — 정체성 문서의 내용이 옳은지, 마일스톤이 타당한지, 묶음이 그 gate 에 실제로 기여하는지는 판정하지 않는다(사람의 확인 한 줄). 재제안 차단 표식과의 겹침은 계산하지 않는다',
  outcomes: ['PASS', 'CLARIFY'],
  failure_mode: '빈 축을 질문으로 표면화하고 CLARIFY(3) — 묶음을 막지 않는다. 미루면 묶음에 direction: "unconfirmed — <이유>" 를 적는다',
};

const PROJECT_DIR = '.union-stack/project';
const ROADMAP_DIR = '.union-stack/project/roadmap';
// 잔존 표식 — 예시 문서에서 온 꼴. 실제 문장 속의 "예시"까지 잡지 않도록 괄호 표식과 대문자 TODO 류만 본다.
const EXAMPLE_MARK = /\((?:예시|example|가공 예시|dummy|더미)\)|\[(?:예시|example)\]/gi;
const TODO_MARK = /\b(?:TODO|TBD|FIXME)\b|<[^<>\n]*(?:채워|작성|입력|your |fill)[^<>\n]*>/gi;
const GATE_RE = /exit\s*(?:gate|criteria)|\bexit\b|종료\s*조건|완료\s*조건|게이트/i;
const isExampleName = n => /(?:^|[_-])example(?:[_.-]|$)/i.test(n);

/**
 * 정체성 사실(순수). files: [{name, text}] — project/ 의 IDENTITY*.md.
 * 실제 문서(예시 이름이 아닌 것)가 하나라도 있으면 예시 파일은 보지 않는다(context-budget 의 우선 규칙과 같다).
 * 반환 { files, placeholders:[{file, kind, count}], filled }. kind ∈ missing · example-file · example-marker · todo.
 */
function identityFacts(files = []) {
  const all = files.filter(f => f && f.name);
  if (!all.length) return { files: [], placeholders: [{ file: null, kind: 'missing', count: 0 }], filled: false };
  const real = all.filter(f => !isExampleName(f.name));
  const used = real.length ? real : all;
  const placeholders = [];
  for (const f of used) {
    if (isExampleName(f.name)) placeholders.push({ file: f.name, kind: 'example-file', count: 1 });
    const ex = (String(f.text || '').match(EXAMPLE_MARK) || []).length;
    if (ex) placeholders.push({ file: f.name, kind: 'example-marker', count: ex });
    const todo = (String(f.text || '').match(TODO_MARK) || []).length;
    if (todo) placeholders.push({ file: f.name, kind: 'todo', count: todo });
  }
  return { files: used.map(f => f.name), placeholders, filled: placeholders.length === 0 };
}

/**
 * 로드맵 사실(순수). index: 색인. texts: Map('PHASE-id' → 본문).
 * 활성 = 종결도 대기도 아닌 PHASE. 예시 PHASE(파일명에 example)는 활성으로 세지 않고 따로 낸다.
 * 반환 { active:[{key, status, hasGate}], examples:[key], waiting:[key], closed:n }.
 */
function roadmapFacts(index = [], texts = new Map()) {
  const phases = index.filter(d => d.domain === 'PHASE');
  const key = d => `PHASE-${d.id}`;
  const examples = phases.filter(d => isExampleName(String(d.file || '').split('/').pop())).map(key);
  const live = phases.filter(d => !examples.includes(key(d)));
  const closed = live.filter(d => TERMINAL_STATUS.has(d.status)).length;
  const waiting = live.filter(d => isWaiting(d.status)).map(key);
  const active = live.filter(d => !TERMINAL_STATUS.has(d.status) && !isWaiting(d.status))
    .map(d => ({ key: key(d), status: d.status || null, hasGate: GATE_RE.test(String(texts.get(key(d)) || '')) }));
  return { active, examples, waiting, closed };
}

/**
 * 범위의 PLAN 별 PHASE 연결(순수). scope: ['PLAN-01a', …] — 비우면 열린 PLAN 전부.
 * 반환 [{plan, phases:[key], known}] — known:false 는 색인에 없는 PLAN(오타·미작성).
 */
function planAnchors(index = [], scope = []) {
  const phaseIds = new Set(index.filter(d => d.domain === 'PHASE').map(d => d.id));
  const open = index.filter(d => d.domain === 'PLAN' && !TERMINAL_STATUS.has(d.status) && !isWaiting(d.status));
  const targets = scope.length
    ? scope.map(k => ({ k, d: index.find(x => `${x.domain}-${x.id}` === k) || null }))
    : open.map(d => ({ k: `PLAN-${d.id}`, d }));
  return targets.map(({ k, d }) => {
    if (!d) return { plan: k, phases: [], known: false };
    const reached = [...lineageAncestors(d.id, index, d.domain).ids].filter(id => phaseIds.has(id)).map(id => `PHASE-${id}`).sort();
    return { plan: k, phases: reached, known: true };
  });
}

/**
 * 방향 확인(순수) — 사실 세 묶음 → 질문과 `direction:` 제안.
 * 반환 { confirmable, reasons:[code], questions:[{code,msg}], suggestion, identity, roadmap, anchors, unanchored }.
 * confirmable 은 "사람에게 한 줄만 확인받으면 된다"는 뜻이지 확인됐다는 뜻이 아니다 — 확인은 사람이 한다.
 */
function directionCheck({ identity, roadmap, anchors }) {
  const questions = [];
  const q = (code, msg) => questions.push({ code, msg });
  for (const p of identity.placeholders) {
    if (p.kind === 'missing') q('identity-missing', '정체성 문서(project/IDENTITY*.md)가 없다 — 이 프로젝트는 무엇이고 무엇을 하지 않는가? 인터뷰로 먼저 채운다(project/_GUIDE).');
    else if (p.kind === 'example-file') q('identity-example', `정체성 문서가 예시 파일(${p.file})뿐이다 — 실제 정체성으로 채웠는가? 인터뷰로 초안을 확인받는다(project/_GUIDE).`);
    else if (p.kind === 'example-marker') q('identity-example', `${p.file} 에 예시 표식이 ${p.count}곳 남았다 — 그 문장들은 이 프로젝트의 것인가?`);
    else q('identity-todo', `${p.file} 에 TODO·빈칸 표식이 ${p.count}곳 남았다 — 어느 것이 아직 정해지지 않았는가?`);
  }
  if (!roadmap.active.length) {
    q('no-active-phase', `활성 PHASE 가 없다(종결 ${roadmap.closed} · 대기 ${roadmap.waiting.length} · 예시 ${roadmap.examples.length}) — 다음 마일스톤과 그 exit gate 는 무엇인가?`);
  }
  for (const p of roadmap.active.filter(x => !x.hasGate)) q('no-exit-gate', `[${p.key}] 에 exit gate 가 적혀 있지 않다 — 이 마일스톤은 무엇이 되면 끝나는가?`);
  const unanchored = anchors.filter(a => a.known && !a.phases.length).map(a => a.plan);
  for (const a of anchors.filter(x => !x.known)) q('unknown-plan', `${a.plan} 이 색인에 없다 — 오타이거나 아직 쓰지 않은 PLAN 이다.`);
  if (unanchored.length) q('unanchored', `PHASE 에 닿지 않는 PLAN: ${unanchored.join(' ')} — 각각 제외 · 보류 · 새 PHASE 중 무엇인가?`);
  const reasons = [...new Set(questions.map(x => x.code))];
  const confirmable = reasons.length === 0;
  const gates = [...new Set(anchors.flatMap(a => a.phases))];
  const suggestion = confirmable
    ? `direction: "${(gates.length ? gates : roadmap.active.map(p => p.key)).join(' · ')} — <어느 gate 에 기여하는가: 사람이 확인>"`
    : `direction: "unconfirmed — ${reasons.join(' · ')}"`;
  return { confirmable, reasons, questions, suggestion, identity, roadmap, anchors, unanchored };
}

/** 수집(읽기 전용). scope: ['PLAN-…']. */
function gather(root = path.resolve(__dirname, '..'), scope = []) {
  const index = buildIndex(root);
  const read = rel => { try { return fs.readFileSync(path.join(root, rel), 'utf8'); } catch { return ''; } };
  let idFiles = [];
  try { idFiles = fs.readdirSync(path.join(root, PROJECT_DIR)).filter(e => /^IDENTITY.*\.md$/.test(e)); } catch { /* 없음 */ }
  const identity = identityFacts(idFiles.map(name => ({ name, text: read(`${PROJECT_DIR}/${name}`) })));
  const texts = new Map(index.filter(d => d.domain === 'PHASE').map(d => [`PHASE-${d.id}`, read(d.file)]));
  const roadmap = roadmapFacts(index, texts);
  const r = directionCheck({ identity, roadmap, anchors: planAnchors(index, scope) });
  r.wiring = roadmapWiring(index);
  return r;
}

/** health 한 줄(순수) — 값과 비고. 영원히 INFO: 방향은 사람이 확인하는 것이지 게이트가 판정하는 것이 아니다. */
function summary(r) {
  if (!r) return null;
  const value = r.confirmable
    ? `확인 가능 — 활성 PHASE ${r.roadmap.active.length} · 무연결 PLAN 0`
    : `미확인 — ${r.reasons.join(' · ')}`;
  const note = r.confirmable ? '' : `${r.questions.length}건의 질문 — node scripts/direction-check.js (묶음 전에 본다, [PRO-35] ⓪)`;
  return { value, note };
}

function parseScope(argv) {
  const i = argv.indexOf('--scope');
  if (i < 0) return [];
  const v = argv[i + 1];
  return v && !v.startsWith('--') ? v.split(',').map(s => s.trim()).filter(Boolean) : [];
}

function run(argv = process.argv.slice(2), root = path.resolve(__dirname, '..')) {
  const r = gather(root, parseScope(argv));
  if (argv.includes('--json')) { console.log(JSON.stringify(r, null, 2)); return r.confirmable ? OUTCOME.PASS : OUTCOME.CLARIFY; }
  console.log('# direction-check — 묶음 전에 상위 축을 본다([PRO-35] ⓪)\n');
  console.log(`  정체성  ${r.identity.filled ? '✓ 잔존 표식 없음' : '? 잔존 표식 있음'}  (${r.identity.files.join(' · ') || '문서 없음'})`);
  console.log(`  로드맵  ${r.roadmap.active.length ? '✓' : '?'} 활성 PHASE ${r.roadmap.active.length}${r.roadmap.active.length ? ` — ${r.roadmap.active.map(p => `${p.key}${p.hasGate ? '' : '(gate 미기입)'}`).join(' ')}` : ''} · 종결 ${r.roadmap.closed} · 대기 ${r.roadmap.waiting.length} · 예시 ${r.roadmap.examples.length}`);
  console.log(`  연결    ${r.unanchored.length ? '?' : '✓'} 범위의 PLAN ${r.anchors.length}개 중 무연결 ${r.unanchored.length}`);
  for (const a of r.anchors) console.log(`            ${a.plan} → ${a.known ? (a.phases.join(' ') || '(무연결)') : '(색인에 없음)'}`);
  console.log(`\n  묶음 문서에 적을 줄:  ${r.suggestion}`);
  if (r.confirmable) {
    console.log('\n확인 가능 — 사람에게 한 줄만 묻는다: "이 묶음은 위 PHASE 의 어느 gate 에 기여한다. 맞는가?"');
    return OUTCOME.PASS;
  }
  console.error('\n[direction-check] 방향 미확인 (CLARIFY — 차단하지 않는다):');
  r.questions.forEach(x => console.error(`  ? (${x.code}) ${x.msg}`));
  console.error('  → 비어 있으면 인터뷰로 먼저 채운다(프로젝트에서 — project/_GUIDE "방향 인터뷰"). 미루면 위 direction 줄을 그대로 적고 진행한다.');
  return OUTCOME.CLARIFY;
}

module.exports = { identityFacts, roadmapFacts, planAnchors, directionCheck, gather, summary, parseScope, run, CONTRACT, EXAMPLE_MARK, TODO_MARK };

if (require.main === module) process.exit(withContract(CONTRACT, argv => run(argv))());
