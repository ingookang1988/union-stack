<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-32a-1
title: 대기 집합 정본 · Reserved 색인 인식(start_when · review_by) — [PRO-32] ①② 단계 a
status: Closed
parent: PRO-32
evidence: "구현 완료(2026-11-29, 테스트 먼저 — 단언별 실패 확인). rcpt:n/a — 로컬 실행: adapter.test 107(+6) · zfs_index.test 48(+6) · 전체 스위트 56 중 54(실패 2 = 누설·ref — 미커밋 ref/·spike 탓, 커밋 트리에서는 통과). 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-32a-1] 대기 집합 정본 · Reserved 색인 인식(start_when · review_by) — [PRO-32] ①② 단계 a

## 목표
[PRO-32] 의 첫 단계 — 어휘만 놓는다. 기획은 합의됐고 착수는 조건을 기다리는 상태를 도구가 같은 뜻으로 알아듣게 한다.
- 대기 집합의 정본을 종결 집합과 같은 자리(adapter)에 둔다. 활성 · 대기 · 종결의 셋.
- 색인이 `status: Reserved`(산문 꼬리 허용) · `start_when:` · `review_by:` 를 읽는다.
- 집계 제외 · 발행 검사 · health 행 · 진입 맥락 표시는 단계 b~d. 평면 문서의 상태 값은 건드리지 않는다.

## 수용 기준
- 테스트 먼저([ADR-40]): 대기 집합 = Reserved 하나 · 종결과 겹치지 않음 · 미기입은 대기 아님 · 집합 변경 불가 · 산문 `Reserved (…)` 의 머리 토큰 · `statusMap` 으로 매핑한 로컬 어휘도 대기.
- `start_when` · `review_by` 는 frontmatter 에서만 읽는다(따옴표·끝 주석 벗김 · 본문 언급 무시 · 없으면 null).
- 날짜 꼴이 아닌 `review_by` 도 원문 그대로 싣는다 — 형식 질문은 단계 c 의 검사가 낸다.
- 기존 스위트 회귀 0(기존 실패 2 제외).

## 증거
- 수정 전 실패 확인: adapter 5 · zfs_index 6.
- 정본: `scripts/adapter.js` 의 `WAITING_STATUS` · `isWaiting`. 종결 집합과 같은 봉인(`sealed`)을 쓰도록 묶었다. 색인: `startWhen` · `reviewBy`(`proseField`).
- **이 단계만으로는 동작이 바뀌지 않는다**: Reserved 문서는 아직 회고 정체·로드맵 배선에서 활성으로 집계된다(단계 b). CHANGELOG 에 그렇게 적었다.
- 사람 판정([PRO-32] §8, 2026-11-29): PLAN 한정 · 이름 Reserved · review_by 선택 · 전이는 사람의 결정 · 소급 변경 없음. 평면에 Reserved 문서는 0건이다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
