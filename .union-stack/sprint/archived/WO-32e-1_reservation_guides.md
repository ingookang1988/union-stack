<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-32e-1
title: 예약 절차 문서화 — plan 수명주기 · sprint · 회고 · MIGRATION — [PRO-32] ⑥ 단계 e
status: Closed
parent: PRO-32
evidence: "문서 위주 변경. rcpt:n/a — 로컬 실행: retro.test 26(체크리스트 단언 8→9 갱신) · 전체 스위트 56 중 54(실패 2 = 누설·ref — 미커밋 ref/·spike 탓). weakening: retro.test 의 8→9 는 임계 완화가 아니라 체크리스트 행 추가에 따른 정답 갱신(7번 행 존재도 함께 단언). 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/plan/_GUIDE.md]
version: 1.0
---
# [WO-32e-1] 예약 절차 문서화 — plan 수명주기 · sprint · 회고 · MIGRATION — [PRO-32] ⑥ 단계 e

## 목표
[PRO-32] ⑥: 단계 a~d 의 부품을 가이드에 적는다. 재검토의 계기는 새로 만들지 않고 기존 회고 회차에 연결한다.

## 수용 기준
- plan 가이드의 수명주기에 Reserved 가 들어가고, Draft 와의 차이 · 두 필드 · 전이는 사람의 결정 · PLAN 한정 · 고객 정보 비기재가 적혀 있다.
- 회고 체크리스트에 예약 재검토 행(유지 / 착수 / 무력화).
- 세션 종료 점검의 plan 축 행에 에이전트의 몫(후보를 정리안에 싣기만).
- MIGRATION 에 어답터의 사용법(`statusMap`).
- AGENTS · 부트스트랩 예산 무변경. 스위트 회귀 0(기존 실패 2 제외).

## 증거
- plan 가이드: 수명주기 줄 1 교체 + Reserved 설명 10줄. plan/analytics 가이드: 회고 표 7번 행 신설(8·9 로 밀림). sprint 가이드: 종료 점검 축 행 1 교체. MIGRATION: 4줄.
- `retro.js` 회차 기록 초안: 체크리스트 8 → 9 행. 행 번호를 참조하는 곳은 찾지 못했다(가이드·카드·테스트 검색). 과거 회차 기록은 append-only 라 8행 그대로다.
- **뒤늦게 잡은 것**: 체크리스트 수를 "8"로 적은 테스트 단언 · 코드 주석 · [TOOL-32] 카드가 남아 있었다. 테스트는 1~8 만 세는 정규식이라 9행이 돼도 통과했다 — 단언을 9로 고치고 7번 행의 존재를 함께 확인하게 했다.
- [PRO-32] §3② 에 구현 주를 달았다: 회고 "정체"와 작업대는 WO 전용이라 PLAN 한정 범위에서는 바뀌지 않는다.
- Schema 가이드(plan) 편집은 GRANT-02 가 덮는다 — 커밋에 `Approved-by: GRANT-02`.
- **한계**: AGENTS 에 예약 포인터가 없다. 에이전트가 예약을 아는 경로는 plan 가이드 · health 행 · Upward Fetching 표시다. 이식 도구(`init --adopt`)는 backlog·planned 를 여전히 Draft 로 초안한다(MIGRATION 에 명시).
- [PRO-32] §6 의 성공 바는 픽스처로만 충족했다 — 이 평면에 Reserved 문서는 0건이다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
