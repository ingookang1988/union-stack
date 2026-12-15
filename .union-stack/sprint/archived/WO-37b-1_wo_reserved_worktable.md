<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-37b-1
title: 작업대 예약 절 · 회고 정체 제외 · scaffold --reserved — [PRO-37] 단계 b~d
status: Closed
parent: PRO-37
evidence: "구현 완료(2026-12-15, 테스트 먼저 — 커밋 69de092). rcpt:n/a — 로컬 실행: work-close.test 94 · retro.test 27 · health.test 116 · scaffold.test 61 · mcp-server.test 15 · 전체 스위트 60 중 58 통과(실패 2 = 미커밋 ref/·spike 탓의 누설·ref 테스트 — [ADR-39]). 2026-12-15 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-36_scaffold.md]
version: 1.0
---
# [WO-37b-1] 작업대 예약 절 · 회고 정체 제외 · scaffold --reserved — [PRO-37] 단계 b~d

## 목표
[PRO-37] 단계 b~d — 예약된 WO 가 보이는 자리와 만드는 길을 낸다(인식과 질문은 [WO-37a-1]).
- 작업대 뷰의 예약 절: 착수 조건 · 재검토일 · 선행 문서가 전부 종결이면 "착수 판단 후보".
- 회고의 정체 지표에서 예약 WO 를 뺀다. health 의 예약 행은 도메인별로 나눠 센다.
- `scaffold WO --reserved --start-when` — 조건 없는 예약은 만들기 전에 거부한다. MCP 조회에 착수 판단 후보 표시.

## 수용 기준
- 테스트 먼저([ADR-40]): 예약 WO 가 없으면 뷰가 기존과 같은 꼴 · 정체 집계에서 제외 · 조건 없는 예약 거부.
- 착수(Reserved → Active)는 사람의 결정 — 도구는 표시만 한다.
- 기존 스위트 회귀 0(기존 실패 2 제외).

## 증거
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
