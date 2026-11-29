<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-32b-1
title: 대기를 활성 집계에서 제외 — 로드맵 배선 · GC 불변 확인 — [PRO-32] ② 단계 b
status: Closed
parent: PRO-32
evidence: "구현 완료(2026-11-29, 테스트 먼저 — 단언별 실패 확인). rcpt:n/a — 로컬 실행: query.test 83(+3, 기존 1건 기대값 갱신) · health.test 95(+3) · retro.test 26(+1 불변 확인) · dashboard.test 195 · 전체 스위트 56 중 54(실패 2 = 누설·ref — 미커밋 ref/·spike 탓). 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-32b-1] 대기를 활성 집계에서 제외 — 로드맵 배선 · GC 불변 확인 — [PRO-32] ② 단계 b

## 목표
[PRO-32] ②: 예약(Reserved)된 PLAN 이 활성으로 집계되지 않게 한다. 의도된 대기에 경고가 나면 진짜 방치가 그 잡음에 묻힌다. 빼는 만큼 따로 보이게 한다.

## 수용 기준
- 로드맵 배선: 대기 문서는 활성 수에 없고 무연결로 잡히지 않는다. 대기 수는 따로 낸다.
- 예약 계보만 내려오는 PHASE 는 정체가 아니라 "대기만"으로 구별된다. 활성 계보가 함께 있으면 종전대로다.
- health `roadmap wiring` 행이 대기 수와 대기만 PHASE 를 보인다. 대기 필드가 없는 입력은 종전 출력 그대로다.
- PLAN GC 불변: 예약된 자식이 남은 PLAN 은 후보가 아니다.
- 기존 스위트 회귀 0(기존 실패 2 제외).

## 증거
- 수정 전 실패 확인: query 4(신규 3 + 빈 평면 기대값 1) · health 2. retro 의 GC 단언은 **불변 확인**이라 구현 전에도 통과했다.
- 구현: `query.js` 의 `roadmapWiring` — 반환에 `waiting` · `waitingOnly` 추가(기존 필드 불변). `health.js` 의 행 문구.
- **범위에서 드러난 것**: 제안 §3② 는 "회고 정체"도 대기를 세지 않는다고 적었으나, 회고의 정체 지표는 **WO 만** 센다 — PLAN 은 애초에 대상이 아니다. 예약을 PLAN 한정으로 정했으므로([PRO-32] §8-1) 이 단계에서 회고는 바꾸지 않았다. 제안 §1 이 근거로 든 "정체 WO 3 중 보류 2"는 **이번 구현으로 줄지 않는다** — WO 예약을 여는 후속에서만 해소된다.
- 작업대 활성 표도 WO 전용이라 손대지 않았다.
- 이 레포 실측: 대기 문서 0건이라 행 출력은 종전과 같다(`대기` 표기 없음). 표시는 픽스처로만 확인했다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
