#!/usr/bin/env node
// scripts/run-journal.js
// 실행 일지([PRO-35] ④) — WO 1건 = 1행. 소요 시간의 표본을 쌓아 묶음 제안의 **예상 완료 시간** 근거로 쓴다.
//
// 일지 한 줄 = "이 작업이 언제 시작해 언제 끝났고 무엇으로 끝났는가"의 기계 기록. **사람도 에이전트도 타이핑하지 않는다** —
// 이 도구만 쓴다(영수증과 같은 규율: raw 평면은 러너가 쓴다). 못 잰 값은 `-`(알 수 없음)로 남기고 지어내지 않는다. 꼴:
//   - [2026-12-15][RUN] ev=end wo=WO-01a-2 bundle=WF-00a start=2026-12-15T01:10:00Z end=2026-12-15T02:02:00Z wall_min=52 work_min=31 result=Verifying tools=48 tokens=21400 model=- effort=- src=stamp+tool note="-"
//   - [2026-12-15][RUN] ev=start wo=WO-01a-3 bundle=- start=2026-12-15T02:05:00Z …                (시작 표식 — 끝 행이 이것을 찾아 쓴다)
//
// 두 시간([PRO-35] §8-8): wall_min = 벽시계(시작~끝 — 사람의 응답 대기 포함) · work_min = 전사에서 잰 실제 작업 시간(전사가 있을 때만).
//   예상에는 work_min 을 쓰고, 없으면 wall_min 을 쓰되 그 사실을 표시한다.
// 시작 시각: ① 시작 표식(`--start`) ② git 에서 그 WO 가 처음 Active 로 커밋된 시각 ③ 알 수 없음. 예약 기간은 세지 않는다 —
//   시작은 Active 가 된 시점이다([PRO-37] ②). 끝 시각: 도구가 돈 시각(종료 점검 시점).
// 묶음 밖의 WO 도 같은 행을 남긴다: 종료 점검(`work-close <WO>`)이 닫힘 조건을 통과하면 이 도구로 끝 행을 붙인다(WO 당 1회 — 멱등).
//
// 하지 않는 것: 판정 · 요약 · 기존 행 수정(append-only). 예상 시간은 **범위와 표본 수**로만 낸다 — 표본이 적으면 숫자를 내지 않는다.
// 실행:
//   node scripts/run-journal.js --start WO-01a-2 [--bundle WF-00a]           # 시작 표식
//   node scripts/run-journal.js --end WO-01a-2 [--result Verifying|parked|failed] [--note "…"] [--transcripts <dir>] [--model m --effort e]
//   node scripts/run-journal.js [--json]                                     # 표본 요약(계보별 건수 · 중앙값)
//   node scripts/run-journal.js --eta WO-01a-3,WO-02a-1 [--json]             # 직렬 합계의 예상 범위
const fs = require('fs');
const path = require('path');
const { withContract, OUTCOME } = require('./gate-contract');

const FILE = '.union-stack/verification/raw/run-journal.md';
const HEADER = '<!-- [Raw] 실행 일지 — 도구(run-journal.js)만 Append. 사람·에이전트 read-only. 한 줄 = WO 1건의 시작 표식 또는 끝 기록. (예시) 줄은 꼴 안내. -->\n# Run Journal ([PRO-35] 실행 일지)\n- (예시) [2026-01-01][RUN] ev=end wo=WO-00a-1 bundle=- start=2026-01-01T00:00:00Z end=2026-01-01T00:30:00Z wall_min=30 work_min=- result=Verifying tools=- tokens=- model=- effort=- src=stamp+tool note="-"\n';
const LINE_RE = /^- \[(\d{4}-\d{2}-\d{2})\]\[RUN\] (.+)$/;
const RESULTS = new Set(['Verifying', 'Closed', 'parked', 'failed']);
const MIN_SAMPLES = 5;            // 이 미만이면 숫자를 내지 않는다("근거 부족") — [PRO-35] ① 잠정값
const IDLE_GAP_MIN = 5;           // 전사에서 이보다 긴 공백은 작업 시간이 아니다(사람 대기·중단)

const CONTRACT = {
  gate: 'Run Journal (run-journal — WO 소요 시간 기록 · 예상 범위)',
  input: 'verification/raw/run-journal.md 의 기존 행 · WO 문서의 git 이력(처음 Active 가 된 커밋 시각) · 도구 실행 시각 · (선택) --transcripts 디렉터리의 세션 전사',
  predicate: '끝 행은 WO 당 1회만 붙는다(멱등). 못 잰 값은 `-` 다. 예상 시간은 표본이 MIN_SAMPLES 이상일 때만 범위(사분위)와 표본 수로 낸다',
  scope: '시각과 개수만 기록한다 — 작업이 옳게 끝났는지, 증거가 충분한지는 판정하지 않는다. 벽시계 시간은 사람의 응답 대기를 포함한다. 전사가 없으면 작업 시간·도구 호출·토큰은 알 수 없음이다',
  outcomes: ['PASS', 'CLARIFY'],
  failure_mode: '대상 WO 미지정·결과 어휘 밖·이미 기록된 WO → CLARIFY(행을 붙이지 않는다). 표본 부족은 실패가 아니라 "근거 부족" 표기',
};

const dash = v => (v == null || v === '' ? '-' : String(v));
const undash = v => (v === '-' || v == null ? null : v);
const num = v => { const n = Number(undash(v)); return undash(v) != null && Number.isFinite(n) ? n : null; };
const normWo = s => { const v = String(s || '').trim().replace(/^\[|\]$/g, ''); return v ? (/^WO-/.test(v) ? v : `WO-${v}`) : null; };
/** 계보 뿌리(순수) — ID 의 숫자 머리. 같은 계보의 과거 표본을 먼저 쓰기 위한 키([PRO-05] 파티션 키와 같은 뿌리). */
const lineageRoot = wo => { const m = String(wo || '').replace(/^WO-/, '').match(/^\d+/); return m ? m[0] : null; };

/** 행 → 한 줄(순수). note 는 마지막, 따옴표(영수증의 cmd 와 같은 꼴). */
function formatRow(r) {
  const date = String(r.end || r.start || r.at || '').slice(0, 10);
  const note = dash(r.note).replace(/"/g, "'").replace(/\s+/g, ' ');
  return `- [${date}][RUN] ev=${r.ev} wo=${r.wo} bundle=${dash(r.bundle)} start=${dash(r.start)} end=${dash(r.end)} wall_min=${dash(r.wallMin)} work_min=${dash(r.workMin)} `
    + `result=${dash(r.result)} tools=${dash(r.tools)} tokens=${dash(r.tokens)} model=${dash(r.model)} effort=${dash(r.effort)} src=${dash(r.src)} note="${note}"`;
}

/** 일지 본문 → 행 배열(순수). (예시) 줄과 꼴이 다른 줄은 건너뛴다. */
function parseRows(txt) {
  const out = [];
  for (const line of String(txt || '').split(/\r?\n/)) {
    const m = line.match(LINE_RE);
    if (!m) continue;
    const kv = {};
    const noteM = m[2].match(/ note="(.*)"\s*$/);
    for (const p of (noteM ? m[2].slice(0, noteM.index) : m[2]).split(/\s+/)) { const i = p.indexOf('='); if (i > 0) kv[p.slice(0, i)] = p.slice(i + 1); }
    if (!kv.ev || !kv.wo) continue;
    out.push({ date: m[1], ev: kv.ev, wo: kv.wo, bundle: undash(kv.bundle), start: undash(kv.start), end: undash(kv.end),
      wallMin: num(kv.wall_min), workMin: num(kv.work_min), result: undash(kv.result), tools: num(kv.tools), tokens: num(kv.tokens),
      model: undash(kv.model), effort: undash(kv.effort), src: undash(kv.src), note: noteM ? undash(noteM[1]) : null });
  }
  return out;
}

/** 두 ISO 시각 사이의 분(순수). 어느 쪽이든 없거나 끝이 앞서면 null. */
function minutesBetween(a, b) {
  const x = Date.parse(a), y = Date.parse(b);
  if (!Number.isFinite(x) || !Number.isFinite(y) || y < x) return null;
  return Math.round((y - x) / 60000);
}

/**
 * 끝 행 조립(순수). start: {at, src}|null · now: ISO · tx: {workMin, tools, tokens, model}|null.
 * 반환 {row} | {skip: 이유}. 이미 끝 행이 있는 WO 는 다시 붙이지 않는다(종료 점검을 여러 번 돌려도 표본은 1건).
 */
function buildEnd(rows, { wo, now, start = null, result = 'Verifying', bundle = null, note = null, tx = null, model = null, effort = null }) {
  if (!wo) return { skip: 'WO 가 지정되지 않았다' };
  if (!RESULTS.has(result)) return { skip: `결과 어휘 밖: ${result} — ${[...RESULTS].join(' · ')} 중 하나` };
  if (rows.some(r => r.ev === 'end' && r.wo === wo)) return { skip: `${wo} 의 끝 행이 이미 있다 — 일지는 WO 당 1회만 기록한다(append-only)` };
  const stamp = [...rows].reverse().find(r => r.ev === 'start' && r.wo === wo) || null;
  const st = stamp ? { at: stamp.start, src: 'stamp' } : start;
  const wallMin = st ? minutesBetween(st.at, now) : null;
  return { row: { ev: 'end', wo, bundle: bundle || (stamp && stamp.bundle) || null, start: st ? st.at : null, end: now, wallMin,
    workMin: tx ? tx.workMin : null, result, tools: tx ? tx.tools : null, tokens: tx ? tx.tokens : null,
    model: model || (tx && tx.model) || null, effort, src: `${st ? st.src : 'unknown'}+tool${tx ? '+transcript' : ''}`, note } };
}

/** 소요 시간 표본(순수) — 끝 행 중 시간을 가진 것. 주차·실패로 끝난 것도 넣는다(빼면 낙관으로 기운다). basis: work | wall. */
function samples(rows) {
  return rows.filter(r => r.ev === 'end').map(r => {
    const min = r.workMin != null ? r.workMin : r.wallMin;
    return min == null ? null : { wo: r.wo, root: lineageRoot(r.wo), min, basis: r.workMin != null ? 'work' : 'wall', result: r.result, model: r.model, effort: r.effort };
  }).filter(Boolean);
}

/** 사분위(순수, 선형 보간). 빈 배열이면 null. */
function quartiles(values) {
  const v = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
  if (!v.length) return null;
  const q = p => { const i = (v.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return v[lo] + (v[hi] - v[lo]) * (i - lo); };
  return { n: v.length, q1: Math.round(q(0.25)), median: Math.round(q(0.5)), q3: Math.round(q(0.75)) };
}

/**
 * 예상 범위(순수) — [PRO-35] ①. partitions: [[WO id…], …] — 한 분할 안은 직렬(합), 분할끼리는 병렬(가장 긴 분할).
 * WO 마다 같은 계보의 표본을 먼저 쓰고(MIN_SAMPLES 이상일 때), 모자라면 전체 표본을 쓴다. 전체도 모자라면 "근거 부족".
 * 반환 { ok, reason?, low, mid, high, n, basis, partitions:[{wos, low, mid, high}] } — 단위 분. 점 하나가 아니라 범위다.
 */
function eta(partitions, rows, { minSamples = MIN_SAMPLES } = {}) {
  const all = samples(rows);
  if (all.length < minSamples) return { ok: false, reason: `근거 부족 — 소요 시간 표본 ${all.length}건(${minSamples}건 미만). 숫자를 내지 않는다.`, n: all.length };
  const allQ = quartiles(all.map(s => s.min));
  const basis = all.every(s => s.basis === 'work') ? 'work' : all.every(s => s.basis === 'wall') ? 'wall' : 'mixed';
  let sameLineage = 0;
  const parts = (partitions || []).filter(p => p && p.length).map(wos => {
    let low = 0, mid = 0, high = 0;
    for (const w of wos) {
      const own = all.filter(s => s.root && s.root === lineageRoot(w));
      const q = own.length >= minSamples ? quartiles(own.map(s => s.min)) : allQ;
      if (own.length >= minSamples) sameLineage++;
      low += q.q1; mid += q.median; high += q.q3;
    }
    return { wos, low, mid, high };
  });
  if (!parts.length) return { ok: false, reason: '대상 WO 가 없다', n: all.length };
  const longest = k => Math.max(...parts.map(p => p[k]));
  return { ok: true, low: longest('low'), mid: longest('mid'), high: longest('high'), n: all.length, basis, sameLineage,
    total: parts.reduce((a, p) => a + p.wos.length, 0), partitions: parts };
}

/** 분 → 사람이 읽는 꼴(순수). */
function human(min) { if (min == null) return '—'; const h = Math.floor(min / 60), m = min % 60; return h ? `${h}시간${m ? ` ${m}분` : ''}` : `${m}분`; }

/** 예상 한 줄(순수) — 범위 · 표본 수 · 기준. 표본이 모자라면 그 사실만. */
function etaLine(e) {
  if (!e || !e.ok) return (e && e.reason) || '근거 부족';
  const basis = e.basis === 'work' ? '작업 시간 기준' : e.basis === 'wall' ? '벽시계 기준 — 사람의 응답 대기 포함' : '작업 시간·벽시계 혼합';
  return `${human(e.low)} ~ ${human(e.high)} (중앙값 ${human(e.mid)}) · 표본 ${e.n}건 · ${basis}${e.partitions.length > 1 ? ` · 분할 ${e.partitions.length}개 병렬(가장 긴 분할 기준)` : ''}`;
}

/**
 * 전사 창 집계(순수) — events: session-friction.readEvents 꼴 [{kind, ts, usage, toolCalls, model}].
 * [start, end] 안의 어시스턴트 이벤트만. 작업 시간 = 이웃 이벤트 간격의 합(IDLE_GAP_MIN 보다 긴 공백은 뺀다).
 * 창 안에 이벤트가 없으면 null — "0"이 아니라 "알 수 없음"이다.
 */
function transcriptWindow(events, start, end) {
  const a = Date.parse(start), b = Date.parse(end);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const inWin = (events || []).filter(e => { const t = Date.parse(e.ts); return Number.isFinite(t) && t >= a && t <= b; });
  const asst = inWin.filter(e => e.kind === 'assistant');
  if (!asst.length) return null;
  const ts = inWin.map(e => Date.parse(e.ts)).sort((x, y) => x - y);
  let work = 0;
  for (let i = 1; i < ts.length; i++) { const gap = ts[i] - ts[i - 1]; if (gap <= IDLE_GAP_MIN * 60000) work += gap; }
  const tokens = asst.reduce((n, e) => n + ((e.usage && e.usage.output_tokens) || 0), 0);
  const models = [...new Set(asst.map(e => e.model).filter(Boolean))];
  return { workMin: Math.round(work / 60000), tools: asst.reduce((n, e) => n + (e.toolCalls || 0), 0), tokens, model: models.length === 1 ? models[0] : models.length ? 'mixed' : null };
}

// --- 얇은 FS·git 층 ---
function read(root) { try { return fs.readFileSync(path.join(root, FILE), 'utf8'); } catch { return ''; } }
function append(root, row) {
  const abs = path.join(root, FILE);
  let cur = read(root);
  if (!cur) { fs.mkdirSync(path.dirname(abs), { recursive: true }); cur = HEADER; }
  const eol = cur.includes('\r\n') ? '\r\n' : '\n';
  fs.writeFileSync(abs, cur.replace(/\s*$/, '') + eol + formatRow(row) + eol);
}

/** WO 문서 경로(읽기) — sprint/ 와 archived/ 에서 찾는다. 없으면 null. */
function findWoFile(root, wo) {
  for (const dir of ['.union-stack/sprint', '.union-stack/sprint/archived']) {
    try { const f = fs.readdirSync(path.join(root, dir)).find(e => e.startsWith(`${wo}_`) && e.endsWith('.md')); if (f) return `${dir}/${f}`; } catch { /* 없음 */ }
  }
  return null;
}

/** git 에서 그 WO 가 처음 Active 로 커밋된 시각(얇은 층). git 없음·이력 없음·Active 커밋 없음 = null. */
function gitActiveAt(root, rel) {
  if (!rel) return null;
  try {
    const { execFileSync } = require('child_process');
    const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 16 * 1024 * 1024 });
    const log = git(['log', '--follow', '--reverse', '--format=%H %cI', '--', rel]).split(/\r?\n/).filter(Boolean);
    for (const line of log) {
      const [sha, at] = line.split(' ');
      let txt; try { txt = git(['show', `${sha}:${rel}`]); } catch { continue; }
      if (/^status:[ \t]*Active\b/m.test(txt)) return { at: new Date(at).toISOString().replace(/\.\d{3}Z$/, 'Z'), src: 'git' };
    }
  } catch { /* git 없음 */ }
  return null;
}

/** 전사 디렉터리 → 이벤트(읽기). 실패하면 null. */
function readTranscripts(dir) {
  try {
    const events = [];
    const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (e.name.endsWith('.jsonl')) readOne(f, events); } };
    walk(dir);
    return events;
  } catch { return null; }
}
function readOne(file, events) {
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let o; try { o = JSON.parse(line); } catch { continue; }
    const m = o.message;
    if (!o.timestamp || !m) continue;
    if (o.type === 'assistant') events.push({ kind: 'assistant', ts: o.timestamp, usage: m.usage, model: m.model || null, toolCalls: Array.isArray(m.content) ? m.content.filter(c => c && c.type === 'tool_use').length : 0 });
    else if (o.type === 'user') events.push({ kind: 'user', ts: o.timestamp });
  }
}

const isoNow = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
const opt = (argv, k) => { const i = argv.indexOf(k); if (i < 0) return null; const v = argv[i + 1]; return v && !v.startsWith('--') ? v : null; };

/** 시작 표식(얇은 층). 반환 {row} | {skip}. 이미 끝난 WO·열린 표식이 있는 WO 에는 다시 찍지 않는다. */
function recordStart(root, { wo, bundle = null, now = isoNow() }) {
  const rows = parseRows(read(root));
  if (!wo) return { skip: 'WO 가 지정되지 않았다' };
  if (rows.some(r => r.wo === wo && r.ev === 'end')) return { skip: `${wo} 는 이미 끝 행이 있다` };
  if (rows.some(r => r.wo === wo && r.ev === 'start')) return { skip: `${wo} 의 시작 표식이 이미 있다` };
  const row = { ev: 'start', wo, bundle, start: now, src: 'stamp' };
  append(root, row);
  return { row };
}

/** 끝 기록(얇은 층) — 종료 점검이 부른다. 반환 {row} | {skip}. */
function recordEnd(root, { wo, result = 'Verifying', bundle = null, note = null, transcripts = null, model = null, effort = null, now = isoNow() }) {
  const rows = parseRows(read(root));
  const start = gitActiveAt(root, findWoFile(root, wo));
  const pre = buildEnd(rows, { wo, now, start, result, bundle, note });
  if (pre.skip) return pre;
  let tx = null;
  if (transcripts && pre.row.start) { const ev = readTranscripts(transcripts); tx = ev ? transcriptWindow(ev, pre.row.start, now) : null; }
  const built = buildEnd(rows, { wo, now, start, result, bundle, note, tx, model, effort });
  if (built.skip) return built;
  append(root, built.row);
  return built;
}

function run(argv = process.argv.slice(2), root = path.resolve(__dirname, '..')) {
  const json = argv.includes('--json');
  const startWo = normWo(opt(argv, '--start')), endWo = normWo(opt(argv, '--end'));
  if (argv.includes('--start') || argv.includes('--end')) {
    const r = argv.includes('--start')
      ? recordStart(root, { wo: startWo, bundle: opt(argv, '--bundle') })
      : recordEnd(root, { wo: endWo, result: opt(argv, '--result') || 'Verifying', bundle: opt(argv, '--bundle'), note: opt(argv, '--note'), transcripts: opt(argv, '--transcripts'), model: opt(argv, '--model'), effort: opt(argv, '--effort') });
    if (json) { console.log(JSON.stringify(r, null, 2)); return r.skip ? OUTCOME.CLARIFY : OUTCOME.PASS; }
    if (r.skip) { console.error(`run-journal: 기록하지 않았다 — ${r.skip}`); return OUTCOME.CLARIFY; }
    console.log(`run-journal: ${r.row.ev === 'start' ? '시작 표식' : '끝 기록'} — ${r.row.wo}${r.row.ev === 'end' ? ` · 벽시계 ${r.row.wallMin == null ? '알 수 없음' : human(r.row.wallMin)} · 작업 ${r.row.workMin == null ? '알 수 없음' : human(r.row.workMin)} · ${r.row.result}` : ''}`);
    return OUTCOME.PASS;
  }
  const rows = parseRows(read(root));
  const etaArg = opt(argv, '--eta');
  if (argv.includes('--eta')) {
    const wos = String(etaArg || '').split(',').map(normWo).filter(Boolean);
    const e = eta([wos], rows);
    if (json) { console.log(JSON.stringify(e, null, 2)); return OUTCOME.PASS; }
    console.log(`# run-journal — 예상 완료 시간(직렬 ${wos.length}건)\n\n  ${etaLine(e)}`);
    return OUTCOME.PASS;
  }
  const s = samples(rows);
  const byRoot = {};
  for (const x of s) (byRoot[x.root || '?'] = byRoot[x.root || '?'] || []).push(x.min);
  const summary = { rows: rows.length, samples: s.length, overall: quartiles(s.map(x => x.min)), byLineage: Object.fromEntries(Object.entries(byRoot).map(([k, v]) => [k, quartiles(v)])), minSamples: MIN_SAMPLES };
  if (json) { console.log(JSON.stringify(summary, null, 2)); return OUTCOME.PASS; }
  console.log(`# run-journal — 실행 일지 요약 (${FILE})\n`);
  console.log(`  행 ${rows.length} · 소요 시간 표본 ${s.length}건${s.length < MIN_SAMPLES ? ` — 예상 시간을 내기엔 부족(${MIN_SAMPLES}건부터)` : ''}`);
  if (summary.overall) console.log(`  전체  중앙값 ${human(summary.overall.median)} (사분위 ${human(summary.overall.q1)} ~ ${human(summary.overall.q3)})`);
  for (const [k, q] of Object.entries(summary.byLineage).sort()) console.log(`  계보 ${k.padEnd(4)} ${String(q.n).padStart(3)}건  중앙값 ${human(q.median)}`);
  return OUTCOME.PASS;
}

module.exports = { formatRow, parseRows, minutesBetween, buildEnd, samples, quartiles, eta, etaLine, human, transcriptWindow, lineageRoot, normWo,
  read, append, recordStart, recordEnd, gitActiveAt, findWoFile, run, CONTRACT, FILE, HEADER, MIN_SAMPLES, IDLE_GAP_MIN, RESULTS };

if (require.main === module) process.exit(withContract(CONTRACT, argv => run(argv))());
