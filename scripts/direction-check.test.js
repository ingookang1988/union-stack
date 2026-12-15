// scripts/direction-check.test.js
// 방향 확인([PRO-35] ⓪) 순수 로직 + 임시 루트 CLI. 실행: node scripts/direction-check.test.js
// 가드 먼저([ADR-40]): 정체성 잔존 표식 · 활성 PHASE 와 exit gate · PLAN 의 PHASE 연결 · direction 제안 · 차단 없음.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { identityFacts, roadmapFacts, planAnchors, directionCheck, gather, summary, parseScope, run, CONTRACT } = require('./direction-check');
const { validateContract, OUTCOME } = require('./gate-contract');

let pass = 0, fail = 0;
function check(label, got, exp) {
  const ok = JSON.stringify(got) === JSON.stringify(exp);
  if (ok) pass++; else { fail++; console.error(`FAIL ${label}: got ${JSON.stringify(got)}, exp ${JSON.stringify(exp)}`); }
}

check('계약 완전성', validateContract(CONTRACT).length, 0);
check('계약: 차단 없음', CONTRACT.outcomes, ['PASS', 'CLARIFY']);

// --- 정체성 사실 ---
check('문서 없음 → missing', identityFacts([]).placeholders.map(p => p.kind), ['missing']);
const exOnly = identityFacts([{ name: 'IDENTITY_example.md', text: '# (예시) 제품\n- 스코프: (예시) 결제\n' }]);
check('예시 파일뿐 → example-file + 표식 수', exOnly.placeholders.map(p => [p.kind, p.count]), [['example-file', 1], ['example-marker', 2]]);
check('예시 파일뿐이면 미작성', exOnly.filled, false);
const real = identityFacts([{ name: 'IDENTITY_example.md', text: '(예시)' }, { name: 'IDENTITY.md', text: '# 제품\n한 줄 정의: 정비 예약 서비스.\n스코프 밖: 결제 대행.\n' }]);
check('실제 문서가 있으면 예시 파일은 보지 않는다', [real.files, real.filled], [['IDENTITY.md'], true]);
const todo = identityFacts([{ name: 'IDENTITY.md', text: '# 제품\n한 줄 정의: TODO\n대상: <여기에 작성>\n' }]);
check('TODO·빈칸 표식', todo.placeholders.map(p => [p.kind, p.count]), [['todo', 2]]);
check('문장 속의 "예시"라는 낱말은 표식이 아니다', identityFacts([{ name: 'IDENTITY.md', text: '사용 예시를 문서로 제공한다.' }]).filled, true);

// --- 로드맵 사실 ---
const IDX = [
  { domain: 'PHASE', id: '01', status: 'Active', file: '.union-stack/project/roadmap/PHASE-01_example_mvp.md' },
  { domain: 'PHASE', id: '02', status: 'Crystallized', file: '.union-stack/project/roadmap/PHASE-02_done.md' },
  { domain: 'PHASE', id: '03', status: 'Active', file: '.union-stack/project/roadmap/PHASE-03_beta.md' },
  { domain: 'PHASE', id: '04', status: 'Reserved', file: '.union-stack/project/roadmap/PHASE-04_later.md' },
  { domain: 'PHASE', id: '05', status: 'Active', file: '.union-stack/project/roadmap/PHASE-05_nogate.md' },
  { domain: 'PLAN', id: '03a', status: 'Active', file: 'p', parents: [] },
  { domain: 'PLAN', id: '40', status: 'Active', file: 'p', parents: [] },
  { domain: 'PLAN', id: '41', status: 'Draft', file: 'p', parents: ['PHASE-03'] },
  { domain: 'PLAN', id: '42', status: 'Closed', file: 'p', parents: [] },
  { domain: 'PLAN', id: '43', status: 'Reserved', file: 'p', parents: [] },
];
const texts = new Map([['PHASE-03', '## Exit gate\n- 베타 사용자 10명'], ['PHASE-05', '# 목표만 있다']]);
const rm = roadmapFacts(IDX, texts);
check('활성 PHASE: 종결·대기·예시 제외', rm.active.map(p => p.key), ['PHASE-03', 'PHASE-05']);
check('exit gate 유무', rm.active.map(p => p.hasGate), [true, false]);
check('예시 · 대기 · 종결 수', [rm.examples, rm.waiting, rm.closed], [['PHASE-01'], ['PHASE-04'], 1]);

// --- PLAN 의 PHASE 연결 ---
check('범위 미지정 = 열린 PLAN(종결·예약 제외)', planAnchors(IDX).map(a => a.plan), ['PLAN-03a', 'PLAN-40', 'PLAN-41']);
check('산술 조상 · 선언 부모 둘 다 연결로 본다', planAnchors(IDX).map(a => a.phases), [['PHASE-03'], [], ['PHASE-03']]);
check('범위 지정 + 색인에 없는 PLAN', planAnchors(IDX, ['PLAN-41', 'PLAN-99']).map(a => [a.plan, a.known]), [['PLAN-41', true], ['PLAN-99', false]]);

// --- 판정 ---
const good = directionCheck({ identity: real, roadmap: roadmapFacts(IDX.filter(d => d.id !== '05'), texts), anchors: planAnchors(IDX, ['PLAN-03a', 'PLAN-41']) });
check('채워져 있으면 확인 가능 · 질문 0', [good.confirmable, good.questions.length], [true, 0]);
check('확인 가능: direction 줄에 PHASE 와 사람 확인 자리', /PHASE-03/.test(good.suggestion) && /사람이 확인/.test(good.suggestion), true);
const bad = directionCheck({ identity: exOnly, roadmap: roadmapFacts(IDX.filter(d => d.domain !== 'PHASE'), texts), anchors: planAnchors(IDX, ['PLAN-40', 'PLAN-99']) });
check('비어 있으면 질문: 정체성 · 활성 PHASE 없음 · 색인에 없는 PLAN · 무연결', bad.reasons, ['identity-example', 'no-active-phase', 'unknown-plan', 'unanchored']);
check('미확인: direction 줄이 unconfirmed 와 이유', bad.suggestion, 'direction: "unconfirmed — identity-example · no-active-phase · unknown-plan · unanchored"');
check('무연결 목록', bad.unanchored, ['PLAN-40']);
check('exit gate 없는 활성 PHASE 는 질문', directionCheck({ identity: real, roadmap: rm, anchors: [] }).reasons, ['no-exit-gate']);
check('질문에는 다음 행동이 적힌다', bad.questions.every(q => q.msg.length > 15), true);
check('health 한 줄: 미확인 사유 · 확인 가능', [/미확인 — identity-example/.test(summary(bad).value), /확인 가능/.test(summary(good).value), summary(null)], [true, true, null]);
check('--scope 파싱', [parseScope(['--scope', 'PLAN-01a, PLAN-02']), parseScope(['--json']), parseScope(['--scope'])], [['PLAN-01a', 'PLAN-02'], [], []]);

// --- 임시 루트: 예시 정체성만 있는 프로젝트 → CLARIFY(차단 없음) → 채우면 PASS ---
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'direction-'));
try {
  const w = (rel, txt) => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.writeFileSync(path.join(tmp, rel), txt); };
  const silent = fn => { const c = console.log, e = console.error; console.log = () => {}; console.error = () => {}; try { return fn(); } finally { console.log = c; console.error = e; } };
  w('.union-stack/project/IDENTITY_example.md', '# (예시) 제품\n');
  w('.union-stack/plan/PLAN-01_core.md', '---\nstatus: Active\n---\n# p\n');
  const g1 = gather(tmp);
  check('임시 루트: 예시 정체성 + PHASE 없음 → 미확인', [g1.confirmable, g1.reasons], [false, ['identity-example', 'no-active-phase', 'unanchored']]);
  check('CLI: CLARIFY(3) — REJECT 아님', silent(() => run([], tmp)), OUTCOME.CLARIFY);
  w('.union-stack/project/IDENTITY.md', '# 제품\n정비 예약 서비스. 스코프 밖: 결제 대행.\n');
  w('.union-stack/project/roadmap/PHASE-01_beta.md', '---\nstatus: Active\n---\n# 베타\n## Exit gate\n- 사용자 10명\n');
  const g2 = gather(tmp, ['PLAN-01']);
  check('채운 뒤: 확인 가능 + PLAN-01 → PHASE-01', [g2.confirmable, g2.anchors[0].phases], [true, ['PHASE-01']]);
  check('CLI: PASS(0)', silent(() => run(['--scope', 'PLAN-01'], tmp)), OUTCOME.PASS);
  check('CLI --json 은 기계 판독', (() => { let out = ''; const c = console.log; console.log = s => { out += s; }; try { run(['--json'], tmp); } finally { console.log = c; } return JSON.parse(out).confirmable; })(), true);
  check('읽기 전용: 파일을 만들지 않는다', fs.readdirSync(path.join(tmp, '.union-stack/project')).sort(), ['IDENTITY.md', 'IDENTITY_example.md', 'roadmap']);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

// 상류 자신: 예시 정체성 + 활성 PHASE 없음 → 미확인이 정상이다([PRO-35] §8-6 — 상류는 인터뷰를 진행하지 않는다).
if (require('./adapter').isTemplateRepo()) {
  const up = gather();
  check('상류: 방향 미확인(예시 정체성 · 활성 PHASE 없음)이 그대로 보인다', [up.confirmable, up.reasons.includes('identity-example'), up.reasons.includes('no-active-phase')], [false, true, true]);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
