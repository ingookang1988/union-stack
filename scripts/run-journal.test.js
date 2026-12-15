// scripts/run-journal.test.js
// 실행 일지([PRO-35] ④ · [WO-35d-1]) 순수 로직 + 임시 루트. 실행: node scripts/run-journal.test.js
// 가드 먼저([ADR-40]): 행 꼴 왕복 · 끝 행 멱등 · 알 수 없음은 `-` · 표본 5건 미만이면 숫자 없음 · 범위(사분위)와 표본 수 · append-only.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { formatRow, parseRows, minutesBetween, buildEnd, samples, quartiles, eta, etaLine, human, transcriptWindow, lineageRoot, normWo,
  recordStart, recordEnd, read, run, CONTRACT, FILE, HEADER, MIN_SAMPLES } = require('./run-journal');
const { validateContract, OUTCOME } = require('./gate-contract');

let pass = 0, fail = 0;
function check(label, got, exp) {
  const ok = JSON.stringify(got) === JSON.stringify(exp);
  if (ok) pass++; else { fail++; console.error(`FAIL ${label}: got ${JSON.stringify(got)}, exp ${JSON.stringify(exp)}`); }
}

check('계약 완전성', validateContract(CONTRACT).length, 0);
check('일지는 raw 평면(도구만 쓴다)', FILE, '.union-stack/verification/raw/run-journal.md');
check('머리말의 예시 줄은 행으로 읽히지 않는다', parseRows(HEADER), []);

// --- 행 꼴 왕복 · 알 수 없음은 `-` ---
const R = { ev: 'end', wo: 'WO-01a-2', bundle: 'WF-00a', start: '2026-12-15T01:10:00Z', end: '2026-12-15T02:02:00Z', wallMin: 52, workMin: 31,
  result: 'Verifying', tools: 48, tokens: 21400, model: 'm1', effort: 'high', src: 'stamp+tool+transcript', note: '질문 "없음" 확인' };
const line = formatRow(R);
check('한 줄 꼴', /^- \[2026-12-15\]\[RUN\] ev=end wo=WO-01a-2 bundle=WF-00a /.test(line) && / note="질문 '없음' 확인"$/.test(line), true);
const back = parseRows(line)[0];
check('왕복: 수치·시각', [back.wo, back.wallMin, back.workMin, back.tools, back.tokens, back.result, back.bundle], ['WO-01a-2', 52, 31, 48, 21400, 'Verifying', 'WF-00a']);
const unknown = parseRows(formatRow({ ev: 'end', wo: 'WO-02a-1', start: null, end: '2026-12-15T02:02:00Z', result: 'parked' }))[0];
check('못 잰 값은 `-` 로 쓰고 null 로 읽는다(0 이 아니다)', [unknown.start, unknown.wallMin, unknown.workMin, unknown.tools, unknown.model, unknown.note], [null, null, null, null, null, null]);
check('분 계산 · 끝이 앞서면 null', [minutesBetween('2026-12-15T01:00:00Z', '2026-12-15T01:45:30Z'), minutesBetween('2026-12-15T02:00:00Z', '2026-12-15T01:00:00Z'), minutesBetween(null, 'x')], [46, null, null]);
check('WO 표기 정규화 · 계보 뿌리', [normWo('01a-2'), normWo('[WO-01a-2]'), normWo(''), lineageRoot('WO-35d-1'), lineageRoot('WO-x')], ['WO-01a-2', 'WO-01a-2', null, '35', null]);

// --- 끝 행 조립: 시작 표식 > git 시각 > 알 수 없음. WO 당 1회(멱등) ---
const NOW = '2026-12-15T03:00:00Z';
const stamped = parseRows(formatRow({ ev: 'start', wo: 'WO-03a-1', bundle: 'WF-00a', start: '2026-12-15T02:30:00Z', src: 'stamp' }));
const e1 = buildEnd(stamped, { wo: 'WO-03a-1', now: NOW, start: { at: '2026-12-14T00:00:00Z', src: 'git' } }).row;
check('시작 표식이 git 시각보다 앞선다 · 묶음 이어받기', [e1.start, e1.wallMin, e1.src, e1.bundle], ['2026-12-15T02:30:00Z', 30, 'stamp+tool', 'WF-00a']);
const e2 = buildEnd([], { wo: 'WO-03a-2', now: NOW, start: { at: '2026-12-15T01:00:00Z', src: 'git' }, result: 'parked', note: '규범 충돌' }).row;
check('표식이 없으면 git 의 Active 시각', [e2.start, e2.wallMin, e2.src, e2.result, e2.note], ['2026-12-15T01:00:00Z', 120, 'git+tool', 'parked', '규범 충돌']);
const e3 = buildEnd([], { wo: 'WO-03a-3', now: NOW }).row;
check('둘 다 없으면 시작·소요 시간은 알 수 없음(지어내지 않는다)', [e3.start, e3.wallMin, e3.workMin, e3.src], [null, null, null, 'unknown+tool']);
check('끝 행은 WO 당 1회', !!buildEnd(parseRows(formatRow(e2)), { wo: 'WO-03a-2', now: NOW }).skip, true);
check('결과 어휘 밖은 거부', !!buildEnd([], { wo: 'WO-03a-4', now: NOW, result: 'done' }).skip, true);
check('WO 미지정은 거부', !!buildEnd([], { wo: null, now: NOW }).skip, true);
const e4 = buildEnd([], { wo: 'WO-03a-5', now: NOW, start: { at: '2026-12-15T02:00:00Z', src: 'git' }, tx: { workMin: 22, tools: 9, tokens: 5000, model: 'm1' }, effort: 'high' }).row;
check('전사가 있으면 작업 시간·도구·토큰·모델', [e4.workMin, e4.tools, e4.tokens, e4.model, e4.effort, e4.src], [22, 9, 5000, 'm1', 'high', 'git+tool+transcript']);

// --- 표본 · 사분위 ---
const mk = (wo, wall, work = null, result = 'Verifying') => ({ ev: 'end', wo, wallMin: wall, workMin: work, result });
const rows = [mk('WO-01a-1', 60, 30), mk('WO-01a-2', 80, 40), mk('WO-01a-3', 100, 50, 'parked'), mk('WO-02a-1', 20, 10), mk('WO-02a-2', null, null), { ev: 'start', wo: 'WO-09a-1' }];
const sm = samples(rows);
check('표본: 끝 행 중 시간이 있는 것만(주차 포함 · 알 수 없음 제외)', sm.map(s => [s.wo, s.min, s.basis]), [['WO-01a-1', 30, 'work'], ['WO-01a-2', 40, 'work'], ['WO-01a-3', 50, 'work'], ['WO-02a-1', 10, 'work']]);
check('작업 시간이 없으면 벽시계를 쓰고 표시한다', samples([mk('WO-01a-1', 60)])[0], { wo: 'WO-01a-1', root: '01', min: 60, basis: 'wall', result: 'Verifying', model: undefined, effort: undefined });
check('사분위(선형 보간)', quartiles([10, 20, 30, 40, 50]), { n: 5, q1: 20, median: 30, q3: 40 });
check('빈 표본', quartiles([]), null);

// --- 예상 범위: 표본 부족이면 숫자를 내지 않는다 ---
check('임계는 5건', MIN_SAMPLES, 5);
const few = eta([['WO-01a-9']], rows);
check('표본 4건 → 근거 부족(숫자 없음)', [few.ok, few.n, 'low' in few, /근거 부족/.test(etaLine(few))], [false, 4, false, true]);
const many = [...rows, mk('WO-01a-4', 0, 30), mk('WO-01a-5', 0, 50), mk('WO-03a-1', 0, 100), mk('WO-03a-2', 0, 200)];
const serial = eta([['WO-01a-8', 'WO-04a-1']], many);
check('직렬: WO 별 범위의 합 · 같은 계보 표본(5건 이상)을 먼저 쓴다', [serial.ok, serial.n, serial.sameLineage, serial.low, serial.mid, serial.high], [true, 8, 1, 30 + 30, 40 + 45, 50 + 63]);
const par = eta([['WO-04a-1', 'WO-04a-2'], ['WO-05a-1']], many);
check('병렬 분할: 가장 긴 분할 기준', [par.partitions.length, par.mid, par.total], [2, 90, 3]);
check('예상 한 줄: 범위 · 표본 수 · 기준', /~/.test(etaLine(serial)) && /표본 8건/.test(etaLine(serial)) && /작업 시간 기준/.test(etaLine(serial)), true);
check('벽시계뿐이면 그 사실을 표시', /벽시계 기준/.test(etaLine(eta([['WO-01a-9']], [1, 2, 3, 4, 5].map(i => mk(`WO-01a-${i}`, 30 * i))))), true);
check('대상이 없으면 숫자 없음', eta([[]], many).ok, false);
check('사람이 읽는 꼴', [human(45), human(60), human(135), human(null)], ['45분', '1시간', '2시간 15분', '—']);

// --- 전사 창: 창 안의 이벤트만 · 긴 공백은 작업 시간이 아니다 · 없으면 null ---
const T = (kind, ts, extra = {}) => ({ kind, ts, ...extra });
const ev = [
  T('assistant', '2026-12-15T00:59:00Z', { usage: { output_tokens: 999 }, toolCalls: 9, model: 'm0' }),   // 창 밖
  T('user', '2026-12-15T01:00:00Z'),
  T('assistant', '2026-12-15T01:02:00Z', { usage: { output_tokens: 100 }, toolCalls: 2, model: 'm1' }),
  T('assistant', '2026-12-15T01:05:00Z', { usage: { output_tokens: 200 }, toolCalls: 3, model: 'm1' }),
  T('user', '2026-12-15T01:40:00Z'),                                                                      // 35분 공백(사람 대기)
  T('assistant', '2026-12-15T01:42:00Z', { usage: { output_tokens: 50 }, toolCalls: 1, model: 'm1' }),
];
check('전사 창 집계', transcriptWindow(ev, '2026-12-15T01:00:00Z', '2026-12-15T02:00:00Z'), { workMin: 7, tools: 6, tokens: 350, model: 'm1' });
check('창 안에 이벤트가 없으면 null(0 이 아니다)', transcriptWindow(ev, '2026-12-16T00:00:00Z', '2026-12-16T01:00:00Z'), null);
check('시각이 없으면 null', transcriptWindow(ev, null, '2026-12-15T02:00:00Z'), null);

// --- 임시 루트: 시작 표식 → 끝 기록 → 재실행 거부 · 파일은 추가만 된다 ---
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'journal-'));
try {
  const silent = fn => { const c = console.log, e = console.error; console.log = () => {}; console.error = () => {}; try { return fn(); } finally { console.log = c; console.error = e; } };
  check('일지 없음 → 요약은 PASS(크래시 아님)', silent(() => run([], tmp)), OUTCOME.PASS);
  const s = recordStart(tmp, { wo: 'WO-01a-1', bundle: 'WF-00a', now: '2026-12-15T01:00:00Z' });
  check('시작 표식 기록 + 머리말 생성', [!!s.row, read(tmp).startsWith('<!-- [Raw] 실행 일지')], [true, true]);
  check('시작 표식은 한 번', !!recordStart(tmp, { wo: 'WO-01a-1', now: '2026-12-15T01:01:00Z' }).skip, true);
  const before = read(tmp);
  const e = recordEnd(tmp, { wo: 'WO-01a-1', now: '2026-12-15T01:45:00Z' });
  check('끝 기록: 표식에서 시작 시각 · 벽시계 45분', [e.row.wallMin, e.row.src, e.row.bundle], [45, 'stamp+tool', 'WF-00a']);
  check('append-only: 기존 내용은 그대로 앞에 남는다', read(tmp).startsWith(before.replace(/\s*$/, '')), true);
  check('끝 기록 재실행 거부(멱등)', !!recordEnd(tmp, { wo: 'WO-01a-1', now: '2026-12-15T02:00:00Z' }).skip, true);
  check('끝난 WO 에는 시작 표식도 다시 찍지 않는다', !!recordStart(tmp, { wo: 'WO-01a-1' }).skip, true);
  const nostart = recordEnd(tmp, { wo: 'WO-02a-1', result: 'failed', now: '2026-12-15T02:00:00Z' });
  check('표식·git 이 없으면 소요 시간은 알 수 없음 — 행은 남는다', [nostart.row.wallMin, nostart.row.result, parseRows(read(tmp)).length], [null, 'failed', 3]);
  check('CLI --end 재실행 → CLARIFY(3)', silent(() => run(['--end', 'WO-01a-1'], tmp)), OUTCOME.CLARIFY);
  check('CLI --start → PASS(0)', silent(() => run(['--start', 'WO-03a-1'], tmp)), OUTCOME.PASS);
  check('CLI --eta: 표본 부족도 PASS(실패가 아니다)', silent(() => run(['--eta', 'WO-03a-1'], tmp)), OUTCOME.PASS);
  check('CLI --json 요약', (() => { let out = ''; const c = console.log; console.log = x => { out += x; }; try { run(['--json'], tmp); } finally { console.log = c; } const j = JSON.parse(out); return [j.rows, j.samples]; })(), [4, 1]);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
