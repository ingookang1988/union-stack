// scripts/query.test.js
// 순수 조회 로직 단위 테스트(합성 색인 — 레포 비의존). 실행: node scripts/query.test.js
const { upwardFetch, blastRadius, contractEdges, normEnforcement, concernUsage, roadmapWiring, whereToRecord } = require('./query');

let pass = 0, fail = 0;
function check(label, got, exp) {
  const ok = JSON.stringify(got) === JSON.stringify(exp);
  if (ok) pass++; else { fail++; console.error(`FAIL ${label}: got ${JSON.stringify(got)}, exp ${JSON.stringify(exp)}`); }
}

const index = [
  { domain: 'PLAN', id: '01', file: 'plan/PLAN-01_x.md' },
  { domain: 'CON', id: '01', file: 'reference/contracts/CON-01_x.md' },
  { domain: 'FLOW', id: '01a', file: 'feature/flow/FLOW-01a_x.md' },
  { domain: 'MTG', id: '01a', file: 'plan/meetings/MTG-01a_x.md' },
  { domain: 'LSN', id: '01a', file: 'reference/lessons/LSN-01a_x.md' },
  { domain: 'WO', id: '01a1', status: 'Active', file: 'sprint/WO-01a1_x.md' },
  { domain: 'FLOW', id: '01b', status: 'Verifying', file: 'feature/flow/FLOW-01b_x.md' },
];

// --- upwardFetch ---
// [PRO-38] ① 같은 계보의 완료 기록(EVD)이 함께 실린다 — PLAN 이 색인에서 사라진 뒤에도.
{
  const ix = [{ domain: 'PLAN', id: '01a', file: 'p' }, { domain: 'EVD', id: '01a', file: 'verification/derived/EVD-01a_x.md', status: 'Closed' }, { domain: 'EVD', id: '02', file: 'e2' }, { domain: 'WO', id: '01a-3', file: 'w' }];
  check('upwardFetch: 같은 계보 EVD 를 records 로', upwardFetch('01a-3', ix, 'WO').records.map(d => `${d.domain}-${d.id}:${d.status}`).join(), 'EVD-01a:Closed');
  check('upwardFetch: PLAN 이 지워져도 EVD 는 실린다', upwardFetch('01a-3', ix.filter(d => d.domain !== 'PLAN'), 'WO').records.length, 1);
  check('upwardFetch: 다른 계보의 EVD 는 안 실린다', upwardFetch('01a-3', ix, 'WO').records.some(d => d.id === '02'), false);
}
const uf = upwardFetch('01a1', index);
check('uf chain', uf.chain, ['01a1', '01a', '01']);
check('uf context domains', uf.context.map(c => c.domain), ['CON', 'FLOW', 'MTG', 'PLAN']);
check('uf lessons', uf.lessons.map(l => l.id), ['01a']);
// PHASE 도 계보 맥락에 실린다([PRO-19] ② — roadmap 은 plan·sprint 의 macro-direction parent)
const ufPhase = upwardFetch('01a1', [...index, { domain: 'PHASE', id: '01', file: 'project/roadmap/PHASE-01_x.md' }]);
check('uf PHASE 편입', ufPhase.context.some(c => c.domain === 'PHASE' && c.id === '01'), true);

// --- roadmapWiring: 로드맵 배선 관측([PRO-19] ② — 판정 없는 표면화) ---
const rwIndex = [
  { domain: 'PHASE', id: '01', file: 'PHASE-01.md' },              // 활성 계보 01 이 내려온다
  { domain: 'PHASE', id: '02', file: 'PHASE-02.md' },              // 아무도 안 내려온다 → 정체
  { domain: 'PLAN', id: '01a', status: 'Active', file: 'PLAN-01a.md' },
  { domain: 'WO', id: '01a-1', status: 'Draft', file: 'WO-01a-1.md' },
  { domain: 'WO', id: '10a-1', status: 'Draft', file: 'WO-10a-1.md' }, // 뿌리에 PHASE 없음 → 무연결
  { domain: 'WO', id: '02a-1', status: 'Closed', file: 'WO-02a-1.md' }, // 종결 — 활성 아님(PHASE-02 를 못 살린다)
  { domain: 'FLOW', id: '01a', status: 'Active', file: 'FLOW-01a.md' }, // 작업 도메인 아님 — 계수 제외
];
const rw = roadmapWiring(rwIndex);
check('rw 계수', [rw.phases, rw.active], [2, 3]);
check('rw 무연결 작업', rw.unanchored, ['WO-10a-1']);
check('rw 정체 PHASE(종결 자손은 못 살린다)', rw.stale, ['PHASE-02']);
check('rw 빈 평면', roadmapWiring([]), { phases: 0, active: 0, waiting: 0, unanchored: [], stale: [], waitingOnly: [] });
// [PRO-32] ② 대기(Reserved)는 활성이 아니다 — 무연결로 잡지 않고, 예약만 내려오는 PHASE 는 정체가 아니라 "대기만"으로 따로 낸다.
const rwRes = roadmapWiring([
  { domain: 'PHASE', id: '05', file: 'PHASE-05.md' },                       // 예약 계보만 내려온다 → 대기만
  { domain: 'PHASE', id: '06', file: 'PHASE-06.md' },                       // 활성 + 예약이 함께 → 정상
  { domain: 'PHASE', id: '07', file: 'PHASE-07.md' },                       // 아무도 없다 → 정체
  { domain: 'PLAN', id: '05a', status: 'Reserved', file: 'PLAN-05a.md' },
  { domain: 'PLAN', id: '06a', status: 'Active', file: 'PLAN-06a.md' },
  { domain: 'PLAN', id: '06b', status: 'Reserved', file: 'PLAN-06b.md' },
  { domain: 'PLAN', id: '30', status: 'Reserved', file: 'PLAN-30.md' },     // 뿌리에 PHASE 없음 — 예약이라 무연결로 세지 않는다
]);
check('rw 대기: 활성 수에서 빠지고 대기 수로', [rwRes.active, rwRes.waiting], [1, 3]);
check('rw 대기: 예약 문서는 무연결이 아니다', rwRes.unanchored, []);
check('rw 대기: 예약만 내려오는 PHASE 는 정체가 아니다', [rwRes.stale, rwRes.waitingOnly], [['PHASE-07'], ['PHASE-05']]);
// [PRO-31] ③ 종결 집합 1벌 — 무력화(Superseded)·기각·보관 문서는 활성이 아니다(종전엔 Closed·Crystallized 만 걸러 활성으로 셌다).
const rwSup = roadmapWiring([
  { domain: 'PHASE', id: '03', file: 'PHASE-03.md' },
  { domain: 'PLAN', id: '03a', status: 'Superseded', file: 'PLAN-03a.md' },
  { domain: 'WO', id: '03a-1', status: 'Superseded', file: 'WO-03a-1.md' },
  { domain: 'WO', id: '11a-1', status: 'Archived', file: 'WO-11a-1.md' },
  { domain: 'PLAN', id: '12a', status: 'Rejected', file: 'PLAN-12a.md' },
]);
check('rw 무력화·보관·기각은 활성 아님', [rwSup.active, rwSup.unanchored, rwSup.stale], [0, [], ['PHASE-03']]);

// --- blastRadius ---
const br = blastRadius('01a', index);
check('br affected ids', br.affected.map(a => a.id).sort(), ['01a', '01a', '01a', '01a1']);
check('br not blocked', br.blocked, false);
const brLocked = blastRadius('01b', index);
check('br blocked(Live)', brLocked.blocked, true);
check('br 계약 간선 없으면 viaContract 빈 배열', br.viaContract, []);

// --- blastRadius: 계약의 계보 밖 소비자 간선([PRO-16]) ---
// 계약은 포함관계 아닌 당사자끼리 공유되므로 소비자는 늘 다른 계보에 있다 — 트리 산술로는 안 보인다.
const cIndex = [
  { domain: 'CON', id: '05', status: 'Active', file: 'contracts/CON-05_api.md',
    consumers: ['FLOW-01a', 'FLOW-07b', 'FLOW-99z'] },        // FE · BE · 오타(미해소)
  { domain: 'FLOW', id: '01a', status: 'Active', file: 'flow/FLOW-01a_fe.md' },
  { domain: 'FLOW', id: '07b', status: 'Verifying', file: 'flow/FLOW-07b_be.md' },
  { domain: 'WO', id: '07b-1', status: 'Draft', file: 'sprint/WO-07b-1_task.md' },
  { domain: 'PLAN', id: '42', status: 'Active', file: 'plan/PLAN-42_unrelated.md' },
];
const con = blastRadius('05', cIndex);
check('계약: 소비자가 영향권에 합집합', con.affected.map(a => `${a.domain}-${a.id}`).sort(),
  ['CON-05', 'FLOW-01a', 'FLOW-07b', 'WO-07b-1']);
check('계약: 무관 계보는 안 딸려온다', con.affected.some(a => a.id === '42'), false);
check('계약: 소비자 자손까지 보수적 포함', con.viaContract.some(a => a.id === '07b-1'), true);
check('계약: 간선 출처 표기', con.viaContract.every(a => a.via === 'CON-05'), true);
check('계약: Verifying 소비자가 Fail-close 발동', con.blocked, true);
check('계약: 잠금은 소비자 쪽', con.locked.map(l => l.id), ['07b']);
check('계약: 미해소 소비자 표면화', con.unresolvedConsumers.map(u => u.ref), ['FLOW-99z']);
// 방향은 한쪽만 — 소비자에서 계약을 역으로 끌어오지 않는다(정본이 둘이면 드리프트).
check('계약: 역방향 아님', blastRadius('01a', cIndex).affected.map(a => a.domain), ['FLOW']);

// --- contractEdges: 채택·무결성 전수 조사([PRO-16] §5 반증 계기) ---
const ce = contractEdges(cIndex);
check('ce 계약 수', ce.contracts, 1);
check('ce 선언 문서·간선 수', [ce.declaring, ce.edges], [1, 3]);
check('ce 해소/미해소 분리', [ce.resolved, ce.unresolved.length], [2, 1]);
check('ce 미해소 출처 표기', ce.unresolved[0], { ref: 'FLOW-99z', from: 'CON-05', file: 'contracts/CON-05_api.md' });
// 같은 계보 소비자는 계보 산술이 이미 덮으므로 간선이 무의미하다 — 오해 방지로 표면화.
const ceDup = contractEdges([
  { domain: 'CON', id: '01', file: 'c.md', consumers: ['FLOW-01a'] },
  { domain: 'FLOW', id: '01a', file: 'f.md' },
]);
check('ce 동일계보 간선을 무의미로 표기', [ceDup.redundant, ceDup.byContract[0].redundant], [1, ['FLOW-01a']]);
check('ce 선언 없으면 0', contractEdges([{ domain: 'CON', id: '9', file: 'x.md' }]).edges, 0);
check('ce 빈 평면', contractEdges([]).contracts, 0);

// --- normEnforcement: 당위 축 집행 등급(인용 != 집행 — 관측) ---
const nIndex = [
  { domain: 'ARCH', id: '00', status: 'Active', file: 'architecture/ARCH-00_x.md' },
  { domain: 'ARCH', id: '01', status: 'Active', file: 'architecture/ARCH-01_y.md' },
  { domain: 'INF', id: '01', status: 'Active', file: 'architecture/infra/INF-01_z.md' },
  { domain: 'PLAN', id: '01', file: 'plan/PLAN-01.md' },   // 규범 아님 — 안 들어와야 한다
];
const ne = normEnforcement(nIndex,
  [{ file: 'scripts/g.js', isGate: true, mentions: ['ARCH-00'] },
   { file: 'scripts/x.js', isGate: false, mentions: ['ARCH-01'] }],
  { 'INF-01': 2 });
check('ne 규범 도메인만(ARCH·INF)', ne.total, 3);
check('ne 등급 3분', [ne.gated, ne.cited, ne.isolated], [1, 2, 0]);
check('ne 게이트 출처', ne.norms.find(n => n.key === 'ARCH-00').gates, ['scripts/g.js']);
check('ne 게이트 아닌 인용은 cited', ne.norms.find(n => n.key === 'ARCH-01').grade, 'cited');
check('ne 평면 인용만 있어도 cited', ne.norms.find(n => n.key === 'INF-01').grade, 'cited');
check('ne 아무도 안 보면 isolated', normEnforcement(nIndex).isolated, 3);
check('ne 규범 없으면 0', normEnforcement([{ domain: 'PLAN', id: '01', file: 'p.md' }]).total, 0);

// --- concernUsage: [PRO-04] 오버레이 채택 ---
check('cu 미사용', concernUsage([{ domain: 'ARCH', id: '00' }]), { tagged: 0, total: 1, byTag: {} });
check('cu 태그 집계', concernUsage([
  { domain: 'ARCH', id: '00', concerns: ['security', 'observability'] },
  { domain: 'INF', id: '01', concerns: ['security'] },
]), { tagged: 2, total: 2, byTag: { security: 2, observability: 1 } });

// --- whereToRecord ---
check('route pivot→HISTORY', whereToRecord('pivot').match.destination, '.union-stack/project/HISTORY.md');
check('route lesson→lessons', whereToRecord('a repeated bug').match.destination, '.union-stack/reference/lessons/LSN-*');
check('route adr→ledger', whereToRecord('tactical decision').match.destination, '.union-stack/archive_ledger.md');
check('route unknown→null', whereToRecord('zzz').match, null);
check('route all has 7 (confirmed collaboration added)', whereToRecord('x').all.length, 7);
// 환경/크로스레포 사실은 사적 메모리로(lessons 아님) — 순서가 경계([ADR-11])
check('route env→private memory', /memory/i.test(whereToRecord('a machine-specific tooling-quirk').match.destination), true);
check('route env not lessons', /lessons/.test(whereToRecord('cross-repo environment quirk').match.destination), false);
// 레포/제품 특정 반복 실패는 여전히 lessons(환경 키워드 없으면)
check('route repo pitfall→lessons still', whereToRecord('a repeated pitfall in this feature').match.destination, '.union-stack/reference/lessons/LSN-*');

// --- [PRO-27] ① 계약 소비자의 up: 참조는 미해소가 아니라 외부(externalConsumers) ---
const brUp = blastRadius('01', [
  ...index.filter(d => d.domain !== 'CON'),
  { domain: 'CON', id: '01', file: 'reference/contracts/CON-01_x.md', consumers: ['up:FLOW-09', 'FLOW-99'] },
]);
check('외부 소비자 분류', brUp.externalConsumers.map(u => u.ref), ['up:FLOW-09']);
check('오타 소비자는 여전히 미해소', brUp.unresolvedConsumers.map(u => u.ref), ['FLOW-99']);

// --- [PRO-27] ③ 일부: 빈 upward-fetch 는 (없음)+PASS 가 아니라 CLARIFY ---
const { fetchOutcome } = require('./query');
check('맥락 있으면 PASS', fetchOutcome(upwardFetch('01a1', index)).outcome, 'PASS');
const empty = fetchOutcome(upwardFetch('345', index));
check('맥락 0건이면 CLARIFY', empty.outcome, 'CLARIFY');
check('CLARIFY 에 질문 한 줄', typeof empty.question === 'string' && empty.question.length > 0, true);

// CLI 표면 — 종료코드가 계약([PRO-11] CLARIFY=3)대로 나오는가. 상류 레포에서 실행(색인은 상류 자신).
const { spawnSync } = require('child_process');
const cliCwd = require('path').resolve(__dirname, '..');
const cli = (args) => spawnSync(process.execPath, ['scripts/upward-fetch.js', ...args], { cwd: cliCwd, encoding: 'utf8' });
const vac = cli(['WO-999']);
check('CLI: 계보 맥락 0 → exit 3(CLARIFY)', vac.status, 3);
check('CLI: CLARIFY 문구', /CLARIFY/.test(vac.stdout + vac.stderr), true);
const ext = cli(['up:PRO-27']);
check('CLI: up: 인자는 외부 참조 INFO · exit 0', ext.status, 0);
check('CLI: 외부 참조 문구', /상류 참조/.test(ext.stdout + ext.stderr), true);
const extBr = spawnSync(process.execPath, ['scripts/blast-radius.js', 'up:PRO-27'], { cwd: cliCwd, encoding: 'utf8' });
check('blast-radius CLI: up: 인자 exit 0', extBr.status, 0);

// --- [PRO-27] ③ 조상 = 산술 ∪ frontmatter 부모 ---
const linIndex = [
  { domain: 'PHASE', id: '01', file: 'PHASE-01.md' },
  { domain: 'PLAN', id: '07', file: 'PLAN-07.md', parents: ['PHASE-01'] },
  { domain: 'PLAN', id: '12', file: 'PLAN-12.md' },
  { domain: 'PRO', id: '36', file: 'PRO-36.md' },
  { domain: 'LSN', id: '07', file: 'LSN-07.md' },
  { domain: 'WO', id: '345', status: 'Active', file: 'WO-345.md', parents: ['PLAN-07'] },
  { domain: 'WO', id: '12a-1', status: 'Verifying', file: 'WO-12a-1.md', parents: ['PRO-36'], arithmetic: false },
  { domain: 'WO', id: '12b-1', status: 'Active', file: 'WO-12b-1.md' },
];
const ufS = upwardFetch('345', linIndex);
check('선언 부모(plan:)가 맥락에', ufS.context.map(c => `${c.domain}-${c.id}`), ['PHASE-01', 'PLAN-07']);
check('선언 부모는 via:frontmatter', ufS.context.find(c => c.id === '07').via, 'frontmatter');
check('선언 부모의 조상(PHASE)까지 폐포', ufS.context.some(c => c.domain === 'PHASE'), true);
check('선언 목록 노출(폐포 순)', ufS.declared, ['PLAN-07', 'PHASE-01']);
check('LSN 은 합산 조상 기준', ufS.lessons.map(l => l.id), ['07']);
check('맥락 있으니 PASS', fetchOutcome(ufS).outcome, 'PASS');
const ufL = upwardFetch('12a-1', linIndex);
check('산술 차단(arithmetic:false): 무관한 PLAN-12 상속 안 함', ufL.context.some(c => c.domain === 'PLAN' && c.id === '12'), false);
check('산술 차단이어도 선언 부모(PRO-36, 도메인 무관)는 싣는다', ufL.context.map(c => `${c.domain}-${c.id}`), ['PRO-36']);
check('산술 차단 시 chain 은 자기 자신뿐', ufL.chain, ['12a-1']);
check('산술 적용 WO 는 기존대로 PLAN-12 상속', upwardFetch('12b-1', linIndex).context.map(c => `${c.domain}-${c.id}`), ['PLAN-12']);
check('순환 가드', upwardFetch('a1', [{ domain: 'WO', id: 'a1', file: 'a', parents: ['WO-b2'] }, { domain: 'WO', id: 'b2', file: 'b', parents: ['WO-a1'] }]).context.map(c => c.id), ['b2']);
// blastRadius: 선언 부모로 이 계보를 가리키는 문서가 영향권(잠금 포함)
const brS = blastRadius('07', linIndex);
check('선언 자식이 영향권에(같은 ID 의 LSN 은 기존대로 산술 자손)', brS.affected.map(a => `${a.domain}-${a.id}`), ['PLAN-07', 'LSN-07', 'WO-345']);
check('선언 자식은 viaParent 표식', brS.affected.find(a => a.id === '345').viaParent, 'PLAN-07');
check('선언 자식의 잠금이 차단한다', blastRadius('36', linIndex).blocked, true);
check('산술 차단 문서는 산술 자손으로 안 잡힌다', blastRadius('12', linIndex).affected.map(a => a.id), ['12', '12b-1']);
// roadmapWiring: PHASE 도달에 선언 부모 사용
const rwS = roadmapWiring(linIndex);
check('plan: 으로 PHASE 에 닿은 WO 는 unanchored 아님', rwS.unanchored.includes('WO-345'), false);
check('PHASE-01 은 stale 아님(선언 경로로 활성 계보가 내려온다)', rwS.stale, []);
// CLI: 상류 PRO-부모 WO 가 더는 CLARIFY 가 아니다 — 상류 픽스처(PRO-27·WO-27a-2) 의존이라 템플릿 모드에서만([ADR-30]; 카나리아 어답터에서 거짓 실패 실측).
if (require('./adapter').isTemplateRepo()) {
  const realUf = cli(['WO-27a-2']);
  check('CLI: upward-fetch WO-27a-2 → exit 0', realUf.status, 0);
  check('CLI: PRO-27 이 frontmatter 부모로 실린다', /\[PRO-27\].*frontmatter/.test(realUf.stdout), true);
} else console.log('(어답터: 상류 픽스처 CLI 검사 건너뜀)');

// --- [PRO-32] ③⑤ 예약 검사 — 질문만 낸다(차단 없음). 착수는 사람이 정한다: 조건의 선행 문서가 다 끝나면 "후보"로만 알린다 ---
{
  const { reservations, reservationQuestions } = require('./query');
  const R = (domain, id, status, extra = {}) => ({ domain, id, status, file: `${domain}-${id}.md`, tier: null, parents: [], startWhen: null, reviewBy: null, ...extra });
  const resIdx = [
    R('PLAN', '40', 'Reserved', { startWhen: '계약 체결 · [PLAN-41] 종결', reviewBy: '2026-01-01' }),   // 재검토일 지남 + 선행 문서 전부 종결 → 후보
    R('PLAN', '41', 'Closed'),
    R('PLAN', '42', 'Reserved', { reviewBy: '다음 분기' }),                                            // 조건 없음 + 날짜 꼴 아님
    R('PLAN', '43', 'Reserved', { startWhen: '디자인 확정', reviewBy: '2027-05-01', tier: 'draft' }),   // 초안 tier 의 예약
    R('PLAN', '44', 'Reserved', { startWhen: '인력 확보' }),                                           // 아래에 착수한 WO 가 있다
    R('WO', '44a-1', 'Active'), R('WO', '44a-2', 'Draft'), R('WO', '90', 'Verifying', { parents: ['PLAN-44'] }),
    R('PLAN', '45', 'Reserved', { startWhen: '[PLAN-46] 종결 · [PLAN-99] 종결' }),                      // 선행 하나는 활성, 하나는 색인에 없음 → 후보 아님
    R('PLAN', '46', 'Active'),
    R('PLAN', '47', 'Draft', { startWhen: '무시' }),                                                   // 예약이 아니면 대상이 아니다
    R('MTG', '50', 'Reserved', { startWhen: 'x' }),                                                    // 예약 어휘가 없는 도메인 — 범위 밖
  ];
  const rs = reservations(resIdx, '2026-11-29');
  const by = k => rs.reserved.find(x => x.key === k);
  check('예약 = Reserved 인 PLAN(이 픽스처엔 WO·WF 예약 없음)', rs.reserved.map(x => x.key), ['PLAN-40', 'PLAN-42', 'PLAN-43', 'PLAN-44', 'PLAN-45']);
  check('재검토일 지남', rs.overdue, ['PLAN-40']);
  check('재검토일이 미래·형식 오류·없음이면 지난 것이 아니다', [by('PLAN-43').overdue, by('PLAN-42').overdue, by('PLAN-44').overdue], [false, false, false]);
  check('착수 판단 후보 = 조건의 대괄호 ID 가 전부 종결', rs.ready, ['PLAN-40']);
  check('ID 가 없는 산문 조건 · 활성/미해소 선행은 후보가 아니다', [by('PLAN-43').ready, by('PLAN-45').ready], [false, false]);
  check('질문: 조건 없음 + 날짜 꼴 아님', by('PLAN-42').issues.map(i => i.code), ['no-start-when', 'bad-review-by']);
  check('질문: 초안 tier 의 예약', by('PLAN-43').issues.map(i => i.code), ['draft-tier']);
  check('질문: 예약 PLAN 아래 착수한 WO(Draft 는 준비라 제외 · 선언 부모 포함)', [by('PLAN-44').issues.map(i => i.code), /WO-44a-1/.test(by('PLAN-44').issues[0].msg) && /WO-90/.test(by('PLAN-44').issues[0].msg) && !/WO-44a-2/.test(by('PLAN-44').issues[0].msg)], [['active-child'], true]);
  check('문제 없는 예약은 질문 0', by('PLAN-40').issues, []);
  check('예약 어휘가 없는 도메인의 Reserved 는 범위 밖으로 따로 낸다', rs.unsupported, ['MTG-50']);
  const qs = reservationQuestions(rs);
  check('질문 목록: 문서별로 펼치고 범위 밖 문서도 한 줄', qs.map(q => `${q.key}:${q.code}`), ['PLAN-42:no-start-when', 'PLAN-42:bad-review-by', 'PLAN-43:draft-tier', 'PLAN-44:active-child', 'MTG-50:unsupported-domain']);
  check('질문에는 다음 행동이 적힌다', qs.every(q => !!q.msg && q.msg.length > 10), true);
  check('예약 없는 평면', [reservations([], '2026-11-29').reserved, reservationQuestions(reservations([], '2026-11-29'))], [[], []]);

  // [PRO-37] ①③④ WO·WF 예약 — PLAN 과 같은 판정. 범위 밖 질문은 사라지고, 본문이 필요한 두 질문은 docs 를 넘긴 호출부에서만 난다.
  const woIdx = [
    R('WO', '70a-1', 'Reserved', { startWhen: '[WO-70a-2] 종결', reviewBy: '2026-01-01' }),   // 선행 종결 → 후보 · 재검토일 지남
    R('WO', '70a-2', 'Closed'),
    R('WO', '70a-3', 'Reserved'),                                                             // 조건 없음
    R('WO', '70a-4', 'Reserved', { startWhen: '디자인 판정' }),                                // 필수 절이 비었다
    R('WO', '70a-5', 'Reserved', { startWhen: '인력 확보' }),                                  // 증거가 이미 있다
    R('WO', '70a-6', 'Reserved', { startWhen: '계약' }),                                       // 흔적이 이미 있다
    R('WF', '00a', 'Reserved', { startWhen: '[PLAN-70] 종결' }),                               // 묶음 문서도 예약할 수 있다 · 선행 활성 → 후보 아님
    R('PLAN', '70', 'Active'),
    R('WO', '70a-7', 'Draft', { startWhen: '무시' }),
  ];
  const docs = new Map([
    ['WO-70a-1', { emptySections: [], evidence: 'none — 예약(착수 전)', closedBy: [] }],
    ['WO-70a-4', { emptySections: ['목표', '수용 기준'], evidence: null, closedBy: [] }],
    ['WO-70a-5', { emptySections: [], evidence: 'rcpt:test@abc1234', closedBy: [] }],
    ['WO-70a-6', { emptySections: [], evidence: 'none — 예약', closedBy: ['.union-stack/feature/live.md'] }],
  ]);
  const ws = reservations(woIdx, '2026-11-29', docs);
  const wb = k => ws.reserved.find(x => x.key === k);
  check('WO·WF 의 Reserved 도 예약이다', ws.reserved.map(x => x.key), ['WF-00a', 'WO-70a-1', 'WO-70a-3', 'WO-70a-4', 'WO-70a-5', 'WO-70a-6']);
  check('WO·WF 는 범위 밖이 아니다', [ws.unsupported, reservationQuestions(ws).some(q => q.code === 'unsupported-domain')], [[], false]);
  check('도메인별 수', ws.byDomain, { WF: 1, WO: 5 });
  check('WO: 착수 판단 후보 · 재검토일 지남', [ws.ready, ws.overdue], [['WO-70a-1'], ['WO-70a-1']]);
  check('WO 질문: 조건 없음', wb('WO-70a-3').issues.map(i => i.code), ['no-start-when']);
  check('WO 질문: 필수 절이 빈 예약', [wb('WO-70a-4').issues.map(i => i.code), /## 목표/.test(wb('WO-70a-4').issues[0].msg)], [['empty-sections'], true]);
  check('WO 질문: 증거·흔적이 이미 있는 예약', [wb('WO-70a-5').issues.map(i => i.code), wb('WO-70a-6').issues.map(i => i.code)], [['started-trace'], ['started-trace']]);
  check('WO: "none — …" 증거는 착수 흔적이 아니다 · 문제 없는 예약은 질문 0', wb('WO-70a-1').issues, []);
  check('본문 정보(docs)가 없으면 본문 질문은 내지 않는다(색인만 보는 호출부)', reservations(woIdx, '2026-11-29').reserved.flatMap(r => r.issues.map(i => i.code)), ['no-start-when']);
  check('예약 레코드에 도메인이 실린다', [wb('WF-00a').domain, wb('WO-70a-1').domain], ['WF', 'WO']);
}

// --- [PRO-32] ④ 진입 맥락의 예약 표시 — 예약된 조상 PLAN 은 빼지 않고 "아직 시작 조건이 안 됐다"를 붙인다 ---
{
  const { reservedNote } = require('./query');
  const rvIdx = [
    { domain: 'PLAN', id: '60', status: 'Reserved', startWhen: '결제사 계약 체결 · [PLAN-61] 종결', reviewBy: '2027-02-01', file: 'PLAN-60.md' },
    { domain: 'PLAN', id: '60a', status: 'Reserved', file: 'PLAN-60a.md' },                       // 조건 미기입
    { domain: 'ARCH', id: '60', status: 'Active', file: 'ARCH-60.md' },
    { domain: 'MTG', id: '60a', status: 'Reserved', startWhen: 'x', file: 'MTG-60a.md' },          // 예약은 PLAN 의 어휘다 — 다른 도메인엔 표시하지 않는다
    { domain: 'WO', id: '60a-1', status: 'Draft', file: 'WO-60a-1.md' },
  ];
  const ur = upwardFetch('60a-1', rvIdx);
  check('예약된 조상도 맥락에 남는다', ur.context.map(d => `${d.domain}-${d.id}`), ['ARCH-60', 'MTG-60a', 'PLAN-60', 'PLAN-60a']);
  check('맥락 행에 예약 필드', ur.context.map(d => [d.reserved, d.startWhen, d.reviewBy]),
    [[false, null, null], [false, null, null], [true, '결제사 계약 체결 · [PLAN-61] 종결', '2027-02-01'], [true, null, null]]);
  check('안내 문구: 조건과 재검토일', reservedNote(ur.context[2]), '  ⏸ reserved — start_when: 결제사 계약 체결 · [PLAN-61] 종결 · review_by: 2027-02-01');
  check('안내 문구: 조건 미기입도 드러낸다', /reserved/.test(reservedNote(ur.context[3])) && /미기입/.test(reservedNote(ur.context[3])), true);
  check('안내 문구: 예약이 아니면 빈 문자열', [reservedNote(ur.context[0]), reservedNote(ur.context[1]), reservedNote(null)], ['', '', '']);
}

// --- [PRO-31] ④ 진입 맥락 경고 — 무력화 문서는 빼지 않고 표시만 붙인다(경고이지 금지가 아니다) ---
{
  const { supersededNote } = require('./query');
  const supIdx = [
    { domain: 'PLAN', id: '40', status: 'Superseded', supersededBy: 'ADR-70', file: 'PLAN-40.md' },
    { domain: 'MTG', id: '40a', status: 'Superseded', supersededBy: 'ADR-70', supersededDerived: true, file: 'MTG-40a.md' },
    { domain: 'PLAN', id: '40a', status: 'Active', file: 'PLAN-40a.md' },
    { domain: 'ARCH', id: '40', status: 'Superseded', file: 'ARCH-40.md' },
    { domain: 'LSN', id: '40a', status: 'Superseded', supersededBy: 'PRO-41', file: 'LSN-40a.md' },
    { domain: 'WO', id: '40a-1', status: 'Draft', file: 'WO-40a-1.md' },
  ];
  const uf = upwardFetch('40a-1', supIdx);
  check('무력화 문서도 맥락에 남는다', uf.context.map(d => `${d.domain}-${d.id}`), ['ARCH-40', 'MTG-40a', 'PLAN-40', 'PLAN-40a']);
  check('맥락 행에 무력화 표시', uf.context.map(d => [d.superseded, d.supersededBy]), [[true, null], [true, 'ADR-70'], [true, 'ADR-70'], [false, null]]);
  check('LSN 행에도 표시', uf.lessons.map(d => [d.superseded, d.supersededBy]), [[true, 'PRO-41']]);
  check('안내 문구: 근거 결정', supersededNote(uf.context[2]).includes('superseded by [ADR-70]'), true);
  check('안내 문구: 근거 미기입도 드러낸다', /superseded/.test(supersededNote(uf.context[0])) && /미기입/.test(supersededNote(uf.context[0])), true);
  check('안내 문구: 유효 문서는 빈 문자열', supersededNote(uf.context[3]), '');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
