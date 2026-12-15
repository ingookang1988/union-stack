<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-35a-1
title: 방향 확인 · 묶음 후보 · 묶음 문서 · 리뷰 표 · 회차 기록 — [PRO-35] 단계 a·b·c·e
status: Closed
parent: PRO-35
evidence: "구현 완료(2026-12-15, 테스트 먼저 — 커밋 ddb624e). rcpt:n/a — 로컬 실행: direction-check.test 30 · run-bundle.test 64 · scaffold.test 61 · mcp-server.test 15 · 어답터 팔 bundle 형상 9/9 · 전체 스위트 60 중 58 통과(실패 2 = 미커밋 ref/·spike 탓의 누설·ref 테스트 — [ADR-39]). weakening: mcp-server.test 의 도구 수 5→7 은 임계 완화가 아니라 도구 2개 추가에 따른 정답 갱신. 단계 g(상류 시범 묶음)는 미실행 — 상류에 묶을 열린 PLAN 이 예시 1건뿐이다. 2026-12-15 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-39_direction_check.md, .union-stack/reference/tools/TOOL-40_run_bundle.md]
version: 1.0
---
# [WO-35a-1] 방향 확인 · 묶음 후보 · 묶음 문서 · 리뷰 표 · 회차 기록 — [PRO-35] 단계 a·b·c·e

## 목표
[PRO-35] 의 묶음 표면을 낸다 — 단계 d(실행 일지 — [WO-35d-1]) 위에 얹는다.
- 방향 확인(`direction-check`): 정체성·로드맵이 채워졌는지와 PLAN 의 PHASE 연결을 사실로. 판정 없음.
- 묶음 후보(`run-bundle`): 포함 · 제외 사유 · 계보 분할 · 단계 · 예상 시간. 읽기 전용.
- 묶음 문서: `scaffold WF --scope` 가 후보에서 채운 뼈대(메타 계보 00). 작업대의 묶음 절 · 발행 검사.
- 실행 후 리뷰 표(판정 칸은 비운다)와 회차 기록 초안(`ANL-00<x>_run_…`). health 의 방향·묶음 행 · MCP 조회.

## 수용 기준
- 테스트 먼저([ADR-40]): 제외 사유 6종 · 분할과 단계 · 분할 사이 겹침 · 묶음 발행 검사 · 승인 WO 당 비용 · 같은 설정끼리만 Δ.
- 후보 계산 · 방향 확인은 파일을 쓰지 않는다. 모든 검사는 CLARIFY(차단 없음).
- 도구가 상태를 바꾸지 않는다 — 착수 승인과 종결 판정은 사람([ADR-12]). 훅·서버 없음([ADR-08] · [ADR-54]).
- 회차 글자는 회고 기록과 같은 열에서 고른다(§8-4). 기존 스위트 회귀 0(기존 실패 2 제외).

## 증거
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
