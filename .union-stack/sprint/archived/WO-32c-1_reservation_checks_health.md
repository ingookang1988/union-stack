<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-32c-1
title: 예약 검사(CLARIFY) · health reservations · 착수 판단 후보 표면화 — [PRO-32] ③④⑤ 단계 c
status: Closed
parent: PRO-32
evidence: "구현 완료(2026-11-29, 테스트 먼저 — 실패 확인). rcpt:n/a — 로컬 실행: query.test 96(+13) · health.test 100(+5) · work-close.test 72 · dashboard.test 195 · 전체 스위트 56 중 54(실패 2 = 누설·ref — 미커밋 ref/·spike 탓). weakening: health.test 의 차원 수 21→22 는 임계 완화가 아니라 차원 추가에 따른 정답 갱신. 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-04_health.md]
version: 1.0
---
# [WO-32c-1] 예약 검사(CLARIFY) · health reservations · 착수 판단 후보 표면화 — [PRO-32] ③④⑤ 단계 c

## 목표
[PRO-32] ③④⑤: 예약을 활성 집계에서 뺀 만큼 따로 보이게 하고, 어긋난 예약을 묻는다. 판정·자동 착수는 하지 않는다.

## 수용 기준
- 질문 4종(차단 없음): 조건 없는 예약 · 날짜 꼴이 아닌 재검토일 · 초안 tier 의 예약 · 예약 PLAN 아래 착수한 WO(Active·Verifying — Draft 는 준비라 제외, 선언 부모 포함).
- 재검토일 지남 = 유효한 날짜이고 오늘보다 앞. 형식 오류·없음은 지난 것으로 세지 않는다.
- 착수 판단 후보 = `start_when` 의 대괄호 ID 가 1개 이상이고 전부 종결. 산문만 있거나 활성·미해소 선행이 섞이면 후보가 아니다.
- health `reservations` 행은 INFO 전용 — 실패·경고 수와 종료 코드 불변. 미수집이면 행 없음.
- 범위는 PLAN([PRO-32] §8-1).

## 증거
- 수정 전 실패 확인: query(함수 없음) · health 단언 3.
- 구현: `query.js` 의 `reservations`(순수) · `reservationQuestions` — health 와 `work-close --table` 이 같은 결과를 쓴다. `health.js` 행. 차원 수 21 → 22.
- **제안에 없던 것 1건**: WO 에 Reserved 를 쓰면 `unsupported-domain` 질문을 낸다. 단계 b 에서 확인했듯 그런 WO 는 대기로 취급되지 않으면서 작업대 활성 표에서 조용히 빠진다 — PLAN 한정 판정을 지키되 그 누락을 드러내려고 넣었다.
- **테스트 범위의 한계**: `work-close --table` 로의 연결은 순수 함수만 단언했고, 그 명령이 실제로 질문을 인쇄하는 경로는 테스트가 없다. 이 레포는 예약 0건이라 실행해도 출력이 없다(`reservations  INFO  예약 없음`).
- 테스트 작성 중 내 실수 1건: 3인자 `check` 에 기대값을 빠뜨려 구현이 맞는데도 1건이 실패로 나왔다 — 단언을 고쳤다(구현 변경 없음).
- "오늘"은 로컬 시계의 UTC 날짜다. 자정 근처에는 재검토일 판정이 하루 어긋날 수 있다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
