// scripts/leakage-guard.test.js
// 판정 로직(순수 함수) 단위 + 실제 레포 통합 테스트.
// 실행: node scripts/leakage-guard.test.js
const { isSanitized, run, collectFiles } = require('./leakage-guard');

let pass = 0, fail = 0;
function check(label, got, exp) {
  const ok = JSON.stringify(got) === JSON.stringify(exp);
  if (ok) pass++; else { fail++; console.error(`FAIL ${label}: got ${JSON.stringify(got)}, exp ${JSON.stringify(exp)}`); }
}

// --- isSanitized: 순수 판정 ---
// 더미 마커(본문/슬러그)
check('본문 (예시) 마커', isSanitized('.union-stack/plan/PLAN-01_x.md', '# (예시) 인증'), true);
check('슬러그 example',   isSanitized('.union-stack/reference/lessons/LSN-01a_example_pitfall.md', '내용'), true);
check('영문 dummy 마커',  isSanitized('.union-stack/feature/live.md', 'a dummy row'), true);
// 방법론 allowlist
check('_GUIDE 면제',      isSanitized('.union-stack/sprint/_GUIDE.md', '마커 전혀 없음'), true);
check('ARCH-00 면제',     isSanitized('.union-stack/architecture/ARCH-00_zfs_naming.md', '마커 없음'), true);
// 위반: 마커도 allowlist도 아님 = 실제 내용으로 의심
check('마커 없는 실내용',  isSanitized('.union-stack/plan/PLAN-02_real.md', '# 사내 결제 모듈 요구사항'), false);
check('마커 없는 profile', isSanitized('.union-stack/profile/human/user_real.md', '# 실명 홍길동 프로필'), false);
check('profile 더미',      isSanitized('.union-stack/profile/human/user_example.md', '내용'), true);
check('마커 없는 매니페스트', isSanitized('.union-stack/archive_ledger.md', '[ADR-09] 실제 결정'), false);

// --- 통합: 템플릿 모드(더미 존재)에서만 위반 0건을 단언. init 후 실제 프로젝트에선 건너뜀. ---
const fs = require('fs');
const path = require('path');
const TEMPLATE = fs.existsSync(path.resolve(__dirname, '..',
  '.union-stack/reference/lessons/LSN-01a_example_pitfall.md'));
// 원문은 상류에만 있다. 배포 사본에도 적용되는 변조·경로 이탈 검사는 원문 없이도 실행한다.
const reviewed = [
  'meetings/MTG-39_fdt_development_harness_interview.md',
  'analytics/ANL-39c_execution_identity.md',
  'analytics/ANL-39d_partial_correction_and_withdrawal.md',
  'analytics/ANL-39f_intervention_and_experience_transfer.md',
];
for (const file of reviewed) {
  const rel = '.union-stack/plan/' + file;
  const wrong = '.union-stack/spike/' + path.posix.basename(rel);
  check(rel + ' 마커로 변경 승인 불가', isSanitized(rel, '예시'), false);
  check(rel + ' 같은 이름을 다른 위치로 이동', isSanitized(wrong, 'dummy'), false);
  const absolute = path.resolve(__dirname, '..', rel);
  if (!fs.existsSync(absolute)) continue;
  const original = fs.readFileSync(absolute, 'utf8').replace(/\r\n/g, '\n');
  check(rel + ' 승인 원문', isSanitized(rel, original), true);
  check(rel + ' Windows 체크아웃', isSanitized(rel, original.replace(/\n/g, '\r\n')), true);
  check(rel + ' 다른 경로', isSanitized(wrong, original), false);
  check(rel + ' 한 글자 추가', isSanitized(rel, original + 'x'), false);
  check(rel + ' 변경 후 마커 추가', isSanitized(rel, original + '\nexample'), false);
}
check('같은 연구 번호의 미등록 분석', isSanitized('.union-stack/plan/analytics/ANL-39z_other.md', '원문'), false);
// 실패 시 **위반 파일을 함께 낸다**. exit code 만 단언하면 이미 빨간 게이트 뒤에 새 위반이
// 숨는다(실측: 미커밋 spike 1건으로 계속 red 인 상태에서 신규 [LSN-17] 위반이 CI 까지 갔다).
if (TEMPLATE) {
  const violations = collectFiles(path.resolve(__dirname, '..'))
    .filter(rel => !isSanitized(rel, fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8')));
  check('현재 레포 통과', violations, []);
} else console.log('(non-template repo: 누설 통합검사 건너뜀)');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
