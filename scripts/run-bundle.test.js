// scripts/run-bundle.test.js
// 실행 묶음([PRO-35] ①②⑤⑥) 순수 로직 + 임시 루트 CLI. 실행: node scripts/run-bundle.test.js
// 가드 먼저([ADR-40]): 제외 사유(예약 · 예약된 상위 · 판정 대기 · 잠금 · 전제 · 발행 계약) · 분할·단계 · 겹침 · 묶음 발행 검사 ·
//   리뷰 표는 판정을 채우지 않는다 · 승인 WO 당 비용 · 같은 설정끼리만 Δ · 후보 계산은 읽기 전용.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { candidates, gather, parseBundle, checkBundle, bundleSection, renderBundle, reviewRows, runMetrics, renderReview, renderRecord,
  nextLetter, parseSnapshot, roundDelta, summary, run, CONTRACT, MAX_SCOPE } = require('./run-bundle');
const { parseWo } = require('./work-close');
const { validateContract, OUTCOME } = require('./gate-contract');

let pass = 0, fail = 0;
function check(label, got, exp) {
  const ok = JSON.stringify(got) === JSON.stringify(exp);
  if (ok) pass++; else { fail++; console.error(`FAIL ${label}: got ${JSON.stringify(got)}, exp ${JSON.stringify(exp)}`); }
}

check('계약 완전성', validateContract(CONTRACT).length, 0);
check('계약: 차단 없음', CONTRACT.outcomes, ['PASS', 'CLARIFY']);
check('범위 상한 10', MAX_SCOPE, 10);

// --- 합성 평면 ---
const I = (domain, id, status, extra = {}) => ({ domain, id, status, file: `${domain}-${id}.md`, parents: [], consumers: [], ...extra });
const W = (id, status, extra = {}) => ({ id, status, rawStatus: status, title: `t${id}`, parent: extra.parent || null, evidence: null, closed_by: [], missingSections: [], emptySections: [], malformed: false, ...extra });
const index = [
  I('PLAN', '01', 'Active'), I('PLAN', '01a', 'Active'), I('PLAN', '02', 'Active'), I('PLAN', '03', 'Reserved', { startWhen: '계약 체결' }), I('PLAN', '04', 'Active'), I('PLAN', '05', 'Closed'),
  I('WO', '01a-1', 'Active'), I('WO', '01a-2', 'Draft'), I('WO', '01a-3', 'Reserved', { startWhen: '[WO-01a-9] 종결' }), I('WO', '01a-9', 'Closed'),
  I('WO', '01a-4', 'Verifying'), I('WO', '01a-5', 'Draft'), I('WO', '01a-6', 'Draft'),
  I('WO', '02a1', 'Draft'), I('WO', '02a1-1', 'Draft'), I('WO', '02a-2', 'Draft', { parents: ['PLAN-01a'] }),
  I('WO', '03a-1', 'Draft'), I('WO', '90', 'Draft', { parents: ['PLAN-04'], arithmetic: false }), I('WO', '77a-1', 'Draft'), I('WO', '05a-1', 'Closed'),
];
const wos = [
  W('01a-1', 'Active', { parent: 'PLAN-01a' }), W('01a-2', 'Draft', { parent: 'PLAN-01a' }),
  W('01a-3', 'Reserved', { parent: 'PLAN-01a', startWhen: '[WO-01a-9] 종결' }), W('01a-9', 'Closed', { parent: 'PLAN-01a' }),
  W('01a-4', 'Verifying', { parent: 'PLAN-01a' }),
  W('01a-5', 'Draft', { parent: 'PLAN-01a', missingSections: ['수용 기준'] }), W('01a-6', 'Draft', { parent: 'PLAN-01a', emptySections: ['목표'] }),
  W('02a1', 'Draft', { parent: 'PLAN-02' }), W('02a1-1', 'Draft', { parent: 'WO-02a1' }), W('02a-2', 'Draft', { parent: 'PLAN-02' }),
  W('03a-1', 'Draft', { parent: 'PLAN-03' }), W('90', 'Draft', { parent: 'PLAN-04' }), W('77a-1', 'Draft', { parent: 'PLAN-77' }), W('05a-1', 'Closed', { parent: 'PLAN-05' }),
];
const c = candidates({ index, wos, scope: [], today: '2026-12-15' });
const ex = k => c.excluded.find(e => e.wo === k);
check('범위 미지정 = 종결되지 않은 PLAN 전부', c.scope, ['PLAN-01', 'PLAN-01a', 'PLAN-02', 'PLAN-03', 'PLAN-04']);
check('포함 = 열린(Draft·Active) WO 중 걸리는 것 없는 것', c.included.map(x => x.wo), ['WO-01a-1', 'WO-01a-2', 'WO-02a-2', 'WO-02a1', 'WO-02a1-1', 'WO-90']);
check('제외: 예약 WO(착수 조건과 함께)', [ex('WO-01a-3').reason, /착수 조건/.test(ex('WO-01a-3').detail)], ['reserved', true]);
check('착수 판단 후보: 조건의 선행 문서가 전부 종결인 예약 — 포함은 안 한다', [c.readyReserved.map(r => r.wo), c.included.some(x => x.wo === 'WO-01a-3')], [['WO-01a-3'], false]);
check('제외: 예약된 PLAN 의 하위', [ex('WO-03a-1').reason, /PLAN-03/.test(ex('WO-03a-1').detail)], ['reserved-parent', true]);
check('제외: Verifying 은 판정 대기', ex('WO-01a-4').reason, 'awaiting-judgment');
check('제외: 발행 계약 미충족(절 누락 · 빈 절)', [ex('WO-01a-5').reason, ex('WO-01a-6').reason, /빈 절: 목표/.test(ex('WO-01a-6').detail)], ['issuance', 'issuance', true]);
check('범위 밖(부모가 색인에 없음) · 종결 WO 는 목록에 없다', [c.included.concat(c.excluded).some(x => x.wo === 'WO-77a-1'), c.excluded.some(x => x.wo === 'WO-05a-1')], [false, false]);
check('선언 부모로만 이어진 WO 도 범위 안(전역 일련번호)', c.included.find(x => x.wo === 'WO-90').unit, 'PLAN-04');
check('분할 = 계보 뿌리', c.partitions.map(p => [p.root, p.wos.length]), [['01', 2], ['02', 3], ['90', 1]]);
check('단계: 조상 WO 가 포함돼 있으면 그 뒤', c.partitions[1].stages, [{ stage: 1, wos: ['WO-02a-2', 'WO-02a1'] }, { stage: 2, wos: ['WO-02a1-1'] }]);
check('분할 사이 겹침: 선언 부모가 다른 분할', c.overlaps, [{ a: 'WO-02a-2', b: 'PLAN-01a', why: '선언 부모가 다른 분할에 있다' }]);
check('겹침은 질문으로', c.questions.map(q => q.code), ['partition-overlap']);
check('잠금 충돌 위험: 같은 부모 아래 포함 WO 가 여럿', c.lockRisk.map(l => [l.parent, l.wos.length]), [['PLAN-01a', 2], ['PLAN-02', 2]]);

// 범위 지정 · 잠금 · 전제 · 빈 결과
const scoped = candidates({ index, wos, scope: ['PLAN-02'], today: '2026-12-15' });
check('범위 지정: 그 PLAN 아래만', scoped.included.map(x => x.wo), ['WO-02a-2', 'WO-02a1', 'WO-02a1-1']);
const lockIdx = [I('PLAN', '10', 'Active'), I('WO', '10a1', 'Draft'), I('WO', '10a1-1', 'Verifying'), I('FLOW', '11', 'Active')];
const lockC = candidates({ index: lockIdx, wos: [W('10a1', 'Draft', { parent: 'PLAN-10' }), W('10a1-1', 'Verifying', { parent: 'WO-10a1' })], scope: ['PLAN-10'] });
check('제외: 영향권에 Verifying 잠금(자기 자신의 상태가 아니라 자손)', [lockC.excluded.map(e => [e.wo, e.reason]), lockC.included.length], [[['WO-10a1', 'verifying-lock'], ['WO-10a1-1', 'awaiting-judgment']], 0]);
check('포함 0건이면 질문', lockC.questions.map(q => q.code), ['nothing-to-run']);
const orphan = candidates({ index: [I('PRO', '20', 'Approved'), I('WO', '20a-1', 'Draft', { parents: ['PRO-20'] })], wos: [W('20a-1', 'Draft', { parent: 'PRO-20' })], scope: [] });
check('PLAN 이 없는 평면: 열린 WO 의 부모가 범위가 된다', [orphan.scope, orphan.included.map(x => x.wo)], [['PRO-20'], ['WO-20a-1']]);
const noCtx = candidates({ index: [I('WF', '30', 'Active'), I('WO', '30a-1', 'Draft')], wos: [W('30a-1', 'Draft', { parent: 'WF-30' })], scope: ['WF-30'] });
check('제외: 계보 전거 0건(기획 없는 구현 진입)', noCtx.excluded.map(e => e.reason), ['prereq']);
check('범위 초과 · 색인에 없는 범위는 질문', candidates({ index, wos, scope: Array.from({ length: 11 }, (_, i) => `PLAN-9${i}`) }).questions.map(q => q.code).slice(0, 2), ['scope-too-large', 'unknown-scope']);

// --- 묶음 문서 ---
const WF = ['<!-- x -->', '---', 'id: WF-00a', 'title: 결제 묶음', 'status: Active', 'scope: [PLAN-01a, PLAN-02]', 'wos: [WO-01a-1, WO-02a1]',
  'direction: "PHASE-03 gate 2"', 'stop_when: "주차 3건"   # 정지 조건', 'approved_scope: "sprint/ 문서와 scripts/ 편집"', 'approved_by: "human (chat, 2026-12-15)"', '---', '# x'].join('\n');
const b = parseBundle('.union-stack/sprint/WF-00a_pay.md', WF);
check('묶음 파싱', [b.id, b.status, b.scope, b.wos, b.direction, b.stopWhen, !!b.approvedBy], ['WF-00a', 'Active', ['PLAN-01a', 'PLAN-02'], ['WO-01a-1', 'WO-02a1'], 'PHASE-03 gate 2', '주차 3건', true]);
check('WF 가 아닌 파일은 null · frontmatter 없으면 malformed', [parseBundle('sprint/WO-01_x.md', WF), parseBundle('sprint/WF-00b_x.md', '# x').malformed], [null, true]);
check('갖춘 묶음: 질문 0', checkBundle(b, index), []);
const bare = parseBundle('sprint/WF-00b_x.md', '---\nid: WF-00b\nstatus: Active\nscope: [PLAN-99]\n---\n');
check('빈 묶음: 질문 목록', checkBundle(bare, index).map(q => q.code), ['unknown-ref', 'no-wos', 'no-direction', 'no-stop-when', 'no-approved-scope', 'no-approval']);
check('Draft 는 승인 기록을 묻지 않는다', checkBundle({ ...b, status: 'Draft', approvedBy: null }, index).map(q => q.code), []);
check('예약 WO 가 든 묶음 · 증거 없는 Closed', [checkBundle({ ...b, wos: ['WO-01a-3'] }, index).map(q => q.code), checkBundle({ ...b, status: 'Closed', evidence: null }, index).map(q => q.code)], [['reserved-wo'], ['no-evidence']]);
check('범위 11개는 질문', checkBundle({ ...b, scope: Array.from({ length: 11 }, () => 'PLAN-01') }, index).map(q => q.code), ['scope-too-large']);
check('작업대 묶음 절: 종결되지 않은 묶음만 · 없으면 빈 문자열', [/\| \[WF-00a\] \| 결제 묶음 \| PLAN-01a PLAN-02 \| 2 \| Active \| PHASE-03 gate 2 \|/.test(bundleSection([b, { ...b, id: 'WF-00c', status: 'Closed' }])), bundleSection([{ ...b, status: 'Closed' }]), bundleSection([])], [true, '', '']);

// 뼈대: 후보에서 채운다 — 만든 뼈대는 다시 파싱되고 Draft 로서 질문이 승인 범위 하나뿐이다(사람이 채울 칸).
const cc = { ...c, eta: { ok: false, reason: '근거 부족 — 표본 0건' }, direction: { suggestion: 'direction: "unconfirmed — no-active-phase"' } };
const body = renderBundle({ id: 'WF-00a', title: 'Payments run', c: cc });
const sk = parseBundle('.union-stack/sprint/WF-00a_payments_run.md', body);
check('뼈대: Draft · 범위·WO·방향이 후보에서 채워진다', [sk.status, sk.scope.length, sk.wos, sk.direction], ['Draft', 5, c.included.map(x => x.wo), 'unconfirmed — no-active-phase']);
check('뼈대의 남은 질문 = 사람이 채울 승인 범위', checkBundle(sk, index).map(q => q.code), ['no-approved-scope']);
check('뼈대 본문: 예상 시간 · 제외 사유 · 착수 판단 후보 · 겹침', [/예상 완료 시간: 근거 부족/.test(body), /\| \[WO-01a-3\] \| reserved \|/.test(body), /착수 판단 후보.*\[WO-01a-3\]/.test(body), /분할 사이 겹침/.test(body)], [true, true, true, true]);
check('어답터 뼈대는 상류 ID 에 up: 접두', [/\[up:PRO-35\]/.test(renderBundle({ id: 'WF-00a', title: 't', c: cc, adopter: true })), /parent: up:PRO-35/.test(renderBundle({ id: 'WF-00a', title: 't', c: cc, adopter: true }))], [true, true]);

// --- 리뷰 표 · 회차 지표 ---
const J = (wo, result, extra = {}) => ({ ev: 'end', wo, result, wallMin: null, workMin: null, tokens: null, model: null, effort: null, note: null, ...extra });
const rb = { ...b, wos: ['WO-01a-1', 'WO-02a1', 'WO-02a-2', 'WO-90'] };
const rwos = [W('01a-1', 'Closed', { evidence: 'rcpt:unit@abc1234', closed_by: ['x'] }), W('02a1', 'Verifying', { evidence: 'none — 문서' }), W('02a-2', 'Active'), W('90', 'Draft')];
const jr = [J('WO-01a-1', 'Verifying', { workMin: 30, wallMin: 90, tokens: 10000, model: 'm1', effort: 'high' }), J('WO-02a1', 'Verifying', { workMin: 20, tokens: 6000, model: 'm1', effort: 'high' }),
  J('WO-02a-2', 'parked', { workMin: 10, tokens: 4000, model: 'm1', effort: 'high', note: '규범 충돌' }), { ev: 'start', wo: 'WO-90' }];
const rr = reviewRows(rb, rwos, jr);
check('리뷰 행: WO 별 상태·증거·일지 결과', rr.map(r => [r.wo, r.status, r.result]), [['WO-01a-1', 'Closed', 'Verifying'], ['WO-02a1', 'Verifying', 'Verifying'], ['WO-02a-2', 'Active', 'parked'], ['WO-90', 'Draft', null]]);
const mt = runMetrics(rr);
check('회차 지표: 건수', [mt.included, mt.closed, mt.verifying, mt.parked, mt.failed, mt.unrecorded], [4, 1, 1, 1, 0, 1]);
check('승인 WO 당 비용 = 주차까지 포함한 총량 ÷ Closed 건수', [mt.tokens, mt.tokensPerApproved, mt.workMin, mt.minPerApproved, mt.config], [20000, 20000, 60, 60, 'm1/high']);
check('판정 전(Closed 0)이면 비용은 없음(0 으로 나누지 않는다)', runMetrics(rr.map(r => ({ ...r, status: 'Verifying' }))).tokensPerApproved, null);
check('전사가 없으면 토큰·시간은 알 수 없음', (() => { const m = runMetrics(reviewRows(rb, rwos, [])); return [m.tokens, m.workMin, m.config]; })(), [null, null, null]);
const rv = renderReview(rb, rr);
check('리뷰 표: 권고·사람 판정 칸은 비어 있다(도구가 판정하지 않는다)', rv.split('\n').filter(l => /^\| R\d/.test(l)).every(l => /\| \| \|$/.test(l)), true);
check('리뷰 표: 리뷰어는 실행한 쪽이 아니다 · 주차 질문이 실린다', [/리뷰어는 실행한 에이전트가 아니다/.test(rv), /규범 충돌/.test(rv)], [true, true]);
const rec = renderRecord({ bundle: rb, rr, metrics: mt, eta: { ok: false, reason: '근거 부족' }, letter: 'c', date: '2026-12-15' });
check('회차 기록: ID · 스냅샷 · append-only 머리말', [/^id: ANL-00c$/m.test(rec), /^snap_tokensPerApproved: 20000$/m.test(rec), /^snap_failed: 0$/m.test(rec), /append-only/.test(rec.split('\n')[0]), /^bundle: WF-00a$/m.test(rec)], [true, true, true, true, true]);
check('회차 기록: 예상과 실제를 나란히 · 확인하지 못한 것 · 판정 시간 자리', [/예상\(묶음 제안 때\)/.test(rec), /확인하지 못한 것/.test(rec), /사람의 판정 시간/.test(rec)], [true, true, true]);
const ps = parseSnapshot(rec);
check('스냅샷 왕복 · 설정', [ps.snap.closed, ps.snap.minPerApproved, ps.config, ps.bundle], [1, 60, 'm1/high', 'WF-00a']);
check('값 없음(-1)은 스냅샷에 싣지 않는다', 'tokens' in parseSnapshot(renderRecord({ bundle: rb, rr: reviewRows(rb, rwos, []), metrics: runMetrics(reviewRows(rb, rwos, [])), eta: null, letter: 'd', date: '2026-12-16' })).snap, false);
check('회차 글자는 회고와 같은 열에서 다음 글자(l·o 건너뜀)', [nextLetter([]), nextLetter(['a', 'b']), nextLetter(['k']), nextLetter(['n'])], ['a', 'c', 'm', 'p']);

// --- 직전 회차 Δ: 같은 모델·강도끼리만 ---
const R = (file, config, snap) => ({ file, config, snap });
check('회차 없음', roundDelta([]), null);
check('첫 회차', roundDelta([R('a', 'm1/high', { closed: 1 })]).note, '첫 회차');
const dl = roundDelta([R('a', 'm1/high', { closed: 3, minPerApproved: 40 }), R('b', 'm2/low', { closed: 9 }), R('c', 'm1/high', { closed: 5, minPerApproved: 30 })]);
check('같은 설정의 직전 회차와만 비교', [dl.comparable, dl.prev.file, dl.delta], [true, 'a', [{ key: 'closed', prev: 3, now: 5 }, { key: 'minPerApproved', prev: 40, now: 30 }]]);
check('설정이 다르면 비교하지 않는다', roundDelta([R('a', 'm1/high', {}), R('b', 'm2/low', {})]).comparable, false);
check('설정을 모르면 비교하지 않는다', roundDelta([R('a', 'unknown', {}), R('b', 'unknown', {})]).note, '모델·강도를 알 수 없어 비교하지 않는다');
check('health 한 줄: 묶음도 회차도 없으면 null', [summary([], []), /열린 묶음 1\(WF-00a:Active\)/.test(summary([b], []).value)], [null, true]);

// --- 임시 루트: 후보 계산은 읽기 전용 · 검사 · 리뷰 · 회차 기록 ---
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-'));
try {
  const w = (rel, txt) => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.writeFileSync(path.join(tmp, rel), txt); };
  const silent = fn => { const co = console.log, e = console.error, so = process.stdout.write; console.log = () => {}; console.error = () => {}; process.stdout.write = () => true; try { return fn(); } finally { console.log = co; console.error = e; process.stdout.write = so; } };
  const wo = (id, status, parent) => `---\nid: WO-${id}\ntitle: t\nstatus: ${status}\nparent: ${parent}\nevidence: "none — 착수 전"\nclosed_by: []\n---\n## 목표\nx\n## 수용 기준\n- y\n## 증거\n- z\n`;
  w('.union-stack/plan/PLAN-01a_pay.md', '---\nstatus: Active\n---\n# p\n');
  w('.union-stack/plan/PLAN-02_ship.md', '---\nstatus: Active\n---\n# p\n');
  w('.union-stack/sprint/WO-01a-1_a.md', wo('01a-1', 'Draft', 'PLAN-01a'));
  w('.union-stack/sprint/WO-02a1_b.md', wo('02a1', 'Active', 'PLAN-02'));
  w('.union-stack/sprint/WO-02a-2_c.md', wo('02a-2', 'Verifying', 'PLAN-02'));
  const snapshot = () => JSON.stringify(fs.readdirSync(tmp, { recursive: true }).sort());
  const before = snapshot();
  const g = gather(tmp, ['PLAN-01a', 'PLAN-02']);
  check('임시 루트: 포함·제외·예상·방향', [g.included.map(x => x.wo), g.excluded.map(e => e.reason), g.eta.ok, g.direction.confirmable], [['WO-01a-1', 'WO-02a1'], ['awaiting-judgment'], false, false]);
  check('CLI 후보 → PASS(0)', silent(() => run(['--scope', 'PLAN-01a,PLAN-02'], tmp)), OUTCOME.PASS);
  check('후보 계산은 읽기 전용(파일 변화 없음)', snapshot(), before);
  check('묶음 없음: --check 는 PASS', silent(() => run(['--check'], tmp)), OUTCOME.PASS);
  w('.union-stack/sprint/WF-00a_pilot.md', renderBundle({ id: 'WF-00a', title: 'Pilot', c: g }));
  check('뼈대 묶음: --check 는 CLARIFY(승인 범위가 비었다)', silent(() => run(['--check', 'WF-00a'], tmp)), OUTCOME.CLARIFY);
  check('없는 묶음: CLARIFY', silent(() => run(['--review', 'WF-00z'], tmp)), OUTCOME.CLARIFY);
  check('--review → PASS', silent(() => run(['--review', 'WF-00a'], tmp)), OUTCOME.PASS);
  w('.union-stack/plan/analytics/ANL-00a_retro_20261201.md', '---\nid: ANL-00a\n---\n');
  check('--record(dry-run) 은 쓰지 않는다', [silent(() => run(['--record', 'WF-00a'], tmp)), fs.readdirSync(path.join(tmp, '.union-stack/plan/analytics')).length], [OUTCOME.PASS, 1]);
  check('--record --write → 회고 기록 다음 글자(b)로 새 파일', [silent(() => run(['--record', 'WF-00a', '--write'], tmp)), fs.readdirSync(path.join(tmp, '.union-stack/plan/analytics')).filter(f => /^ANL-00b_run_\d{8}\.md$/.test(f)).length], [OUTCOME.PASS, 1]);
  check('회차 기록 읽기', require('./run-bundle').runRecords(tmp).map(r => [r.letter, r.bundle]), [['b', 'WF-00a']]);
  check('WO 레코드는 work-close 파서 그대로', parseWo('.union-stack/sprint/WO-01a-1_a.md', wo('01a-1', 'Draft', 'PLAN-01a')).status, 'Draft');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
