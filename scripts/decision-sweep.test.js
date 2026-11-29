// scripts/decision-sweep.test.js
// [PRO-31] ①② — 영향 선언 파싱 + 소급 검토 표. 실행: node scripts/decision-sweep.test.js
const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseAffectsValue, extractAffects, proposalAffects, sweep, render, outcomeOf, gather, CONTRACT, DISPOSITIONS } = require('./decision-sweep');
const { validateContract, OUTCOME } = require('./gate-contract');

let pass = 0, fail = 0;
function check(label, got, exp) {
  const ok = exp === undefined ? !!got : JSON.stringify(got) === JSON.stringify(exp);
  if (ok) pass++; else { fail++; console.error(`FAIL ${label}: got ${JSON.stringify(got)}${exp === undefined ? '' : `, exp ${JSON.stringify(exp)}`}`); }
}

check('계약 선언 완전', validateContract(CONTRACT), []);
check('처분 4종', DISPOSITIONS, ['유지', '수정', '무력화', '보관']);

// --- ① 영향 선언 파싱 ---
check('값: 쉼표·공백·브래킷', parseAffectsValue('PLAN-01a, [ARCH-02]  CON-03a'), ['PLAN-01a', 'ARCH-02', 'CON-03a']);
check('값: ID 꼴이 아닌 토큰은 버린다 · 중복 제거', parseAffectsValue('PLAN-01a, 전부, PLAN-01a, up:CON-01'), ['PLAN-01a']);

const LEDGER = [
  '- [2026-01-01][ADR-70]: 피봇 — 결제 축을 버린다. 근거는 [ANL-01a].',
  '  - [ADR-70] affects: "PLAN-01a, ARCH-02, CON-03a"',
  '- [2026-01-02][ADR-71]: 전술 결정(선언 없음).',
  '```',
  '  - [ADR-99] affects: "PLAN-99"',
  '```',
  '  - 인용: `[ADR-98] affects: "PLAN-98"` 은 표식이 아니다',
  '  - affects: "PLAN-55"',
].join('\n');
check('원장 메타 행 → 결정별 선언(펜스·인라인 코드·귀속 불가 제외)', extractAffects(LEDGER), [{ id: 'ADR-70', affects: ['PLAN-01a', 'ARCH-02', 'CON-03a'] }]);
check('제안 frontmatter 목록', proposalAffects('---\nid: PRO-40\naffects: [PLAN-01a, ARCH-02]\n---\n본문 affects: [PLAN-77]\n'), { id: 'PRO-40', affects: ['PLAN-01a', 'ARCH-02'] });
check('제안 frontmatter 문자열', proposalAffects('---\nid: PRO-41\naffects: "PLAN-01a, CON-03a"\n---\n'), { id: 'PRO-41', affects: ['PLAN-01a', 'CON-03a'] });
check('제안에 선언 없음', proposalAffects('---\nid: PRO-42\n---\n'), { id: 'PRO-42', affects: [] });

// --- ② 검토 표(순수) — 성공 바([PRO-31] §6): 피봇 1건 · 영향 8건(선언 3 · 계보 2 · 계약 1 · 인용만 2) ---
const P = '.union-stack/';
const doc = (file, domain, id, extra = {}) => ({ file: P + file, domain, id, slug: 'x', status: 'Active', tier: null, consumers: [], parents: [], arithmetic: true, ...extra });
const index = [
  doc('plan/PLAN-01a_x.md', 'PLAN', '01a'),
  doc('architecture/ARCH-02_x.md', 'ARCH', '02', { tier: 'draft' }),
  doc('reference/contracts/CON-03a_x.md', 'CON', '03a', { consumers: ['FLOW-05a'] }),
  doc('sprint/WO-01a-1_x.md', 'WO', '01a-1', { status: 'Closed' }),
  doc('feature/flow/FLOW-01a_x.md', 'FLOW', '01a'),
  doc('feature/flow/FLOW-05a_x.md', 'FLOW', '05a'),
  doc('reference/lessons/LSN-09_x.md', 'LSN', '09'),
  doc('plan/PLAN-07_x.md', 'PLAN', '07'),
  doc('sprint/WO-20a-1_x.md', 'WO', '20a-1'),            // Wiki 인용 — 기본 범위 밖
  doc('plan/meetings/MTG-04_x.md', 'MTG', '04'),          // append-only 인용 — 기본 범위 밖
  doc('plan/PLAN-08_x.md', 'PLAN', '08'),                 // 펜스 안 인용뿐 — 후보 아님
  doc('plan/PLAN-09_x.md', 'PLAN', '09'),                 // 무관
];
const bodies = new Map([
  [P + 'reference/lessons/LSN-09_x.md', '과거 실패: [ARCH-02] 의 계층 규칙을 어겼다.'],
  [P + 'plan/PLAN-07_x.md', '선행: [PLAN-01a] 의 결제 흐름을 전제한다.'],
  [P + 'sprint/WO-20a-1_x.md', '참고 [ARCH-02]'],
  [P + 'plan/meetings/MTG-04_x.md', '회의에서 [CON-03a] 를 논의'],
  [P + 'plan/PLAN-08_x.md', '```\n[PLAN-01a]\n```\n그리고 `[ARCH-02]` 는 인용 코드'],
  [P + 'plan/PLAN-09_x.md', '무관한 본문 [PLAN-77]'],
]);
const declared = ['PLAN-01a', 'ARCH-02', 'CON-03a'];
const r = sweep('ADR-70', declared, index, bodies);
const by = via => r.rows.filter(x => x.via === via).map(x => x.key).sort();
check('후보 8건', r.rows.length, 8);
check('경로: 선언 3', by('선언'), ['ARCH-02', 'CON-03a', 'PLAN-01a']);
check('경로: 계보 2', by('계보'), ['FLOW-01a', 'WO-01a-1']);
check('경로: 계약 1', by('계약'), ['FLOW-05a']);
check('경로: 인용 2(Schema · lessons 만)', by('인용'), ['LSN-09', 'PLAN-07']);
check('처분 칸은 비어 있다', r.rows.every(x => x.disposition === ''));
check('권한 성격', [r.rows.find(x => x.key === 'PLAN-01a').perm, r.rows.find(x => x.key === 'WO-01a-1').perm], ['Schema', 'Wiki']);
check('인용 근거(어느 선언 대상을 인용했나)', r.rows.find(x => x.key === 'LSN-09').cites, ['ARCH-02']);
check('미해소 선언 없음', r.unresolved, []);

const all = sweep('ADR-70', declared, index, bodies, { all: true });
check('--all: Wiki·append-only 인용까지 10건', all.rows.length, 10);
check('--all: append-only 는 권한 성격으로 구분된다', all.rows.find(x => x.key === 'MTG-04').perm, 'append-only');
check('펜스·인라인 코드 인용은 --all 이어도 후보 아님', all.rows.some(x => x.key === 'PLAN-08'), false);

// 한 문서가 여러 경로면 강한 경로 하나로(선언 > 계보 > 계약 > 인용) — 표에 같은 문서가 두 번 나오지 않는다.
const dup = sweep('ADR-70', ['PLAN-01a', 'FLOW-01a'], index, new Map([[P + 'feature/flow/FLOW-01a_x.md', '[PLAN-01a]']]), { all: true });
check('중복 경로 → 한 행 · 강한 경로', dup.rows.filter(x => x.key === 'FLOW-01a').map(x => x.via), ['선언']);
// 결정 문서 자신은 후보가 아니다(자기 선언을 인용하는 건 당연하다).
const self = sweep('PRO-40', ['PLAN-01a'], [...index, doc('proposals/PRO-40_x.md', 'PRO', '40')], new Map([[P + 'proposals/PRO-40_x.md', '[PLAN-01a]']]), { all: true });
check('결정 문서 자신 제외', self.rows.some(x => x.key === 'PRO-40'), false);
// 색인에 없는 선언 대상은 조용히 버리지 않는다.
const un = sweep('ADR-70', ['PLAN-01a', 'PLAN-66'], index, bodies);
check('미해소 선언 표면화', un.unresolved, ['PLAN-66']);

// --- 판정: 차단 없음 ---
check('선언 있고 전부 해소 → PASS', outcomeOf(r), OUTCOME.PASS);
check('미해소 → CLARIFY', outcomeOf(un), OUTCOME.CLARIFY);
check('선언 0 → CLARIFY', outcomeOf(sweep('ADR-71', [], index, bodies)), OUTCOME.CLARIFY);

// --- 표 ---
const md = render(r);
check('표 머리', md.includes('| 문서 | 상태 | tier | 권한 | 경로 | 처분 |'));
check('행 수 = 후보 수', md.split('\n').filter(l => /^\| \[/.test(l)).length, 8);
check('append-only 행은 처분 제한을 적는다', render(all).includes('유지 / 무력화만'));
check('미판정은 미결이라고 적는다', md.includes('미결'));

// --- gather(얇은 FS 층): 원장 메타 행에서 선언을 읽고, 쓰기는 하지 않는다 ---
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsweep-'));
try {
  const w = (rel, s) => { const p = path.join(tmp, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
  w('.union-stack/archive_ledger.md', '# (예시)\n- [2026-01-01][ADR-70]: 피봇.\n  - [ADR-70] affects: "PLAN-01a"\n');
  w('.union-stack/plan/PLAN-01a_x.md', '---\nstatus: Active\n---\n# (예시)\n');
  w('.union-stack/plan/PLAN-07_y.md', '---\nstatus: Draft\n---\n(예시) 전제: [PLAN-01a]\n');
  w('.union-stack/sprint/WO-01a-1_z.md', '---\nstatus: Active\nparent: PLAN-01a\n---\n# (예시)\n');
  w('.union-stack/proposals/PRO-40_p.md', '---\nid: PRO-40\naffects: [PLAN-07]\n---\n# (예시)\n');
  const before = fs.readdirSync(path.join(tmp, '.union-stack'), { recursive: true }).length;
  const g = gather(tmp, 'ADR-70');
  check('gather: 원장 선언', g.declared, ['PLAN-01a']);
  check('gather: 선언·계보·인용', g.rows.map(x => `${x.key}:${x.via}`).sort(), ['PLAN-01a:선언', 'PLAN-07:인용', 'WO-01a-1:계보']);
  check('gather: 제안 frontmatter 선언', gather(tmp, 'PRO-40').declared, ['PLAN-07']);
  check('gather: --affects 초안이 선언을 대신한다(선언 전 미리 보기)', gather(tmp, 'ADR-71', { affects: 'PLAN-07' }).rows.map(x => x.key), ['PLAN-07']);
  check('gather: 쓰기 0', fs.readdirSync(path.join(tmp, '.union-stack'), { recursive: true }).length, before);
  // [PRO-31] ③ supersedes: 는 append-only 문서 전용이다 — 수정 가능한 문서를 적으면 표시가 안 붙으므로 조용히 넘기지 않는다.
  w('.union-stack/plan/meetings/MTG-01a_m.md', '---\nstatus: Logged\n---\n# (예시)\n');
  w('.union-stack/archive_ledger.md', '# (예시)\n- [2026-01-01][ADR-70]: 피봇.\n  - [ADR-70] affects: "PLAN-01a"\n  - [ADR-70] supersedes: "MTG-01a, PLAN-01a"\n');
  const g2 = gather(tmp, 'ADR-70');
  check('gather: 파생 무력화가 표의 상태에 보인다', g2.rows.find(x => x.key === 'MTG-01a').status, 'Superseded');
  check('gather: supersedes 에 잘못 적힌 수정 가능 문서를 표면화', g2.misplaced, ['PLAN-01a']);
  check('잘못 적힌 대상 → CLARIFY', outcomeOf(g2), OUTCOME.CLARIFY);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

// --- [PRO-31] ⑥ 미검토 결정 관측(순수) — 선언은 했는데 검토 기록이 없는 결정. 판정이 아니라 계기판이다 ---
{
  const { sweepBacklog, gatherBacklog } = require('./decision-sweep');
  const bIdx = [
    doc('plan/PLAN-01a_x.md', 'PLAN', '01a'),                              // 비종결
    doc('plan/PLAN-02_x.md', 'PLAN', '02', { status: 'Superseded' }),      // 종결
    doc('architecture/ARCH-02_x.md', 'ARCH', '02', { status: 'Active' }),
  ];
  const decls = [
    { id: 'ADR-70', affects: ['PLAN-01a', 'PLAN-02'] },   // 대상 하나가 비종결 · 기록 없음 → 미검토
    { id: 'ADR-71', affects: ['PLAN-02'] },               // 대상 전부 종결 → 끝난 것
    { id: 'ADR-72', affects: ['ARCH-02'] },               // 비종결이지만 검토 기록이 있다(유지 판정일 수 있다) → 미검토 아님
    { id: 'ADR-73', affects: ['PLAN-88'] },               // 대상이 색인에 없다 → 미해소(미검토로 세지 않는다)
  ];
  const records = ['# 소급 검토 표 — [ADR-72]\n| [ARCH-02] … | 유지 |', '```\n[ADR-70]\n```\n펜스 안 언급은 기록이 아니다'];
  const b = sweepBacklog(decls, bIdx, records);
  check('backlog: 선언한 결정 수', b.declared, 4);
  check('backlog: 미검토 = 기록 없음 + 비종결 대상', b.pending, [{ id: 'ADR-70', open: ['PLAN-01a'] }]);
  check('backlog: 미해소 선언은 따로', b.unresolved, [{ id: 'ADR-73', missing: ['PLAN-88'] }]);
  check('backlog: 선언 0건', sweepBacklog([], bIdx, []), { declared: 0, pending: [], unresolved: [] });

  const tmpB = fs.mkdtempSync(path.join(os.tmpdir(), 'dsweep-backlog-'));
  try {
    const wb = (rel, s) => { const p = path.join(tmpB, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
    wb('.union-stack/archive_ledger.md', '# (예시)\n- [2026-01-01][ADR-70]: 피봇.\n  - [ADR-70] affects: "PLAN-01a"\n');
    wb('.union-stack/plan/PLAN-01a_x.md', '---\nstatus: Active\n---\n# (예시)\n');
    wb('.union-stack/plan/PLAN-07_y.md', '---\nstatus: Active\n---\n# (예시)\n');
    wb('.union-stack/proposals/PRO-40_p.md', '---\nid: PRO-40\naffects: [PLAN-07]\n---\n# (예시)\n');
    check('gatherBacklog: 원장 + 제안 선언을 함께 센다', gatherBacklog(tmpB).pending.map(p => p.id).sort(), ['ADR-70', 'PRO-40']);
    wb('.union-stack/plan/analytics/ANL-01a_sweep.md', '# (예시) 소급 검토 표 — [ADR-70]\n');
    check('gatherBacklog: ANL 검토 기록이 생기면 미검토에서 빠진다', gatherBacklog(tmpB).pending.map(p => p.id), ['PRO-40']);
  } finally { fs.rmSync(tmpB, { recursive: true, force: true }); }
}

console.log(`\ndecision-sweep.test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
