#!/usr/bin/env node
// scripts/leakage-guard.js
// 누설 방지 트립와이어. 공개 템플릿(또는 공개 포크)에서 "더미여야 할 콘텐츠"가
// 표시(sanitize) 없이 커밋되는 것을 막는다.
//
// 검토한 연구 원문은 경로와 내용 지문이 모두 일치해야 한다.
// 그 외 문서는 기존 방법론 목록·더미 표시로 검사한다. 실제 기밀을 판별하지는 못한다.
//
// 실행: node scripts/leakage-guard.js [--contract]   (CI 게이팅은 .github/workflows/template-guard.yml 참조)
const fs = require('fs');
const path = require('path');
const { createHash } = require('node:crypto');
const { walkFiles } = require('./fs_walk');
const { withContract } = require('./gate-contract');

// 계약 선언([PRO-11] — [GRAM-12c] 꼴).
const CONTRACT = {
  gate: 'Leakage Gate (leakage-guard)',
  input: '콘텐츠 디렉터리·매니페스트의 .md 전문',
  predicate: '등록된 연구 원문은 경로와 SHA-256 일치 필수. 그 외에는 방법론 목록 또는 더미 표시 필요. Profile *.local.md/json은 Git 추적 금지',
  scope: '등록된 원문의 변경과 일반 문서의 표시 누락을 탐지한다. 기밀·개인정보 자체를 식별하지 않는다.',
  outcomes: ['PASS', 'REJECT'],
  failure_mode: '공개 조건을 충족하지 않은 파일 목록 출력 후 REJECT(차단)',
};

// 실제 프로젝트 내용이 들어설 수 있는 칸/화살표 평면(.union-stack/ 격리, 재귀 스캔).
// project 를 재귀 스캔하므로 project/roadmap·HISTORY 도 포함된다.
const CONTENT_DIRS = [
  '.union-stack/project', '.union-stack/architecture', '.union-stack/plan',
  '.union-stack/feature', '.union-stack/reference',
  '.union-stack/sprint', '.union-stack/verification', '.union-stack/proposals',
  '.union-stack/spike', '.union-stack/profile',
];
// 콘텐츠를 담는 매니페스트(디렉터리 밖이지만 스캔 대상). 원장은 회전본까지 — 안 넓히면
// 회전이 곧 **게이트 이탈**이 된다(실측: 회전본이 스캔 대상 밖이었다. [PRO-18] §3-3).
const ROOT_MANIFESTS = ['.union-stack/archive_ledger.md'];
const { files: ledgerFiles } = require('./ledger');

// 마커 없이도 합법인 방법론 파일(명시 집합). 린터의 IGNORED와 같은 유지보수 방식.
// 새 방법론 파일을 추가하면 여기에도 등재한다.
const METHODOLOGY = new Set([
  // 상류 세션 의례 설계 심의: 사용자 요청으로 기록한 방법론이며 하류 콘텐츠·개인 식별 정보 없음.
  'MTG-30_natural_language_session_intent.md',
  'MTG-30a_upstream_template_boundary.md',
  'MTG-30b_shared_user_profile.md',
  // 세 MTG에서 도출한 상류 방법론 제안. 실제 사용자 값·하류 콘텐츠 없음.
  'PRO-30_upstream_template_shared_use_boundary.md',
  // PRO-30 상세 작업·계약: 상류 방법론, 실제 사용자 값·하류 콘텐츠 없음.
  'CON-30a_distribution_boundary.md',
  'CON-30c_shared_profile.md', 'PRO-30c_profile_contract.md',
  'PRO-30e_session_commands.md',
  // 결정의 소급 검토 워크플로 제안(2026-11-13): 상류 방법론, 실제 사용자 값·하류 콘텐츠 없음.
  'PRO-31_retroactive_decision_sweep.md',
  'WO-31a-1_terminal_status_single_source.md',
  'WO-31b-1_decision_sweep.md', 'TOOL-38_decision_sweep.md', 'WO-31c-1_superseded_warning.md',
  'WO-31d-1_sweep_procedure_docs.md', 'WO-31e-1_sweep_backlog_health.md',
  // PLAN 예약 상태 제안(2026-11-29): 상류 방법론, 실제 고객·계약 정보 없음.
  // 어답터 보고(2026-11-29)에서 나온 결함 수정 WO 와 이식 출처 제안: 상류 방법론, 어답터 이름·경로·내용 없음.
  'WO-29a-13_adopter_report_fixes.md', 'PRO-33_adopt_provenance_downgrade_guard.md', 'PRO-34_locked_secrets.md',
  'WO-33a-1_anchor_source_record.md', 'WO-33b-1_adopt_clean_source.md', 'WO-33c-1_update_ancestor_check.md', 'WO-33c-2_provenance_in_notices.md', 'WO-33d-1_adopt_drop_template_bits.md', 'WO-33e-1_provenance_docs.md',
  'PRO-32_plan_reservation.md', 'WO-32a-1_waiting_status_reserved.md',
  'WO-32b-1_waiting_excluded_from_active.md', 'WO-32c-1_reservation_checks_health.md',
  'WO-32d-1_reserved_context_note.md', 'WO-32e-1_reservation_guides.md',
  // 실행 묶음 · 예산 성격별 운영 · WO 예약 · PLAN 완료 기록 제안(2026-12-15): 상류 방법론, 어답터 이름·경로·실제 사용자 값 없음.
  'PRO-35_run_bundle.md', 'PRO-36_budget_by_kind.md', 'PRO-37_wo_reservation.md', 'PRO-38_plan_completion_record.md',
  'WO-35d-1_run_journal_wo_duration.md', 'WO-37a-1_wo_reserved_checks.md',
  'TOOL-39_direction_check.md', 'TOOL-40_run_bundle.md', 'TOOL-41_run_journal.md', 'TOOL-42_plan_close.md',
  'WO-35a-1_run_bundle_tools.md', 'WO-35f-1_bundle_budget_reserve_docs.md', 'WO-36a-1_budget_by_kind.md', 'WO-37b-1_wo_reserved_worktable.md', 'WO-38a-1_plan_close_record.md',
  'TOOL-37_profile_resolve.md',
  'WO-30a-1_distribution_contract.md',
  'WO-30b-1_distribution_policy.md', 'WO-30b-2_delivery_routes.md', 'WO-30b-3_boundary_verification.md',
  'WO-30c-1_profile_contract.md', 'WO-30d-1_shared_profile.md',
  'WO-30e-1_session_contract.md', 'WO-30e-2_session_integration.md',
  'ARCH-00_zfs_naming.md',
  // 템플릿이 실제로 배송하는 도구의 카탈로그 카드([PRO-08] — 실도구라 더미 마커 없음)
  'TOOL-02_upward_fetch.md', 'TOOL-03_blast_radius.md', 'TOOL-04_health.md',
  'TOOL-05_mcp_server.md', 'TOOL-06_init.md', 'TOOL-07_tools_index.md',
  'TOOL-08_check_prereqs.md', 'TOOL-09_transcript_stats.md', 'TOOL-10_smell_linter.md',
  'TOOL-11_repomix.md', 'TOOL-12_ccusage.md', 'TOOL-13_context7.md', 'TOOL-14_worktree.md',
  'TOOL-15_hook_replay.md', 'TOOL-16_session_friction.md',
  'TOOL-17_scenario_defect_correction.md',
  'TOOL-18_scenario_rubric.md', 'TOOL-19_eval_arm.md', 'TOOL-20_e6_workspace.md',
  'TOOL-21_template_update.md', 'TOOL-22_blocks_index.md', 'TOOL-23_work_close.md',
  'TOOL-24_lineage_tree.md', 'TOOL-25_dashboard.md', 'TOOL-26_adopter_arm.md',
  'TOOL-27_ci_container.md', 'TOOL-28_test_catalog.md', 'TOOL-29_frontmatter_backfill.md', 'TOOL-30_adopter_census.md', 'TOOL-31_weakening_guard.md', 'TOOL-32_retro.md', 'TOOL-33_label.md', 'TOOL-34_ship_manifest.md', 'TOOL-35_union_stack_kit.md',
 'TOOL-36_scaffold.md',
  // 자기 도그푸딩 작업 오더 — 공개 방법론(eval/PROTOCOL §3-bis · eval/e6-suite)의 *실행* 지시다.
  // 위탁 데이터 0. 더미로 만들면 실행 불가한 지시가 되므로 마커 대신 등재로 닫는다.
  'WO-10a-1_e6_scenario_ab_cycle.md',
  // [PRO-22] 승인 구현 오더(2026-10-15) — 같은 근거(공개 방법론의 실행 지시, 위탁 데이터 0). 어답터 설문 결과는
  // eval/SURVEY-01_results.md 에 익명 집계로만 있고 이 WO 는 그 결론을 상류 자신에게 이행하는 지시다.
  'WO-22b-1_check_declaration_receipts.md',
  // [PRO-27] 승인 구현 오더(2026-10-15) — 같은 근거(상류 도구 변경 지시, 위탁 데이터 0).
  'WO-27a-1_prereq_upstream_tools.md', 'WO-27a-2_status_map_backfill.md', 'WO-27a-3_frontmatter_lineage.md',
  // [PRO-24] ② 회수층 구현 오더(2026-10-16) — 같은 근거(상류 도구 지시, 위탁 데이터 0; 센서스 행은 eval/CENSUS.md 에 익명만).
  'WO-24b-1_adopter_census.md',
  // [PRO-22] 단계 3·4 구현 오더(2026-10-16) — 같은 근거.
  'WO-22b-2_weakening_baseline.md',
  // [PRO-25] 회고 트리거 구현 오더(2026-10-17) — 같은 근거.
  'WO-25a-1_retro_trigger.md',
  // [PRO-26] ④ 파생 라벨 구현 오더(2026-10-17) — 같은 근거.
  'WO-26a-1_derived_labels.md',
  // [PRO-24] ①(b)(c) 배송층 구현 오더(2026-10-17) — 같은 근거.
  'WO-24c-1_delivery_localowned_ship.md',
  // [PRO-24] ①(a) 키트 구현 오더(2026-10-17) — 같은 근거.
  'WO-24c-2_bootstrap_kit.md',
  // [PRO-28] ⑤ 판정 후속 구현 오더(2026-10-18) — 같은 근거(상류 context-budget 지시, 위탁 데이터 0).
  'WO-28a-6_agents_md_injects_pro_28.md',
  // [PRO-29] ① 하류 제안 고리 구현 오더(2026-10-19) — 같은 근거(상류 도구 지시, 위탁 데이터 0).
  'WO-29a-1_health_upstream_template_update_pro_29_a_b.md',
  'WO-29a-2_handoff_upstream_3_pro_29_c.md',
  'WO-29a-3_w1_2_id_up_census_sync_pro_29.md',
  'WO-29a-4_census_health_upstream_pro_29_5.md',
  'WO-29a-5_census_delta_4_pro_29_a_b.md',
  'WO-29a-6_handoff_7_health_info_pro_29_c_d.md',
  'WO-29a-7_pro_29_6.md',
  'WO-29a-8_health_root_leakage_guard_pro_29_6.md',
  'WO-29a-9_w2_scripts_union_stack_drop_template_bits_pro_29_c.md',
  'WO-29a-10_scripts_union_stack_scriptsdir_pro_29_c.md',
  'WO-29a-11_init_adopt_dry_run_zfs_id_adapter_json_pro_29_a.md',
  'WO-29a-12_init_adopt_apply_git_mv_1_pro_29_b.md',
  // 이 템플릿 자신의 개발에서 얻은 교훈([LSN-17]). 위탁 데이터 0이고, 더미로 만들면 선주입되는
  // *경고*가 경고이기를 그만둔다 — WO-10a-1 과 같은 근거로 마커 대신 등재로 닫는다.
  'LSN-17_shape_blind_spot.md',
  // 상류 자신의 테스트 인프라 카탈로그([PRO-21] 1단계 도그푸딩). 배송되는 도구(scripts/*.test.js
  // 관용구·공유 픽스처)의 호출 규약이라 TOOL 카드와 같은 클래스 — 위탁 데이터 0, 더미化하면
  // 카탈로그가 카탈로그이기를 그만둔다. 어답터에선 init 이 파일째 제거하므로 노출면도 없다.
  'CON-00_test_infra_catalog.md',
]);

// [PLAN-39] 2026-12-29 공개 검토 범위. 이 네 파일명은 일반 마커보다 먼저 검사한다.
// Git의 Windows 체크아웃에 따른 CRLF만 LF로 맞춘다. 다른 변경은 재검토한다.
const REVIEWED = new Map([
  ['.union-stack/plan/meetings/MTG-39_fdt_development_harness_interview.md',
    '9b4a45dc0610c78c9fa843d5074aa43508e8c6ade646184093dfb3b7e4c201b4'],
  ['.union-stack/plan/analytics/ANL-39c_execution_identity.md',
    'd7a243dd375c7f42d5052ce600f8571784c2e105a929e492faa817663e369e86'],
  ['.union-stack/plan/analytics/ANL-39d_partial_correction_and_withdrawal.md',
    'f07639d6942a13520a342a0d7e0d1168b6d19e50aad22b9a23a63e6252757439'],
  ['.union-stack/plan/analytics/ANL-39f_intervention_and_experience_transfer.md',
    '808f04295bdc3b2f7dabf590befb2454b3df956e7e6a8d60d7dd365a37556e4b'],
]);
const REVIEWED_NAMES = new Set([...REVIEWED.keys()].map(rel => path.posix.basename(rel)));

// 일반 문서의 더미 표시 마커.
const MARKER = /example|dummy|예시|더미/i;

/**
 * 파일이 등록 원문·방법론·더미 표시 중 해당 검사 조건을 충족하는지 판정.
 * 순수 함수 — FS 접근 없음(테스트 용이). relPath는 '/' 구분자 기준.
 */
function isSanitized(relPath, content) {
  if (REVIEWED_NAMES.has(path.posix.basename(relPath))) {
    const expected = REVIEWED.get(relPath);
    return expected !== undefined &&
      createHash('sha256').update(content.replace(/\r\n/g, '\n'), 'utf8').digest('hex') === expected;
  }
  if (/_GUIDE\.md$/.test(relPath)) return true;          // 방법론 가이드
  if (METHODOLOGY.has(path.posix.basename(relPath))) return true; // 명시 방법론
  return MARKER.test(relPath + '\n' + content);          // 더미 마커
}

function collectFiles(root) {
  const out = [];
  CONTENT_DIRS.forEach(d => walkFiles(root, d, rel => { if (rel.endsWith('.md') && !(rel.startsWith('.union-stack/profile/') && rel.endsWith('.local.md'))) out.push(rel); }));
  [...new Set([...ROOT_MANIFESTS, ...ledgerFiles(root)])].forEach(f => {
    if (fs.existsSync(path.join(root, f))) out.push(f);
  });
  return out;
}

function run(root = path.resolve(__dirname, '..')) {
  // Private filenames must never be tracked, even if their contents contain an example marker.
  const violations = require('./profile-resolve').trackedPrivate(root) || [];
  for (const rel of collectFiles(root)) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    if (!isSanitized(rel, content)) violations.push(rel);
  }
  if (violations.length) {
    console.error('\n[누설 가드] 공개 조건을 충족하지 않은 파일:');
    violations.forEach(v => console.error(`  ✗ ${v}`));
    console.error('\n검토된 연구 원문은 경로와 내용을 재확인하세요. 변경 시 별도 공개 검토가 필요합니다.');
    console.error('일반 문서는 더미 표시 또는 방법론 등록 여부를 확인하세요. 비공개 Profile은 추적하지 마세요.\n');
    return 1;
  }
  console.log('누설 가드 통과: 등록 원문·방법론·더미 표시 및 Profile 추적 검사 완료.');
  return 0;
}

module.exports = { isSanitized, collectFiles, run, CONTRACT, MARKER, METHODOLOGY, CONTENT_DIRS };

if (require.main === module) process.exit(withContract(CONTRACT, () => run())()); // run(root) 시그니처 — argv 전달 금지
