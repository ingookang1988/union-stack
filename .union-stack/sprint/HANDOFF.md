<!-- [Wiki] 세션 이어달리기. 세션을 마치는 에이전트가 덮어쓴다. 최신 하나만 유효.
     다음 세션 부트스트랩 시 가장 먼저 읽힘. -->
---
session_id: pro35-38-implemented-2026-12-15
date: 2026-12-15
author: agent
verification: "2026-12-15 작업 트리: 전체 스위트 60 중 58 통과 — 실패 2 는 미커밋 ref/·spike 탓의 누설·ref 테스트([ADR-39]). 어답터 팔 48개 바 중 47(미충족 1 = env 형상의 TAP 파싱, gap 기록). 권한 가드 strict(main..HEAD) · ZFS 네이밍 · smell 42장 · tools-index · blocks-index · 작업대 뷰 통과. 약화 가드 질문 1(도구 수 5→7 — [WO-35a-1] 에 사유). 묶음 실행·완료 기록의 실제 1회 실행은 없다(가공 형상만)."
version: 1.0
---

# Handoff → 다음 세션

## 1. 세션 요약 (1~3줄)
- [PRO-35]~[PRO-38] 승인([ADR-69]) 뒤, 사전 허가([ADR-70])로 넷을 순서대로 구현했다: WO·WF 예약 · 예산의 성격별 운영 · 실행 묶음(방향 확인 · 후보 · 묶음 문서 · 실행 일지 · 리뷰 표 · 회차 기록) · PLAN 종료 점검과 완료 기록.
- WO 7건이 Verifying 이다 — Closed 판정은 사람. 브랜치 `docs/pro-35-38-proposals`, main 병합 전.

## 2. 변경 위치 (ID 목록 — Upward Fetching 진입점)
- [PRO-35] · [WO-35a-1] · [WO-35d-1] · [TOOL-39] · [TOOL-40] · [TOOL-41] · direction-check · run-bundle · run-journal · scaffold(WF) · work-close · retro · health · mcp-server.
- [PRO-36] · [WO-36a-1] · [TOOL-07] · context-budget · tools-index · handoff-linter · adapter(budgets 키) · 도구 카드 25장의 첫 줄.
- [PRO-37] · [WO-37a-1] · [WO-37b-1] · [TOOL-36] · query(reservations) · work-close(예약 절) · retro · scaffold(--reserved).
- [PRO-38] · [WO-38a-1] · [TOOL-42] · plan-close · scaffold(EVD) · query(upwardFetch records) · upward-fetch · adopter-arm(bundle 형상).
- [WO-35f-1] · [ADR-70] · 가이드 6곳(sprint · plan · project · analytics · verification · proposals) · AGENTS 의 Context budget 문단 · CHANGELOG · MIGRATION · state · gap.

## 3. 다음 작업 (단일 진입점)
→ Verifying 7건([WO-35a-1] · [WO-35d-1] · [WO-35f-1] · [WO-36a-1] · [WO-37a-1] · [WO-37b-1] · [WO-38a-1])의 사람 판정. 그 뒤 보관과 `work-close --table --write`.

## 4. 미해결 / 주의
- 실행하지 않은 것: [PRO-35] 단계 g(상류 시범 묶음) · [PRO-38] 단계 e(상류 1건 실행). 상류에 묶을 열린 PLAN 이 예시 1건뿐이고 종결 가능한 PLAN 이 0건이다 — 첫 실사용은 어답터에서 나온다. 실행 일지 표본 0건이라 예상 시간은 아직 숫자를 내지 않는다.
- 묶음 실행 자체를 구동하는 도구는 없다(설계) — 묶음 문서 · 일지 · 리뷰 표가 있고, 돌리는 것은 세션의 에이전트다. 서브에이전트 분할 실행의 절차는 sprint 가이드의 WF 절이 전부다.
- 상류의 `health` → `direction` 은 "미확인"이 정상이다(예시 정체성 · 활성 PHASE 0). 상류는 인터뷰를 하지 않는다.
- 이번 세션에 gap 으로 옮긴 미결 6건은 `verification/derived/gap.md` — 권한 가드 · [PRO-31] 한계 · 어답터 팔 env 파싱 · template-update 문구 · README 시차 · Profile.
- 회고 due · 어답터 census 기한 초과는 `health` 가 보여 준다 — 사람이 여는 회차. 이번 변경을 어답터가 받으려면 main 병합 뒤 `template-update` 와 MIGRATION 의 PRO-35 – PRO-38 절.

## 5. 검증 상태
- 수치는 frontmatter `verification:` 이 정본. 방법: `node --test "scripts/*.test.js"`(약 3분) · `node scripts/adopter-arm.js`(약 5분) · `node scripts/permission-guard.js --range main..HEAD --strict` · `node scripts/work-close.js --table`.
- 누설 가드는 마지막 쓰기 뒤 재실행([ADR-39]).
