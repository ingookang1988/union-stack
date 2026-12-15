<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-38a-1
title: PLAN 종료 점검 · 완료 기록 뼈대 · 같은 계보 EVD 인출 — [PRO-38] 단계 a~c
status: Closed
parent: PRO-38
evidence: "구현 완료(2026-12-15, 테스트 먼저 — 커밋 e4544d0). rcpt:n/a — 로컬 실행: plan-close.test 37 · query.test 114 · scaffold.test 61 · health.test 116 · mcp-server.test 15 · 어답터 팔 bundle 형상 9/9 · 전체 스위트 60 중 58 통과(실패 2 = 미커밋 ref/·spike 탓의 누설·ref 테스트 — [ADR-39]). 단계 e(상류에서 1건 실행)는 미실행 — 상류에 종결 가능한 PLAN 이 0건이라 가공 형상으로만 확인했다. 2026-12-15 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-42_plan_close.md]
version: 1.0
---
# [WO-38a-1] PLAN 종료 점검 · 완료 기록 뼈대 · 같은 계보 EVD 인출 — [PRO-38] 단계 a~c

## 목표
[PRO-38] 단계 a~c — WO 종료 의례의 거울을 PLAN 에 둔다.
- 종료 점검(`plan-close`): WO 를 직접 자식으로 가진 PLAN 마다 자식 종결 여부 · 짝 기록 · 낡음 · 상태 어긋남. 읽기 전용.
- 완료 기록 뼈대: `scaffold EVD --parent PLAN-…` — PLAN 과 같은 계보 ID, `verification/derived/` 아래. 하위 작업 표와 시간은 생성, 판정 칸은 비운다.
- Upward Fetching 이 같은 계보의 EVD 를 싣는다. `work-close` 의 후보 한 줄 · health 행 · MCP 조회.

## 수용 기준
- 테스트 먼저([ADR-40]): 자식 전부 종결 · 기록 없음 → 후보 / 예약된 자식이 있으면 후보 아님 / 생성 값이 색인과 일치.
- 기록이 없어도 종결·GC 를 막지 않는다. 도구는 상태를 바꾸지 않는다([ADR-12]).
- PLAN 이 색인에서 사라진 뒤에도 EVD 는 실린다.
- §8 판정은 권고안대로([ADR-70]): 자리 = verification/derived · 단위 = WO 를 직접 자식으로 가진 PLAN · 결과 어휘 넷.

## 증거
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
