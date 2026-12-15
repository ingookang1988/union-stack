<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-37a-1
title: WO·WF 예약 인식 · 범위 밖 질문 제거 · 발행 검사 — [PRO-37] ①③ 단계 a
status: Closed
parent: PRO-37
evidence: "구현 완료(2026-12-15, 테스트 먼저 — 커밋 69de092). rcpt:n/a — 로컬 실행: query.test 114 · work-close.test 94 · health.test 116 · 전체 스위트 60 중 58 통과(실패 2 = 미커밋 ref/·spike 탓의 누설·ref 테스트 — [ADR-39]). 2026-12-15 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-37a-1] WO·WF 예약 인식 · 범위 밖 질문 제거 · 발행 검사 — [PRO-37] ①③ 단계 a

## 목표
[PRO-37] 의 첫 단계 — 도구가 WO·WF 의 `Reserved` 를 PLAN 과 같은 뜻으로 알아듣게 한다.
- 예약 판정의 PLAN 한정을 풀어 WO·WF 를 포함한다. 대기 집합 정본(adapter)은 그대로 한 벌이다.
- 범위 밖 질문(`unsupported-domain`)을 WO·WF 에서 없앤다.
- 발행 검사 4종(CLARIFY): `start_when` 없음 · `review_by` 형식 · 필수 3절이 빈 예약 · 착수 흔적이 있는 예약.
- 집계 제외 · 작업대 예약 절 · health 도메인별 수는 단계 b. 평면 문서의 상태 값은 건드리지 않는다([WO-29a-10] 포함 — 소급 변경 없음).

## 수용 기준
- 테스트 먼저([ADR-40]): Reserved WO·WF 가 예약 목록에 잡힌다 · `start_when` 없는 것이 질문 한 줄 · 날짜 꼴이 아닌 `review_by` 가 질문 한 줄 · 차단은 없다.
- 필수 3절이 빈 Reserved WO → "발행된 작업인가, 아직 초안인가" 질문.
- 착수 흔적 판정의 기준을 정해 테스트로 고정한다(증거 칸의 값 · `closed_by` 중 무엇을 흔적으로 보는가 — 커밋 조회는 쓰지 않는다: 색인만으로 돈다).
- PLAN 의 기존 예약 검사와 health `reservations` 출력은 회귀 0. `statusMap` 으로 매핑한 로컬 어휘도 WO 에서 대기로 읽힌다.
- **이 단계만으로는 집계가 바뀌지 않는다**는 점을 CHANGELOG 에 적는다(Reserved WO 는 단계 b 전까지 작업대 활성 표에서 빠진 채다).
- **착수 전 사람 판정 하나**([PRO-37] §8-2): "사람의 판정 대기"를 Reserved 로 적는가.

## 증거
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
