#!/usr/bin/env node
// scripts/plan-close.js
// PLAN 종료 점검([PRO-38] ③) — `work-close` 의 거울. WO 는 닫는 절차가 있고 PLAN 은 없었다.
//
// PLAN 은 "자식이 전부 종결되면 원장에 접고 지운다"는 GC 규칙만 있었다. 그 사이에 **이 기획이 약속한 것을 실제로 얼마나 했는가**를
// 적는 자리가 없었다. 완료 기록은 PLAN 과 같은 계보 ID 의 EVD 문서다(`PLAN-01a` ↔ `EVD-01a_<slug>.md`) — 약속과 결과가 짝을 이룬다.
//
// 이 도구가 하는 일(전부 읽기 전용):
//   (기본)          WO 를 직접 자식으로 가진 PLAN 마다 — 자식이 전부 종결인가 · 짝 기록이 있는가 · 기록이 낡았는가 · 상태가 어긋나는가.
//   --draft PLAN-x  완료 기록 뼈대를 stdout 으로(하위 작업 표 · 시간 · PLAN 목표 항목의 빈 판정 칸). 파일을 만드는 것은 `scaffold EVD`.
//
// 넘지 않는 선: 종결은 사람이 정한다([ADR-12]) — 도구는 "기록할 때가 됐다"를 묻고 뼈대를 낼 뿐, 상태를 바꾸지 않는다.
//   막지 않는다 — 기록이 없어도 종결은 된다. PLAN 본문은 고치지 않는다(Schema). "다 했다"와 "약속을 지켰다"는 다르고, 그 차이를
//   사람이 적는 것이 이 기록이다.
// 실행: node scripts/plan-close.js [PLAN-01a] [--draft PLAN-01a] [--json] [--contract]
const fs = require('fs');
const path = require('path');
const { buildIndex } = require('./zfs_index');
const { lineageAncestors } = require('./query');
const { TERMINAL_STATUS, isWaiting, isTemplateRepo } = require('./adapter');
const { withContract, OUTCOME } = require('./gate-contract');

const CONTRACT = {
  gate: 'Plan Close (plan-close — PLAN 종료 점검 · 완료 기록 뼈대)',
  input: 'ZFS 색인(PLAN · 자식 WO 의 상태 · 선언 부모) · 짝 기록(같은 계보 ID 의 EVD 문서)의 frontmatter 와 첫 절 · 실행 일지(시간)',
  predicate: 'WO 를 직접 자식으로 가진 PLAN 의 자식이 전부 종결이면 짝 기록이 있다. 기록은 결과(result)와 "약속 대비 결과" 절을 갖고, 기록의 하위 작업 수는 색인과 같고, 기록과 PLAN 의 상태가 어긋나지 않는다',
  scope: '구조와 상태만 본다 — 결과 판정이 옳은지, 근거가 실제로 그것을 증명하는지는 판정하지 않는다(사람의 판정). PLAN 이 아닌 부모(PRO 등)의 계보는 범위 밖이다',
  outcomes: ['PASS', 'CLARIFY'],
  failure_mode: '후보(기록할 때가 된 PLAN)와 기록의 빈 칸·낡음·상태 어긋남을 질문으로 표면화하고 CLARIFY(3) — 종결도 GC 도 막지 않는다',
};

const EVD_DIR = '.union-stack/verification/derived';
const RESULTS = ['met', 'partial', 'not-met', 'superseded'];
const keyOf = d => `${d.domain}-${d.id}`;

/** WO → 가장 가까운 PLAN(순수). 선언 부모가 PLAN 이면 그것, 아니면 산술 조상 PLAN 중 가장 긴 ID. 없으면 null. */
function nearestPlan(wo, index) {
  const a = lineageAncestors(wo.id, index, 'WO');
  const declared = a.declared.filter(d => d.domain === 'PLAN');
  if (declared.length) return declared[0].id;
  if (wo.arithmetic === false) return null;
  const arith = index.filter(d => d.domain === 'PLAN' && a.ids.has(d.id)).sort((x, y) => y.id.length - x.id.length);
  return arith.length ? arith[0].id : null;
}

/**
 * PLAN 종료 점검(순수). index: 색인 · records: Map(planId → {status, result, closedWos, promiseFilled, file}) · only: PLAN id(선택).
 * 반환 { plans:[{plan, status, children, open, reserved, allTerminal, record, state, questions}], candidates, issues }.
 * state: 'open'(할 일이 남았다) · 'candidate'(전부 종결 · 기록 없음) · 'draft'(기록 작성 중) · 'recorded'(기록 Closed) · 'unrecorded'(종결됐는데 기록 없음).
 */
function planClose({ index = [], records = new Map(), only = null }) {
  const wos = index.filter(d => d.domain === 'WO');
  const byPlan = new Map();
  for (const w of wos) { const p = nearestPlan(w, index); if (p) (byPlan.get(p) || byPlan.set(p, []).get(p)).push(w); }
  const plans = [];
  for (const p of index.filter(d => d.domain === 'PLAN').sort((a, b) => a.id.localeCompare(b.id))) {
    if (only && p.id !== only) continue;
    const kids = (byPlan.get(p.id) || []).sort((a, b) => a.id.localeCompare(b.id));
    if (!kids.length) continue;                                // 짝의 단위 = WO 를 직접 자식으로 가진 PLAN([PRO-38] §8-2)
    const reserved = kids.filter(k => isWaiting(k.status));
    const open = kids.filter(k => !TERMINAL_STATUS.has(k.status) && !isWaiting(k.status));
    const allTerminal = kids.every(k => TERMINAL_STATUS.has(k.status));
    const closed = kids.filter(k => TERMINAL_STATUS.has(k.status)).length;
    const rec = records.get(p.id) || null;
    const planDone = TERMINAL_STATUS.has(p.status);
    const questions = [];
    const key = `PLAN-${p.id}`;
    let state;
    if (!rec) {
      if (planDone) { state = 'unrecorded'; if (p.status !== 'Superseded') questions.push({ code: 'no-record', msg: `${key} 은 ${p.status} 인데 완료 기록(EVD-${p.id})이 없다 — 약속 대비 결과를 적는가? 막지 않는다.` }); }
      else if (allTerminal) { state = 'candidate'; questions.push({ code: 'record-candidate', msg: `${key} 의 자식 WO ${kids.length}건이 전부 종결 — 완료 기록 후보(node scripts/plan-close.js --draft ${key}).` }); }
      else state = 'open';
    } else {
      state = rec.status === 'Closed' ? 'recorded' : 'draft';
      if (!rec.result) questions.push({ code: 'no-result', msg: `EVD-${p.id} 에 result 가 없다 — ${RESULTS.join(' / ')} 중 무엇인가?` });
      else if (!RESULTS.includes(rec.result)) questions.push({ code: 'bad-result', msg: `EVD-${p.id} 의 result "${rec.result}" 는 어휘 밖이다 — ${RESULTS.join(' / ')}.` });
      if (!rec.promiseFilled && rec.result !== 'superseded') questions.push({ code: 'empty-promise', msg: `EVD-${p.id} 의 "약속 대비 결과" 절이 비었다 — 항목별 판정과 근거(WO · 영수증 · 커밋)를 적는다.` });
      if (Number.isFinite(rec.closedWos) && rec.closedWos !== closed) questions.push({ code: 'stale-count', msg: `EVD-${p.id} 의 closed_wos ${rec.closedWos} ≠ 색인 ${closed} — 기록이 낡았다(뼈대를 다시 낸다).` });
      if (rec.status === 'Closed' && !planDone && p.status !== 'Verifying') questions.push({ code: 'state-mismatch', msg: `기록은 Closed 인데 ${key} 은 ${p.status || '(미기입)'} 다 — PLAN 의 상태 전이는 사람의 승인이다(회고의 일괄 승인 문법).` });
      if (rec.status === 'Closed' && !allTerminal) questions.push({ code: 'closed-with-open', msg: `기록은 Closed 인데 열린 자식이 있다: ${[...open, ...reserved].map(k => `WO-${k.id}`).join(' ')} — 범위에서 뺀 것이면 "계획과 달라진 것"에 적는다.` });
      if (planDone && rec.status !== 'Closed') questions.push({ code: 'record-open', msg: `${key} 은 ${p.status} 인데 기록은 ${rec.status || '(미기입)'} 다 — 판정을 마쳤으면 기록을 Closed 로.` });
    }
    plans.push({ plan: key, id: p.id, status: p.status || null, file: p.file, children: kids.map(k => ({ wo: `WO-${k.id}`, status: k.status || null, file: k.file })),
      open: open.map(k => `WO-${k.id}`), reserved: reserved.map(k => `WO-${k.id}`), closed, allTerminal, record: rec, state, questions });
  }
  return { plans, candidates: plans.filter(x => x.state === 'candidate').map(x => x.plan), issues: plans.flatMap(x => x.questions.map(q => ({ key: x.plan, ...q }))) };
}

/** 기록 문서 텍스트 → 레코드(순수). frontmatter 없으면 null. */
function parseRecord(txt, file = null) {
  const m = String(txt || '').match(/^(?:\s|<!--[\s\S]*?-->)*---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const f = k => { const x = m[1].match(new RegExp(`^${k}:\\s*(.*)$`, 'm')); return x ? x[1].replace(/\s+#.*$/, '').replace(/^["']|["']$/g, '').trim() || null : null; };
  const body = String(txt).slice(m[0].length);
  const sec = body.match(/^##\s*약속 대비 결과[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/m);
  // 채워졌다 = 표의 판정 칸에 값이 하나라도 있거나, 표 밖의 서술 줄이 있다. 뼈대 그대로(빈 판정 칸)는 채워진 것이 아니다.
  const rows = sec ? sec[1].split(/\r?\n/).filter(l => /^\|/.test(l) && !/^\|\s*-/.test(l)).slice(1) : [];
  const filled = rows.some(r => { const c = r.split(/(?<!\\)\|/).slice(1, -1).map(x => x.trim()); return c.length >= 2 && c[1] && c[1] !== '—'; })
    || (sec ? sec[1].split(/\r?\n/).some(l => l.trim() && !/^\|/.test(l) && !/^<!--/.test(l.trim()) && !/^- \(/.test(l.trim())) : false);
  const n = f('closed_wos');
  return { file, status: (f('status') || '').split(/\s/)[0] || null, result: (f('result') || '').split(/\s/)[0] || null, closedWos: n != null && /^\d+$/.test(n) ? +n : null, promiseFilled: filled, parent: f('parent') };
}

/** 짝 기록 수집(읽기) — 색인의 EVD 문서 중 같은 ID 의 PLAN 이 있거나 `parent: PLAN-…` 을 선언한 것. */
function gatherRecords(root, index) {
  const out = new Map();
  for (const d of index.filter(x => x.domain === 'EVD')) {
    let rec = null;
    try { rec = parseRecord(fs.readFileSync(path.join(root, d.file), 'utf8'), d.file); } catch { /* 읽기 실패 = 기록 없음 */ }
    if (!rec) continue;
    const pid = rec.parent && /^PLAN-/.test(rec.parent) ? rec.parent.replace(/^PLAN-/, '') : d.id;
    out.set(pid, rec);
  }
  return out;
}

/** 수집(읽기). */
function gather(root = path.resolve(__dirname, '..'), only = null) {
  const index = buildIndex(root);
  return planClose({ index, records: gatherRecords(root, index), only });
}

/** PLAN 본문에서 약속 항목(순수) — 목표·요구·수용 기준 절의 목록 항목. 없으면 빈 배열(뼈대는 빈 행 하나를 낸다). */
function promiseItems(planText, max = 12) {
  const body = String(planText || '').replace(/^(?:\s|<!--[\s\S]*?-->)*---\r?\n[\s\S]*?\r?\n---/, '');
  const out = [];
  let on = false;
  for (const line of body.split(/\r?\n/)) {
    const h = line.match(/^#{2,4}\s+(.*)$/);
    if (h) { on = /목표|요구|수용|범위|goal|requirement|acceptance|scope/i.test(h[1]); continue; }
    const li = line.match(/^\s*(?:[-*]|\d+\.)\s+(.+)$/);
    if (on && li) out.push(li[1].replace(/\|/g, '\\|').trim().slice(0, 120));
    if (out.length >= max) break;
  }
  return out;
}

const human = m => (m == null ? '알 수 없음' : m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`);

/**
 * 완료 기록 뼈대(순수). p: planClose 의 plan 레코드 · planText: PLAN 본문 · rows: 실행 일지 행 · slugTitle: 제목.
 * 생성 값(하위 작업 표 · closed_wos · 시간)은 도구가 채우고, 판정 칸은 비운다 — 초안은 에이전트가, 판정은 사람이.
 */
function renderRecord({ p, planText = '', rows = [], title = null, adopter = false }) {
  const pro = adopter ? 'up:PRO-38' : 'PRO-38';
  const items = promiseItems(planText);
  const ends = rows.filter(r => r.ev === 'end');
  const last = k => [...ends].reverse().find(r => r.wo === k) || null;
  const tsum = key => { const v = p.children.map(c => last(c.wo)).filter(Boolean).map(r => r[key]).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const kidRows = p.children.map(c => { const j = last(c.wo); return `| [${c.wo}] | ${c.status || '—'} | ${j ? human(j.workMin != null ? j.workMin : j.wallMin) : '—'} |`; });
  return [
    `<!-- [Wiki] PLAN 완료 기록([${pro}]) — 약속([${p.plan}])과 결과가 같은 계보 ID 로 짝을 이룬다. Closed 뒤에는 행 추가만. -->`,
    '---', `id: EVD-${p.id}`, `title: ${title || `${p.plan} 완료 기록`}`, 'status: Draft', `parent: ${p.plan}`,
    `result: ""            # ${RESULTS.join(' | ')} — 사람이 판정한다`, `closed_wos: ${p.closed}          # 생성 — 손으로 적지 않는다`, 'version: 1.0', '---',
    `# [EVD-${p.id}] ${title || `${p.plan} 완료 기록`}`, '',
    '## 약속 대비 결과', '', '| 약속(PLAN 의 목표·요구) | 판정(충족 / 부분 / 미충족) | 근거(WO · 영수증 · 커밋) |', '|---|---|---|',
    ...(items.length ? items.map(i => `| ${i} | | |`) : ['| (PLAN 의 목표 항목을 옮긴다) | | |']), '',
    '## 하위 작업', '', '| WO | 최종 상태 | 소요 |', '|---|---|---|', ...kidRows, '',
    ...(p.reserved.length ? [`- 예약으로 남긴 것: ${p.reserved.map(k => `[${k}]`).join(' ')}`, ''] : []),
    ...(p.open.length ? [`- 아직 열린 것: ${p.open.map(k => `[${k}]`).join(' ')} — 이 기록은 이르다(범위에서 뺀 것이면 아래 절에 적는다).`, ''] : []),
    '## 계획과 달라진 것', '', '- (범위에서 뺀 것 · 더한 것 · 이유 한 줄씩. 없으면 "없음")', '',
    '## 시간', '', `- 실제(실행 일지의 합): 작업 ${human(tsum('workMin'))} · 벽시계 ${human(tsum('wallMin'))}`, '- 예상: (있었다면 적는다)', '',
    '## 남긴 것', '', '- (후속 PLAN·WO · 예약으로 돌린 것 · 미확인. 없으면 "없음")', '',
    '## 방향', '', '- (연결된 PHASE 의 gate 에 기여한 것 한 줄. 연결이 없으면 "무연결")', '',
    '## 후보', '', '- (교훈 · HISTORY 후보 — 후보까지만. 없으면 "없음")', '',
  ].join('\n');
}

/** health 한 줄(순수). 점검 대상 PLAN 이 없으면 null. */
function summary(r) {
  if (!r || !r.plans.length) return null;
  const n = s => r.plans.filter(p => p.state === s).length;
  const other = r.issues.filter(i => i.code !== 'record-candidate').length;
  return { value: `완료 기록 후보 ${n('candidate')} · 작성 중 ${n('draft')} · 기록됨 ${n('recorded')} (점검 대상 PLAN ${r.plans.length})`,
    note: [r.candidates.length ? `후보: ${r.candidates.join(' ')}` : '', other ? `질문 ${other}건 — node scripts/plan-close.js` : ''].filter(Boolean).join(' · '), candidates: r.candidates.length, questions: other };
}

function run(argv = process.argv.slice(2), root = path.resolve(__dirname, '..')) {
  const json = argv.includes('--json');
  const di = argv.indexOf('--draft');
  const norm = s => String(s || '').replace(/^\[|\]$/g, '').replace(/^PLAN-/, '');
  if (di >= 0) {
    const id = norm(argv[di + 1]);
    const r = gather(root, id);
    const p = r.plans[0];
    if (!id || !p) { console.error(`plan-close: PLAN-${id || '?'} 을 찾지 못했거나 직접 자식 WO 가 없다 — 짝의 단위는 WO 를 직접 자식으로 가진 PLAN 이다.`); return OUTCOME.CLARIFY; }
    let planText = ''; try { planText = fs.readFileSync(path.join(root, p.file), 'utf8'); } catch { /* 지워진 PLAN — 빈 판정 행 하나 */ }
    const journal = require('./run-journal');
    process.stdout.write(renderRecord({ p, planText, rows: journal.parseRows(journal.read(root)), adopter: !isTemplateRepo(root) }));
    return OUTCOME.PASS;
  }
  const target = argv.find(a => !a.startsWith('--'));
  const r = gather(root, target ? norm(target) : null);
  if (json) { console.log(JSON.stringify(r, null, 2)); return r.issues.length ? OUTCOME.CLARIFY : OUTCOME.PASS; }
  if (target && !r.plans.length) { console.error(`plan-close: ${target} 을 찾지 못했거나 직접 자식 WO 가 없다.`); return OUTCOME.CLARIFY; }
  console.log(`# plan-close — PLAN 종료 점검 (WO 를 직접 자식으로 가진 PLAN ${r.plans.length}건)\n`);
  for (const p of r.plans) {
    const tail = p.state === 'open' ? `열린 ${p.open.length} · 예약 ${p.reserved.length}` : p.state === 'candidate' ? '전부 종결 · 기록 없음' : p.record ? `기록 ${p.record.status || '?'}${p.record.result ? ` · ${p.record.result}` : ''}` : '기록 없음';
    console.log(`  ${p.plan.padEnd(12)} ${String(p.status || '—').padEnd(13)} 자식 ${p.closed}/${p.children.length} 종결  ${p.state.padEnd(10)} ${tail}`);
  }
  if (!r.issues.length) { console.log('\nplan-close 통과: 질문 없음.'); return OUTCOME.PASS; }
  console.error('\n[plan-close] 질문 (CLARIFY — 종결도 GC 도 막지 않는다):');
  r.issues.forEach(i => console.error(`  ? ${i.key} ${i.code}: ${i.msg}`));
  return OUTCOME.CLARIFY;
}

module.exports = { planClose, nearestPlan, parseRecord, gatherRecords, gather, promiseItems, renderRecord, summary, run, CONTRACT, RESULTS, EVD_DIR };

if (require.main === module) process.exit(withContract(CONTRACT, argv => run(argv))());
