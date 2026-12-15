// scripts/plan-close.test.js
// PLAN 종료 점검([PRO-38] ③) 순수 로직 + 임시 루트. 실행: node scripts/plan-close.test.js
// 가드 먼저([ADR-40]): 자식 전부 종결 · 기록 없음 → 후보 / 예약된 자식이 있으면 후보가 아니다 / 기록의 빈 칸·낡음·상태 어긋남은 질문 /
//   뼈대의 생성 값은 색인과 일치 / 도구는 상태를 바꾸지 않는다(읽기 전용).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { planClose, nearestPlan, parseRecord, promiseItems, renderRecord, summary, gather, run, CONTRACT, RESULTS } = require('./plan-close');
const { validateContract, OUTCOME } = require('./gate-contract');

let pass = 0, fail = 0;
function check(label, got, exp) {
  const ok = JSON.stringify(got) === JSON.stringify(exp);
  if (ok) pass++; else { fail++; console.error(`FAIL ${label}: got ${JSON.stringify(got)}, exp ${JSON.stringify(exp)}`); }
}

check('계약 완전성', validateContract(CONTRACT).length, 0);
check('계약: 차단 없음', CONTRACT.outcomes, ['PASS', 'CLARIFY']);
check('결과 어휘 넷', RESULTS, ['met', 'partial', 'not-met', 'superseded']);

const I = (domain, id, status, extra = {}) => ({ domain, id, status, file: `${domain}-${id}.md`, parents: [], consumers: [], ...extra });
const index = [
  I('PLAN', '01', 'Active'), I('PLAN', '01a', 'Active'), I('WO', '01a-1', 'Closed'), I('WO', '01a-2', 'Superseded'),
  I('PLAN', '02', 'Active'), I('WO', '02a-1', 'Closed'), I('WO', '02a-2', 'Reserved'),
  I('PLAN', '03', 'Active'), I('WO', '03a-1', 'Closed'), I('WO', '03a-2', 'Active'),
  I('PLAN', '04', 'Crystallized'), I('WO', '04a-1', 'Closed'),
  I('PLAN', '05', 'Active'),
  I('PLAN', '06', 'Active'), I('WO', '345', 'Closed', { parents: ['PLAN-06'], arithmetic: false }),
  I('PLAN', '07', 'Superseded'), I('WO', '07a-1', 'Superseded'),
  I('PRO', '20', 'Approved'), I('WO', '20a-1', 'Closed', { parents: ['PRO-20'] }),
];
check('가장 가까운 PLAN: 긴 ID 우선 · 선언 부모 · PLAN 아닌 부모는 null', [nearestPlan(index[2], index), nearestPlan(index[14], index), nearestPlan(index[18], index)], ['01a', '06', null]);
const r = planClose({ index });
const P = id => r.plans.find(p => p.id === id);
check('짝의 단위 = WO 를 직접 자식으로 가진 PLAN(부모 PLAN-01 · 자식 없는 PLAN-05 는 빠진다)', r.plans.map(p => p.id), ['01a', '02', '03', '04', '06', '07']);
check('자식 전부 종결(무력화 포함) · 기록 없음 → 후보', [P('01a').state, P('01a').closed, P('01a').questions.map(q => q.code)], ['candidate', 2, ['record-candidate']]);
check('예약된 자식이 있으면 후보가 아니다(할 일이 남았다)', [P('02').state, P('02').reserved, P('02').questions], ['open', ['WO-02a-2'], []]);
check('열린 자식이 있으면 open', [P('03').state, P('03').open], ['open', ['WO-03a-2']]);
check('종결된 PLAN 에 기록 없음 → 질문(막지 않는다)', [P('04').state, P('04').questions.map(q => q.code)], ['unrecorded', ['no-record']]);
check('선언 부모로만 이어진 WO(전역 일련번호)도 센다', [P('06').state, P('06').children.map(c => c.wo)], ['candidate', ['WO-345']]);
check('무력화된 PLAN 은 기록을 묻지 않는다', P('07').questions, []);
check('후보 목록', r.candidates, ['PLAN-01a', 'PLAN-06']);
check('only: 한 PLAN 만', planClose({ index, only: '02' }).plans.map(p => p.id), ['02']);

// 기록이 있을 때
const rec = (o = {}) => ({ status: 'Draft', result: 'met', closedWos: 2, promiseFilled: true, ...o });
const withRec = o => planClose({ index, records: new Map([['01a', rec(o)]]), only: '01a' }).plans[0];
check('갖춘 초안: 질문 0 · state draft', [withRec().state, withRec().questions], ['draft', []]);
check('result 없음 · 어휘 밖', [withRec({ result: null }).questions.map(q => q.code), withRec({ result: 'done' }).questions.map(q => q.code)], [['no-result'], ['bad-result']]);
check('약속 대비 결과 절이 비었다(superseded 는 한 줄로 족하다)', [withRec({ promiseFilled: false }).questions.map(q => q.code), withRec({ promiseFilled: false, result: 'superseded' }).questions], [['empty-promise'], []]);
check('하위 작업 수가 색인과 다르면 낡음', withRec({ closedWos: 1 }).questions.map(q => q.code), ['stale-count']);
check('기록 Closed 인데 PLAN 은 Active → 상태 어긋남', [withRec({ status: 'Closed' }).state, withRec({ status: 'Closed' }).questions.map(q => q.code)], ['recorded', ['state-mismatch']]);
check('PLAN 이 Verifying 이면 어긋남이 아니다(판정 중)', planClose({ index: index.map(d => d.domain === 'PLAN' && d.id === '01a' ? { ...d, status: 'Verifying' } : d), records: new Map([['01a', rec({ status: 'Closed' })]]), only: '01a' }).plans[0].questions, []);
check('기록 Closed 인데 열린 자식', planClose({ index, records: new Map([['03', rec({ status: 'Closed', closedWos: 1 })]]), only: '03' }).plans[0].questions.map(q => q.code), ['state-mismatch', 'closed-with-open']);
check('PLAN 종결 · 기록 Draft → 기록을 닫는가', planClose({ index, records: new Map([['04', rec({ closedWos: 1 })]]), only: '04' }).plans[0].questions.map(q => q.code), ['record-open']);
check('PLAN 종결 · 기록 Closed → 질문 0', planClose({ index, records: new Map([['04', rec({ status: 'Closed', closedWos: 1 })]]), only: '04' }).plans[0].questions, []);

// 뼈대
const planText = ['---', 'id: PLAN-01a', 'status: Active', '---', '# x', '## 배경', '- 배경 항목(약속 아님)', '## 목표', '- 결제 승인 흐름', '- 환불 | 부분 환불', '## 수용 기준', '1. 영수증 발행', '## 메모', '- 잡담'].join('\n');
check('약속 항목: 목표·수용 기준 절의 목록만', promiseItems(planText), ['결제 승인 흐름', '환불 \\| 부분 환불', '영수증 발행']);
const J = (wo, workMin, wallMin) => ({ ev: 'end', wo, workMin, wallMin });
const body = renderRecord({ p: P('01a'), planText, rows: [J('WO-01a-1', 30, 90), J('WO-01a-2', null, 20)] });
const back = parseRecord(body);
check('뼈대: 같은 ID · Draft · 부모 · 생성 값(closed_wos = 색인)', [/^id: EVD-01a$/m.test(body), back.status, back.parent, back.closedWos], [true, 'Draft', 'PLAN-01a', 2]);
check('뼈대: result·판정 칸은 비어 있다(도구가 판정하지 않는다)', [back.result, back.promiseFilled, body.split('\n').filter(l => /^\| (결제|환불|영수증)/.test(l)).every(l => /\| \| \|$/.test(l))], [null, false, true]);
check('뼈대: 하위 작업 표 · 시간 합', [/\| \[WO-01a-1\] \| Closed \| 30분 \|/.test(body), /\| \[WO-01a-2\] \| Superseded \| 20분 \|/.test(body), /작업 30분 · 벽시계 1시간 50분/.test(body)], [true, true, true]);
check('뼈대로 만든 기록의 남은 질문 = 결과와 약속 절', planClose({ index, records: new Map([['01a', back]]), only: '01a' }).plans[0].questions.map(q => q.code), ['no-result', 'empty-promise']);
check('판정 칸을 채우면 promiseFilled', parseRecord(body.replace('| 결제 승인 흐름 | | |', '| 결제 승인 흐름 | 충족 | WO-01a-1 |').replace('result: ""', 'result: partial')), { file: null, status: 'Draft', result: 'partial', closedWos: 2, promiseFilled: true, parent: 'PLAN-01a' });
check('어답터 뼈대는 up: 접두 · 열린 자식 경고 · 예약 표기', [/\[up:PRO-38\]/.test(renderRecord({ p: P('01a'), adopter: true })), /아직 열린 것: \[WO-03a-2\]/.test(renderRecord({ p: P('03') })), /예약으로 남긴 것: \[WO-02a-2\]/.test(renderRecord({ p: P('02') }))], [true, true, true]);
check('frontmatter 없는 기록은 null', parseRecord('# x'), null);
check('health 한 줄', [summary(r).value, summary(r).candidates, summary({ plans: [] })], ['완료 기록 후보 2 · 작성 중 0 · 기록됨 0 (점검 대상 PLAN 6)', 2, null]);

// 임시 루트 — 읽기 전용 · CLI
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'planclose-'));
try {
  const w = (rel, txt) => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.writeFileSync(path.join(tmp, rel), txt); };
  const silent = fn => { const co = console.log, e = console.error, so = process.stdout.write; console.log = () => {}; console.error = () => {}; process.stdout.write = () => true; try { return fn(); } finally { console.log = co; console.error = e; process.stdout.write = so; } };
  w('.union-stack/plan/PLAN-01a_pay.md', '---\nstatus: Active\n---\n# p\n## 목표\n- 결제\n');
  w('.union-stack/sprint/archived/WO-01a-1_a.md', '---\nid: WO-01a-1\nstatus: Closed\n---\n');
  w('.union-stack/plan/PLAN-02_ship.md', '---\nstatus: Active\n---\n# p\n');
  w('.union-stack/sprint/WO-02a-1_b.md', '---\nid: WO-02a-1\nstatus: Active\n---\n');
  const snap = () => JSON.stringify(fs.readdirSync(tmp, { recursive: true }).sort());
  const before = snap();
  check('임시 루트: 보관된 WO 도 자식으로 센다 → 후보', gather(tmp).candidates, ['PLAN-01a']);
  check('CLI: 후보가 있으면 CLARIFY(3)', silent(() => run([], tmp)), OUTCOME.CLARIFY);
  check('CLI --draft → PASS · 없는 PLAN 은 CLARIFY', [silent(() => run(['--draft', 'PLAN-01a'], tmp)), silent(() => run(['--draft', 'PLAN-99'], tmp))], [OUTCOME.PASS, OUTCOME.CLARIFY]);
  check('읽기 전용(파일 변화 없음)', snap(), before);
  w('.union-stack/verification/derived/EVD-01a_pay_result.md', renderRecord({ p: gather(tmp, '01a').plans[0] }).replace('result: ""', 'result: met').replace('| (PLAN 의 목표 항목을 옮긴다) | | |', '| 결제 | 충족 | WO-01a-1 |'));
  const g2 = gather(tmp);
  check('짝 기록을 같은 ID 로 찾는다 → 후보에서 빠지고 질문 0', [g2.candidates, g2.plans[0].state, g2.issues], [[], 'draft', []]);
  check('CLI: 질문 없으면 PASS', silent(() => run([], tmp)), OUTCOME.PASS);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
