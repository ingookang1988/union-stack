#!/usr/bin/env node
// scripts/run-bundle.js
// 실행 묶음([PRO-35] ①②⑤⑥) — 여러 PLAN 의 WO 를 한 번에 돌리는 단위를 **제안**하고, 끝난 뒤 **검토 표와 회차 기록 초안**을 낸다.
//
// 지금까지 평면이 아는 단위는 WO 1건(종료 의례) · 세션 1회(HANDOFF) · 회고 1회차뿐이었다. "관련 PLAN 여러 개의 WO 수십 건을
// 한 번에 기획해 장시간 돌리고, 끝난 뒤 한꺼번에 검토한다"를 적을 자리가 없었다.
//
// 네 표면(로직 1벌):
//   (기본)            묶음 후보 계산 — 포함 · 제외(사유) · 분할 · 순서 · 예상 시간 · 방향 확인. **읽기 전용**(문서를 쓰지 않는다).
//   --check [WF-ID]   묶음 문서의 발행 검사(질문만 — CLARIFY).
//   --review WF-ID    실행 후 리뷰 표 — WO 별 수용 기준·증거 대조용 행. 권고 판정 칸은 **만든 쪽이 아닌 리뷰어**가 채운다.
//   --record WF-ID    회차 기록 초안(ANL-00<x>_run_<yyyymmdd>) — `--write` 만 파일을 만든다(append-only: 새 회차는 새 파일).
//
// 넘지 않는 선: 에이전트는 제안하고 사람이 시작한다(묶음의 Draft → Active 는 사람의 승인). 자동 승격 없음([ADR-12]) — 리뷰는
//   판정 **권고**까지, Closed 는 사람의 일괄 판정. 훅·스케줄러·상시 서버 없음([ADR-08] · [ADR-54]) — 묶음은 문서 상태다.
//   모든 검사는 CLARIFY 다(차단 없음). 묶음 문서의 뼈대는 `scaffold WF` 가 만든다.
// 실행: node scripts/run-bundle.js [--scope PLAN-01a,PLAN-02] [--json] | --check [WF-00a] | --review WF-00a | --record WF-00a [--write] [--contract]
const fs = require('fs');
const path = require('path');
const { buildIndex, parseRefList } = require('./zfs_index');
const { lineageAncestors, blastRadius, upwardFetch, reservations } = require('./query');
const { TERMINAL_STATUS, isWaiting, isTerminal, load: loadAdapter, isTemplateRepo } = require('./adapter');
const { gather: gatherWos, checkIssuance, frontmatter, field } = require('./work-close');
const { estimateTokens, bundleTarget } = require('./context-budget');
const journal = require('./run-journal');
const direction = require('./direction-check');
const { withContract, OUTCOME } = require('./gate-contract');

const CONTRACT = {
  gate: 'Run Bundle (run-bundle — 실행 묶음 후보 · 검토 표 · 회차 기록)',
  input: 'ZFS 색인(상태 · 계보 · 선언 부모 · 계약 소비자) · sprint/ 의 WO·WF 문서 · 실행 일지(소요 시간 표본) · 정체성·로드맵(방향 확인) · --scope 의 문서 목록',
  predicate: '후보는 열린(Draft·Active) WO 중 예약 · 판정 대기(Verifying) · 예약된 상위 문서 아래 · 전제 미충족 · 발행 계약 미충족을 사유와 함께 뺀 것이다. 묶음 문서는 범위(10개 이하) · 방향 · 정지 조건 · 승인 범위를 갖고, Draft 밖의 상태에는 승인 기록이 있다',
  scope: '구조와 상태만 본다 — WO 의 내용이 옳은지, 순서가 최선인지, 묶음이 방향에 실제로 기여하는지는 판정하지 않는다. 예상 시간은 과거 표본의 범위이지 약속이 아니다. 리뷰 표의 판정 칸은 채우지 않는다',
  outcomes: ['PASS', 'CLARIFY'],
  failure_mode: '포함 0건 · 범위 초과 · 묶음 문서의 빈 칸을 질문으로 표면화하고 CLARIFY(3) — 실행도 발행도 막지 않는다',
};

const SPRINT_DIR = '.union-stack/sprint';
const ANALYTICS_DIR = '.union-stack/plan/analytics';
const MAX_SCOPE = 10;                                 // 형식상 상한([PRO-35] §8-1) — 첫 회차는 PLAN 2~3개 · WO 10건 안팎을 권한다
const OPEN = new Set(['Draft', 'Active']);            // 묶음이 집어 들 수 있는 상태
const ANL_RE = /^ANL-00([a-km-np-z]+)_/;
const RUN_RE = /^ANL-00([a-km-np-z]+)_run_(\d{8})\.md$/;
const LETTERS = 'abcdefghijkmnpqrstuvwxyz';
const keyOf = d => `${d.domain}-${d.id}`;
const rootOf = id => { const m = String(id || '').match(/^\d+/); return m ? m[0] : String(id || '?'); };

const REASONS = {
  reserved: '예약(Reserved) — 착수 조건을 기다린다',
  'reserved-parent': '예약된 상위 문서 아래',
  'awaiting-judgment': 'Verifying — 사람의 판정 대기(묶음이 다시 집지 않는다)',
  'verifying-lock': '영향권에 Verifying 잠금',
  prereq: '진입 전제 미충족(계보 전거 0건)',
  issuance: '발행 계약 미충족',
};

/**
 * 묶음 후보(순수) — [PRO-35] ①. index: 색인 · wos: work-close 레코드 · scope: ['PLAN-01a', …](비우면 열린 PLAN 전부, PLAN 이 없으면 열린 WO 의 부모).
 * 반환 { scope, included, excluded, readyReserved, partitions, overlaps, lockRisk, questions }.
 * 분할 = 계보 뿌리(ID 의 숫자 머리 — [PRO-05] 파티션 키). 한 분할 = 한 서브에이전트. 분할 안에서는 단계 순서대로 직렬이다.
 */
function candidates({ index = [], wos = [], scope = [], today = null, cfg = null }) {
  const byKey = new Map(index.map(d => [keyOf(d), d]));
  const res = reservations(index, today);
  const ready = new Set(res.ready);
  const live = wos.filter(w => w && !w.malformed && !isTerminal(w.status));
  const ancestorsOf = w => { const a = lineageAncestors(w.id, index, 'WO'); return { ids: a.ids, declared: a.declared.map(keyOf) }; };
  const anc = new Map(live.map(w => [w.id, ancestorsOf(w)]));
  // 범위: 명시 > 열린 PLAN 전부 > (PLAN 이 없는 평면) 열린 WO 의 부모. 범위 문서는 도메인 무관이다(우산 WO·PRO 도 축이 된다).
  let units = scope.slice();
  if (!units.length) units = index.filter(d => d.domain === 'PLAN' && !TERMINAL_STATUS.has(d.status)).map(keyOf).sort();
  if (!units.length) units = [...new Set(live.map(w => w.parent).filter(Boolean))].sort();
  const unitDocs = units.map(k => ({ key: k, doc: byKey.get(k) || null }));
  const underUnit = (w, u) => {
    if (!u.doc) return false;
    const a = anc.get(w.id);
    return a.declared.includes(u.key) || w.parent === u.key || (u.doc.arithmetic !== false && a.ids.has(u.doc.id) && u.doc.id !== w.id);
  };
  const reservedUnits = new Set(unitDocs.filter(u => u.doc && isWaiting(u.doc.status)).map(u => u.key));
  // 상위 문서가 예약이면(범위 밖의 조상 PLAN 포함) 그 아래 전부가 대기다([PRO-32]).
  const reservedAncestor = w => {
    const a = anc.get(w.id);
    return index.find(d => d.domain !== 'WO' && isWaiting(d.status) && (a.declared.includes(keyOf(d)) || (d.arithmetic !== false && a.ids.has(d.id) && ['PLAN', 'PHASE', 'WF'].includes(d.domain)))) || null;
  };
  const included = [], excluded = [], readyReserved = [];
  const out = (w, reason, detail = null) => excluded.push({ wo: `WO-${w.id}`, title: w.title || null, reason, detail: detail || REASONS[reason] });
  for (const w of live.slice().sort((a, b) => a.id.localeCompare(b.id))) {
    const unit = unitDocs.find(u => underUnit(w, u));
    if (!unit) continue;                                    // 범위 밖 — 목록에 올리지 않는다
    if (isWaiting(w.status)) {
      out(w, 'reserved', w.startWhen ? `착수 조건: ${w.startWhen}` : '착수 조건 미기입');
      if (ready.has(`WO-${w.id}`)) readyReserved.push({ wo: `WO-${w.id}`, startWhen: w.startWhen || null });
      continue;
    }
    const ra = reservedUnits.has(unit.key) ? unit.doc : reservedAncestor(w);
    if (ra) { out(w, 'reserved-parent', `${keyOf(ra)} 가 예약이다${ra.startWhen ? ` — ${ra.startWhen}` : ''}`); continue; }
    if (w.status === 'Verifying') { out(w, 'awaiting-judgment'); continue; }
    if (!OPEN.has(w.status)) { out(w, 'issuance', `상태를 읽을 수 없다: ${w.rawStatus || '(미기입)'}`); continue; }
    const locked = blastRadius(w.id, index).locked.filter(d => !(d.domain === 'WO' && d.id === w.id));
    if (locked.length) { out(w, 'verifying-lock', `잠금: ${locked.map(keyOf).join(' ')}`); continue; }
    if (!upwardFetch(w.id, index, 'WO').context.length) { out(w, 'prereq'); continue; }
    const iss = checkIssuance(w, index, cfg).filter(i => i.code !== 'wo-oversize');
    const empty = (w.emptySections || []).filter(s => s !== '증거');
    if (iss.length || empty.length) { out(w, 'issuance', [...iss.map(i => i.code), ...(empty.length ? [`빈 절: ${empty.join(' · ')}`] : [])].join(' · ')); continue; }
    included.push({ wo: `WO-${w.id}`, id: w.id, title: w.title || null, status: w.status, parent: w.parent || null, unit: unit.key, root: rootOf(w.id) });
  }
  // 분할과 단계: 같은 분할 안에서 조상 WO 가 포함돼 있으면 그 뒤 단계다(부모 먼저). 같은 단계 안은 ID 순.
  const inc = new Set(included.map(x => x.id));
  for (const x of included) x.stage = 1 + [...anc.get(x.id).ids].filter(id => id !== x.id && inc.has(id)).length;
  const roots = [...new Set(included.map(x => x.root))].sort();
  const partitions = roots.map(root => {
    const mine = included.filter(x => x.root === root).sort((a, b) => a.stage - b.stage || a.id.localeCompare(b.id));
    return { root, wos: mine.map(x => x.wo), stages: [...new Set(mine.map(x => x.stage))].map(s => ({ stage: s, wos: mine.filter(x => x.stage === s).map(x => x.wo) })) };
  });
  // 분할 사이의 겹침: 다른 분할의 문서를 선언 부모로 갖거나, 계약 소비자 간선이 다른 분할의 포함 WO 에 닿는다 → 직렬화 또는 사람에게.
  const overlaps = [];
  for (const x of included) {
    for (const p of anc.get(x.id).declared) { const r = rootOf(p.replace(/^[A-Z]+-/, '')); if (r !== x.root && roots.includes(r)) overlaps.push({ a: x.wo, b: p, why: '선언 부모가 다른 분할에 있다' }); }
    for (const v of blastRadius(x.id, index).viaContract || []) if (v.domain === 'WO' && inc.has(v.id) && rootOf(v.id) !== x.root) overlaps.push({ a: x.wo, b: `WO-${v.id}`, why: `계약 ${v.via} 소비자` });
  }
  // 같은 묶음 안의 Verifying 잠금 충돌 위험([PRO-35] §8-3 실측): 같은 부모 아래 포함 WO 가 2건 이상이면, 앞의 것이 Verifying 이 되는 순간
  // 그 부모를 고치려는 뒤의 WO 가 blast-radius 에서 Fail-close 된다. 잠금 규칙은 바꾸지 않는다 — 건수만 잰다.
  const byParent = {};
  for (const x of included) if (x.parent) (byParent[x.parent] = byParent[x.parent] || []).push(x.wo);
  const lockRisk = Object.entries(byParent).filter(([, v]) => v.length > 1).map(([parent, v]) => ({ parent, wos: v }));
  const questions = [];
  if (scope.length > MAX_SCOPE) questions.push({ code: 'scope-too-large', msg: `범위가 ${scope.length}개다 — 형식상 상한 ${MAX_SCOPE}. 나눠서 돌리는가?` });
  for (const u of unitDocs.filter(x => !x.doc)) questions.push({ code: 'unknown-scope', msg: `${u.key} 이 색인에 없다 — 오타이거나 아직 쓰지 않은 문서다.` });
  if (!included.length) questions.push({ code: 'nothing-to-run', msg: '포함할 WO 가 없다 — 범위를 넓히거나, 제외 사유(발행 계약 · 전제)를 먼저 푼다.' });
  if (overlaps.length) questions.push({ code: 'partition-overlap', msg: `분할 사이에 겹침 ${overlaps.length}건 — 직렬로 돌리는가, 한 분할로 합치는가?` });
  return { scope: units, included, excluded, readyReserved, partitions, overlaps, lockRisk, questions };
}

/** 후보 + 예상 시간 + 방향(얇은 층 — 읽기 전용). */
function gather(root = path.resolve(__dirname, '..'), scope = []) {
  const index = buildIndex(root);
  const c = candidates({ index, wos: gatherWos(root), scope, today: new Date().toISOString().slice(0, 10), cfg: loadAdapter(root) });
  c.eta = journal.eta(c.partitions.map(p => p.wos), journal.parseRows(journal.read(root)));
  const dir = direction.gather(root, c.scope.filter(k => k.startsWith('PLAN-')));
  c.direction = { confirmable: dir.confirmable, reasons: dir.reasons, suggestion: dir.suggestion };
  return c;
}

// --- 묶음 문서(WF) ---
/** 묶음 문서 텍스트 → 레코드(순수). frontmatter 없으면 malformed. */
function parseBundle(relFile, txt) {
  const base = relFile.split('/').pop();
  const m = base.match(/^(WF-[0-9][0-9a-z-]*)_/);
  if (!m) return null;
  const fm = frontmatter(txt);
  if (!fm) return { id: m[1], file: relFile, malformed: true };
  const prose = k => { const v = field(fm, k); return v ? v.replace(/["']?\s+#.*$/, '').trim() || null : null; };
  return { id: m[1], file: relFile, title: field(fm, 'title'), status: (prose('status') || '').split(/\s/)[0] || null,
    scope: parseRefList(fm, 'scope'), wos: parseRefList(fm, 'wos'), direction: prose('direction'), stopWhen: prose('stop_when'),
    approvedScope: prose('approved_scope'), approvedBy: prose('approved_by'), evidence: prose('evidence'),
    startWhen: prose('start_when'), tokens: estimateTokens(txt), malformed: false };
}

/**
 * 묶음 발행 검사(순수) — 질문만. index: 색인.
 * 승인은 사람의 결정이다: Draft 밖의 상태(Active·Verifying·Closed)인데 `approved_by:` 가 없으면 "누가 시작을 승인했는가"를 묻는다.
 */
function checkBundle(b, index = []) {
  if (!b) return [];
  if (b.malformed) return [{ code: 'no-frontmatter', msg: '묶음 문서에 frontmatter 가 없다 — status·scope·direction 을 읽을 수 없다.' }];
  const q = [];
  const known = new Set(index.map(keyOf));
  if (!b.scope.length) q.push({ code: 'no-scope', msg: 'scope 가 비었다 — 어느 PLAN 들을 묶는가?' });
  if (b.scope.length > MAX_SCOPE) q.push({ code: 'scope-too-large', msg: `scope 가 ${b.scope.length}개다 — 형식상 상한 ${MAX_SCOPE}([PRO-35] §8-1). 나누는가?` });
  const dead = [...b.scope, ...b.wos].filter(k => !known.has(k));
  if (dead.length) q.push({ code: 'unknown-ref', msg: `색인에 없는 문서: ${dead.join(' ')} — 오타이거나 미작성.` });
  if (!b.wos.length) q.push({ code: 'no-wos', msg: 'wos 가 비었다 — 이 묶음이 돌릴 WO 는 무엇인가?(후보: node scripts/run-bundle.js --scope …)' });
  if (!b.direction) q.push({ code: 'no-direction', msg: 'direction 이 없다 — 어느 PHASE 의 어느 gate 에 기여하는가? 미확인이면 "unconfirmed — <이유>" 로 적는다.' });
  if (!b.stopWhen) q.push({ code: 'no-stop-when', msg: 'stop_when 이 없다 — 무엇이 되면 묶음 전체를 세우는가? 실행이 길수록 정지 조건이 먼저다.' });
  if (!b.approvedScope) q.push({ code: 'no-approved-scope', msg: 'approved_scope 가 없다 — 이 묶음에서 다시 묻지 않고 해도 되는 것은 무엇인가?(Schema 편집 권한은 아니다)' });
  if (b.status && b.status !== 'Draft' && !isWaiting(b.status) && !b.approvedBy) q.push({ code: 'no-approval', msg: `status 가 ${b.status} 인데 approved_by 가 없다 — 누가 착수를 승인했는가? 묶음의 Draft → Active 는 사람의 결정이다.` });
  const byKey = new Map(index.map(d => [keyOf(d), d]));
  if (b.status === 'Draft' || b.status === 'Active') {
    const waiting = b.wos.filter(k => { const d = byKey.get(k); return d && isWaiting(d.status); });
    if (waiting.length) q.push({ code: 'reserved-wo', msg: `예약된 WO 가 포함돼 있다: ${waiting.join(' ')} — 착수하는가? 그렇다면 사람이 Active 로.` });
  }
  if (b.status === 'Closed' && !b.evidence) q.push({ code: 'no-evidence', msg: 'Closed 인데 evidence 가 없다 — 실행 일지 위치와 회차 기록 ID 를 적는다.' });
  return q;
}

/** 묶음 문서 수집(읽기). */
function gatherBundles(root = path.resolve(__dirname, '..')) {
  let files = [];
  try { files = fs.readdirSync(path.join(root, SPRINT_DIR)).filter(e => /^WF-.*\.md$/.test(e)); } catch { return []; }
  return files.map(f => { try { return parseBundle(`${SPRINT_DIR}/${f}`, fs.readFileSync(path.join(root, SPRINT_DIR, f), 'utf8')); } catch { return null; } }).filter(Boolean);
}

/** 작업대의 묶음 절(순수) — 종결되지 않은 묶음만. 없으면 빈 문자열(기존 뷰와 같은 꼴). */
function bundleSection(bundles) {
  const rows = (bundles || []).filter(b => b && !b.malformed && !isTerminal(b.status)).sort((a, b) => a.id.localeCompare(b.id))
    .map(b => `| [${b.id}] | ${b.title || '—'} | ${b.scope.join(' ') || '—'} | ${b.wos.length} | ${b.status || '—'} | ${(b.direction || '미기입').replace(/\|/g, '\\|')} |`);
  return rows.length ? `### 묶음 — 여러 PLAN 의 WO 를 한 번에 돌리는 단위\n| 묶음 | 제목 | 범위 | WO | 상태 | 방향 |\n|---|---|---|---|---|---|\n${rows.join('\n')}` : '';
}

/** 묶음 뼈대 본문(순수) — scaffold 가 부른다. c: candidates 결과(+eta·direction). */
function renderBundle({ id, title, c, adopter = false }) {
  const pro = adopter ? 'up:PRO-35' : 'PRO-35';
  const stageRows = c.partitions.flatMap(p => p.stages.flatMap(s => s.wos.map(w => { const x = c.included.find(i => i.wo === w); return `| ${p.root} | ${s.stage} | [${w}] | ${x.title || '—'} | ${x.unit} | |`; })));
  const exRows = c.excluded.map(e => `| [${e.wo}] | ${e.reason} | ${String(e.detail || '').replace(/\|/g, '\\|')} |`);
  return [
    `<!-- [Wiki] 실행 묶음([${pro}]). 상태 정본은 이 frontmatter \`status:\` 하나다. scaffold 생성 — Draft → Active 는 사람의 승인(approved_by 를 적는다). -->`,
    '---', `id: ${id}`, `title: ${title}`, 'status: Draft', `parent: ${pro}`,
    `scope: [${c.scope.join(', ')}]`, `wos: [${c.included.map(x => x.wo).join(', ')}]`,
    c.direction ? c.direction.suggestion : 'direction: "unconfirmed — 방향 확인 미실행"',
    'stop_when: "주차 3건 · 게이트 red · 승인 범위 밖 편집 필요"',
    'approved_scope: ""',
    'approved_by: ""',
    'evidence: "none — 착수 전"', 'closed_by: []', 'version: 1.0', '---',
    `# [${id}] ${title}`, '',
    '## 목표', '', '',
    '## 포함 WO 와 순서', `예상 완료 시간: ${journal.etaLine(c.eta)}`, '',
    '| 분할 | 단계 | WO | 제목 | 범위 | 모델·강도(선택) |', '|---|---|---|---|---|---|', ...(stageRows.length ? stageRows : ['| — | — | 포함 WO 없음 | — | — | |']), '',
    '- 한 분할 = 한 서브에이전트. 분할 안은 단계 순서대로, 분할끼리는 병렬. 최고 강도는 기본값으로 쓰지 않는다.',
    ...(c.overlaps.length ? [`- 분할 사이 겹침(직렬화 또는 사람에게): ${c.overlaps.map(o => `${o.a}↔${o.b}`).join(' · ')}`] : []),
    ...(c.lockRisk.length ? [`- 같은 부모 아래 WO 가 여럿이다(앞의 것이 Verifying 이 되면 부모 편집이 잠긴다): ${c.lockRisk.map(l => l.parent).join(' · ')}`] : []),
    ...(c.readyReserved.length ? [`- 착수 판단 후보(예약 — 포함하지 않았다. 사람이 정한다): ${c.readyReserved.map(r => `[${r.wo}]`).join(' ')}`] : []),
    '', '## 제외와 사유', '', '| WO | 사유 | 상세 |', '|---|---|---|', ...(exRows.length ? exRows : ['| — | 없음 | |']), '',
    '## 수용 기준', '- 포함 WO 가 전부 Verifying 또는 주차(질문 기록)로 끝난다. Closed 는 실행 후 리뷰의 일괄 판정에서 사람이 정한다.',
    '- 실행 일지에 WO 별 행이 남는다(도구가 쓴다).', '',
    '## 증거', '- 닫을 때 frontmatter `evidence:` 에 실행 일지 위치와 회차 기록 ID(`ANL-00<x>`).', '',
  ].join('\n');
}

// --- 실행 후 리뷰 · 회차 기록 ---
/**
 * 리뷰 행(순수) — WO 별 사실. bundle: parseBundle · wos: work-close 레코드 · rows: 일지 행.
 * 권고 판정은 넣지 않는다: 그 칸은 실행한 쪽이 아닌 리뷰어가 수용 기준과 증거를 1:1 로 대조한 뒤 채운다.
 */
function reviewRows(bundle, wos, rows) {
  return bundle.wos.map(k => {
    const w = wos.find(x => `WO-${x.id}` === k) || null;
    const j = [...rows].reverse().find(r => r.ev === 'end' && r.wo === k) || null;
    return { wo: k, title: w ? w.title : null, status: w ? w.status : null, evidence: w ? w.evidence : null, closedBy: w ? w.closed_by.length : 0,
      result: j ? j.result : null, wallMin: j ? j.wallMin : null, workMin: j ? j.workMin : null, tokens: j ? j.tokens : null, model: j ? j.model : null, effort: j ? j.effort : null, note: j ? j.note : null };
  });
}

/** 회차 지표(순수). 승인 WO 당 비용 = 실패·주차한 시도까지 포함한 총량 ÷ Closed 로 판정된 건수(판정 전이면 null). */
function runMetrics(rr) {
  const sum = k => { const v = rr.map(r => r[k]).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const count = fn => rr.filter(fn).length;
  const closed = count(r => r.status === 'Closed');
  const tokens = sum('tokens'), work = sum('workMin'), wall = sum('wallMin');
  const models = [...new Set(rr.map(r => (r.model || r.effort) ? `${r.model || '-'}/${r.effort || '-'}` : null).filter(Boolean))];
  return { included: rr.length, closed, verifying: count(r => r.status === 'Verifying'), parked: count(r => r.result === 'parked'), failed: count(r => r.result === 'failed'),
    unrecorded: count(r => !r.result), wallMin: wall, workMin: work, tokens, tokensPerApproved: closed && tokens != null ? Math.round(tokens / closed) : null,
    minPerApproved: closed && (work != null || wall != null) ? Math.round((work != null ? work : wall) / closed) : null, config: models.length === 1 ? models[0] : models.length ? 'mixed' : null };
}

const cellOf = v => (v == null || v === '' ? '—' : String(v).replace(/\|/g, '\\|'));

/** 리뷰 표(순수) — 마크다운. */
function renderReview(bundle, rr) {
  const rows = rr.map((r, i) => `| R${i + 1} | [${r.wo}] | ${cellOf(r.status)} | ${cellOf(r.result)} | ${cellOf(r.evidence)} | ${r.closedBy} | ${r.workMin != null ? journal.human(r.workMin) : r.wallMin != null ? `${journal.human(r.wallMin)}(벽시계)` : '—'} | ${cellOf(r.note)} | | |`);
  return [`# 실행 후 리뷰 — [${bundle.id}] ${bundle.title || ''}`.trim(), '',
    '리뷰어는 실행한 에이전트가 아니다. 수용 기준과 증거를 WO 별로 1:1 대조하고 "권고" 칸만 채운다(Closed / Active 로 되돌림 / 주차 유지).',
    '"사람 판정" 칸은 사람이 채운다 — 판정된 행만 반영하고 빈 칸은 보류다. 교훈·제안은 같은 꼴 실패가 2~3회 모였을 때만 후보로 적는다.', '',
    '| 항목 | WO | 상태 | 실행 결과 | 증거 | 흔적 | 소요 | 주차 질문·비고 | 권고(리뷰어) | 사람 판정 |', '|---|---|---|---|---|---|---|---|---|---|', ...rows, ''].join('\n');
}

/** 묶음 범위 안의 완료 기록 후보 PLAN(읽기) — plan-close 의 얇은 래퍼. 고장은 빈 목록. */
function finishedPlans(root, bundle) {
  try { const c = new Set(require('./plan-close').gather(root).candidates); return bundle.scope.filter(k => c.has(k)); } catch { return []; }
}

/** 다음 회차 글자(순수) — 회고 기록과 **같은 글자 열**을 쓴다([PRO-35] §8-4). existing: 이미 쓰인 글자들. */
function nextLetter(existing) {
  const idx = existing.map(l => LETTERS.indexOf(l)).filter(i => i >= 0);
  return LETTERS[idx.length ? Math.max(...idx) + 1 : 0] || null;
}

/** 회차 기록 초안(순수) — frontmatter 스냅샷 + 판정 표 + 후보 자리. 사람이 판정을 채운다. */
function renderRecord({ bundle, rr, metrics, eta, letter, date, adopter = false, donePlans = [] }) {
  const pro = adopter ? 'up:PRO-35' : 'PRO-35';
  const snap = ['included', 'closed', 'verifying', 'parked', 'failed', 'unrecorded', 'wallMin', 'workMin', 'tokens', 'tokensPerApproved', 'minPerApproved']
    .map(k => `snap_${k}: ${metrics[k] == null ? -1 : metrics[k]}`).join('\n');
  const unknown = ['wallMin', 'workMin', 'tokens'].filter(k => metrics[k] == null);
  return [
    '<!-- [Raw/append-only] 실행 묶음 회차 기록([' + pro + '] ⑥) — 예시 아님(실회차). 절대 재작성 금지, 다음 회차는 새 파일. -->',
    '---', `id: ANL-00${letter}`, `title: 실행 묶음 ${date} — ${bundle.id} 판정 표`, 'status: Logged', `parent: ${pro}`, `bundle: ${bundle.id}`, `run_date: ${date}`,
    `scope: [${bundle.scope.join(', ')}]`, `direction: ${JSON.stringify(bundle.direction || 'unconfirmed — 미기입')}`, `run_config: ${JSON.stringify(metrics.config || 'unknown')}`, snap, '---', '',
    `# [ANL-00${letter}] 실행 묶음 ${date} — [${bundle.id}]`, '',
    '## 1. 지표 스냅샷', '',
    '| 지표 | 값 |', '|---|---|',
    `| 포함 · Closed · Verifying · 주차 · 실패 · 일지 없음 | ${metrics.included} · ${metrics.closed} · ${metrics.verifying} · ${metrics.parked} · ${metrics.failed} · ${metrics.unrecorded} |`,
    `| 걸린 시간(작업 / 벽시계) | ${metrics.workMin == null ? '알 수 없음' : journal.human(metrics.workMin)} / ${metrics.wallMin == null ? '알 수 없음' : journal.human(metrics.wallMin)} |`,
    `| 예상(묶음 제안 때) | ${eta ? journal.etaLine(eta) : '기록 없음'} |`,
    `| 토큰 | ${metrics.tokens == null ? '알 수 없음' : metrics.tokens} |`,
    `| **승인 WO 당 비용**(실패·주차 포함 총량 ÷ Closed 건수) | ${metrics.closed ? `${metrics.tokensPerApproved == null ? '토큰 알 수 없음' : `${metrics.tokensPerApproved} tok`} · ${metrics.minPerApproved == null ? '시간 알 수 없음' : journal.human(metrics.minPerApproved)}` : '판정 전(Closed 0건)'} |`,
    `| 모델·강도 | ${metrics.config || '알 수 없음'} — 설정이 다른 회차끼리는 비교하지 않는다 |`, '',
    '## 2. 방향', '', `- 묶음에 적은 방향: ${bundle.direction || '미기입'}`, '- 이 회차로 그 gate 가 얼마나 움직였는가: (사람이 한 행으로 적는다)', '',
    '## 3. 판정 표', '', renderReview(bundle, rr).split('\n').slice(5).join('\n'),
    '## 4. 확인하지 못한 것 · 실행하지 않은 검사', '', ...(unknown.length ? [`- 잴 수 없었던 값: ${unknown.join(' · ')} (전사 없음 — 통과로 쓰지 않는다)`] : []), '- (실행하지 않은 검사를 적는다. 없으면 "없음")', '',
    '## 5. 후보 목록', '', '- LSN 후보: (없음)', '- 제안 후보: (없음)', `- PLAN 완료 기록 초안 대상: ${donePlans.length ? donePlans.join(' ') : '(없음)'}`, '',
    '## 6. 사람의 판정 시간', '', '- (판정에 든 시간을 적는다 — 묶음 판정이 건별 판정의 합보다 길면 표 형식을 고친다)', '',
  ].join('\n');
}

/** frontmatter 의 snap_<key>: <n>(순수) — -1 은 "값 없음"이라 싣지 않는다. */
function parseSnapshot(txt) {
  const fm = String(txt || '').match(/^(?:\s|<!--[\s\S]*?-->)*---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return null;
  const snap = {};
  for (const m of fm[1].matchAll(/^snap_(\w+):\s*(-?\d+(?:\.\d+)?)\s*$/gm)) if (+m[2] >= 0) snap[m[1]] = +m[2];
  const cfg = fm[1].match(/^run_config:\s*"?([^"\n]*)"?\s*$/m);
  const b = fm[1].match(/^bundle:\s*(\S+)/m);
  return { snap, config: cfg ? cfg[1].trim() : null, bundle: b ? b[1] : null };
}

/** 회차 기록들(읽기) — 날짜 순. [{file, letter, date, snap, config, bundle}]. */
function runRecords(root = path.resolve(__dirname, '..')) {
  let files = [];
  try { files = fs.readdirSync(path.join(root, ANALYTICS_DIR)).filter(f => RUN_RE.test(f)); } catch { return []; }
  return files.sort((a, b) => a.match(RUN_RE)[2].localeCompare(b.match(RUN_RE)[2]) || a.localeCompare(b)).map(f => {
    const m = f.match(RUN_RE);
    let txt = ''; try { txt = fs.readFileSync(path.join(root, ANALYTICS_DIR, f), 'utf8'); } catch { /* 없음 */ }
    return { file: f, letter: m[1], date: `${m[2].slice(0, 4)}-${m[2].slice(4, 6)}-${m[2].slice(6, 8)}`, ...(parseSnapshot(txt) || { snap: {}, config: null, bundle: null }) };
  });
}

/**
 * 직전 회차 대비 Δ(순수) — **같은 모델·강도인 회차끼리만**. 설정이 다르거나 알 수 없으면 비교하지 않는다(그 사실을 적는다).
 * 반환 null(회차 없음) | { latest, prev, comparable, delta:[{key, prev, now}], note }.
 */
function roundDelta(records) {
  if (!records || !records.length) return null;
  const latest = records[records.length - 1];
  const known = c => c && c !== 'unknown' && c !== 'mixed';
  const prev = known(latest.config) ? [...records.slice(0, -1)].reverse().find(r => r.config === latest.config) || null : null;
  if (!prev) return { latest, prev: null, comparable: false, delta: [], note: records.length < 2 ? '첫 회차' : known(latest.config) ? '같은 모델·강도의 직전 회차 없음' : '모델·강도를 알 수 없어 비교하지 않는다' };
  const keys = ['included', 'closed', 'parked', 'failed', 'minPerApproved', 'tokensPerApproved'];
  return { latest, prev, comparable: true, note: '', delta: keys.filter(k => Number.isFinite(latest.snap[k]) && Number.isFinite(prev.snap[k])).map(k => ({ key: k, prev: prev.snap[k], now: latest.snap[k] })) };
}

/** health 한 줄(순수). 묶음도 회차도 없으면 null. */
function summary(bundles, records) {
  const open = (bundles || []).filter(b => b && !b.malformed && !isTerminal(b.status));
  if (!open.length && !(records || []).length) return null;
  const d = roundDelta(records);
  const bits = [`열린 묶음 ${open.length}${open.length ? `(${open.map(b => `${b.id}:${b.status || '?'}`).join(' ')})` : ''}`, `회차 기록 ${(records || []).length}`];
  const note = d ? (d.comparable ? `직전 회차 Δ(${d.prev.file} → ${d.latest.file}): ${d.delta.map(x => `${x.key} ${x.prev}→${x.now}`).join(' · ')}` : `Δ 없음 — ${d.note}`) : '';
  return { value: bits.join(' · '), note };
}

const opt = (argv, k) => { const i = argv.indexOf(k); if (i < 0) return null; const v = argv[i + 1]; return v && !v.startsWith('--') ? v : null; };
const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function run(argv = process.argv.slice(2), root = path.resolve(__dirname, '..')) {
  const json = argv.includes('--json');
  const bundles = gatherBundles(root);
  const find = id => bundles.find(b => b.id === String(id || '').replace(/^\[|\]$/g, '')) || null;

  if (argv.includes('--check')) {
    const index = buildIndex(root);
    const target = opt(argv, '--check');
    const list = target ? [find(target)].filter(Boolean) : bundles;
    if (target && !list.length) { console.error(`run-bundle: ${target} 문서를 ${SPRINT_DIR} 에서 찾지 못했다.`); return OUTCOME.CLARIFY; }
    const issues = list.flatMap(b => checkBundle(b, index).map(q => ({ key: b.id, ...q })));
    if (json) { console.log(JSON.stringify({ bundles: list.map(b => b.id), issues }, null, 2)); return issues.length ? OUTCOME.CLARIFY : OUTCOME.PASS; }
    if (!issues.length) { console.log(`run-bundle 통과: 묶음 ${list.length}건, 발행 검사 질문 없음.`); return OUTCOME.PASS; }
    console.error('\n[run-bundle] 묶음 발행 검사 (CLARIFY — 차단하지 않는다):');
    issues.forEach(i => console.error(`  ? ${i.key} ${i.code}: ${i.msg}`));
    return OUTCOME.CLARIFY;
  }

  if (argv.includes('--review') || argv.includes('--record')) {
    const b = find(opt(argv, '--review') || opt(argv, '--record'));
    if (!b || b.malformed) { console.error('run-bundle: 묶음 문서를 찾지 못했다 — `--review WF-00a` 처럼 ID 를 준다.'); return OUTCOME.CLARIFY; }
    const rows = journal.parseRows(journal.read(root));
    const rr = reviewRows(b, gatherWos(root), rows);
    if (argv.includes('--review')) {
      if (json) { console.log(JSON.stringify({ bundle: b.id, rows: rr, metrics: runMetrics(rr) }, null, 2)); return OUTCOME.PASS; }
      process.stdout.write(renderReview(b, rr));
      // 범위의 PLAN 이 끝났으면 그 완료 기록을 같은 자리에서 다룬다([PRO-38] ④) — 사람은 WO 판정과 PLAN 결과를 한 번에 본다.
      const done = finishedPlans(root, b);
      if (done.length) console.log(`\nPLAN 완료 기록 초안 대상(자식 전부 종결 · 기록 없음): ${done.join(' ')} — node scripts/scaffold.js EVD --parent <PLAN> --write`);
      return OUTCOME.PASS;
    }
    const dir = path.join(root, ANALYTICS_DIR);
    let existing = [];
    try { existing = fs.readdirSync(dir).map(f => (f.match(ANL_RE) || [])[1]).filter(Boolean); } catch { /* 없음 */ }
    const letter = nextLetter(existing);
    if (!letter) { console.error('run-bundle: 회차 글자가 바닥났다(ANL-00z) — 계보 재설계가 필요하다.'); return OUTCOME.CLARIFY; }
    const date = localDate();
    const txt = renderRecord({ bundle: b, rr, metrics: runMetrics(rr), eta: journal.eta([b.wos], rows.filter(r => !b.wos.includes(r.wo))), letter, date, adopter: !isTemplateRepo(root), donePlans: finishedPlans(root, b) });
    if (argv.includes('--write')) {
      const file = path.join(dir, `ANL-00${letter}_run_${date.replace(/-/g, '')}.md`);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(file, txt);
      console.log(`run-bundle: 회차 기록 초안 작성 → ${ANALYTICS_DIR}/${path.basename(file)} (판정·방향 한 행·판정 시간은 사람이 채운다)`);
      return OUTCOME.PASS;
    }
    process.stdout.write(txt);
    return OUTCOME.PASS;
  }

  const sc = opt(argv, '--scope');
  const c = gather(root, sc ? sc.split(',').map(s => s.trim()).filter(Boolean) : []);
  if (json) { console.log(JSON.stringify(c, null, 2)); return c.questions.length ? OUTCOME.CLARIFY : OUTCOME.PASS; }
  console.log(`# run-bundle — 묶음 후보 (범위: ${c.scope.join(' ') || '없음'})\n`);
  console.log(`  방향    ${c.direction.confirmable ? '확인 가능 — 사람에게 한 줄 확인' : `미확인(${c.direction.reasons.join(' · ')}) — node scripts/direction-check.js`}`);
  console.log(`  포함    WO ${c.included.length}건 · 분할 ${c.partitions.length}개`);
  console.log(`  예상    ${journal.etaLine(c.eta)}`);
  for (const p of c.partitions) {
    console.log(`\n  분할 ${p.root} (${p.wos.length}건 — 한 서브에이전트, 단계 순서대로)`);
    for (const s of p.stages) for (const w of s.wos) { const x = c.included.find(i => i.wo === w); console.log(`    ${s.stage}단계  [${w}] ${x.title || ''}  ← ${x.unit}`); }
  }
  if (c.excluded.length) { console.log(`\n  제외 ${c.excluded.length}건`); for (const e of c.excluded) console.log(`    [${e.wo}] ${e.reason} — ${e.detail}`); }
  if (c.readyReserved.length) console.log(`\n  착수 판단 후보(예약 · 조건의 선행 문서가 전부 종결 — 포함하지 않았다. 사람이 정한다): ${c.readyReserved.map(r => `[${r.wo}]`).join(' ')}`);
  if (c.overlaps.length) { console.log('\n  분할 사이 겹침(직렬화 또는 사람에게)'); for (const o of c.overlaps) console.log(`    ${o.a} ↔ ${o.b} — ${o.why}`); }
  if (c.lockRisk.length) console.log(`\n  잠금 충돌 위험: 같은 부모 아래 포함 WO 가 여럿 — ${c.lockRisk.map(l => `${l.parent}(${l.wos.length})`).join(' · ')}. 앞의 WO 가 Verifying 이 되면 그 부모의 편집이 잠긴다(blast-radius).`);
  console.log(`\n  묶음 문서 뼈대: node scripts/scaffold.js WF --scope ${c.scope.join(',') || '<PLAN-…>'} --title "<제목>" --slug <slug>`);
  if (c.questions.length) {
    console.error('\n[run-bundle] 질문 (CLARIFY — 차단하지 않는다):');
    c.questions.forEach(q => console.error(`  ? (${q.code}) ${q.msg}`));
    return OUTCOME.CLARIFY;
  }
  return OUTCOME.PASS;
}

module.exports = { candidates, gather, parseBundle, checkBundle, gatherBundles, bundleSection, renderBundle, reviewRows, runMetrics, renderReview, renderRecord,
  nextLetter, parseSnapshot, runRecords, roundDelta, summary, run, CONTRACT, MAX_SCOPE, REASONS, ANL_RE, RUN_RE };

if (require.main === module) process.exit(withContract(CONTRACT, argv => run(argv))());
