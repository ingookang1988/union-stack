<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-36a-1
title: 예산의 성격별 운영 — 목표/경고 구간 · 이동 가능분 · 색인 줄 길이 — [PRO-36] 단계 a~d
status: Closed
parent: PRO-36
evidence: "구현 완료(2026-12-15, 테스트 먼저 — 커밋 ae9e908). rcpt:n/a — 로컬 실행: context-budget.test 40 · tools-index.test 19 · handoff-linter.test 47 · work-close.test 94 · health.test 116 · 전체 스위트 60 중 58 통과(실패 2 = 미커밋 ref/·spike 탓의 누설·ref 테스트 — [ADR-39]). 실측: 도구 색인 3026→2424 tok(160자 초과 25장 → 0). 2026-12-15 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-07_tools_index.md]
version: 1.0
---
# [WO-36a-1] 예산의 성격별 운영 — 목표/경고 구간 · 이동 가능분 · 색인 줄 길이 — [PRO-36] 단계 a~d

## 목표
[PRO-36] — 예산을 한 줄 상한이 아니라 성격별로 운영한다. 유연하게 두되 옮길 수 있는 것은 확실히 관리한다.
- 상시 필수(project · profile · HANDOFF): 목표와 경고 두 줄. 사이 구간은 보고하지 않는다.
- 범위 비례: 묶음 문서 · 진행 중 묶음의 PLAN 수만큼 총량이 늘어난다.
- 이동 가능분: 도구 색인 160자 초과 줄 · 3세션 넘게 남은 HANDOFF 항목을 옮길 때까지 보고한다.
- WO 예산도 목표 1500 · 경고 2000. 어답터는 `adapter.json budgets` 로 조정한다.

## 수용 기준
- 테스트 먼저([ADR-40]): 구간 판정(OK · INFO · OVER) · 목표만 덮어쓰면 경고 = 목표 · 정체 항목 판정 · 색인 줄은 자르지 않고 목록으로.
- 색인 초과 카드 25장에 짧은 첫 줄을 넣어 0건으로 만든다(기존 설명은 다음 문단으로 보존).
- health 의 context budget 행: 경고 초과 또는 이동 가능분이 있을 때만 WARN.
- 기존 스위트 회귀 0(기존 실패 2 제외).

## 증거
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
