<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-31e-1
title: health 관측 — affects 선언 뒤 소급 검토가 없는 결정 수(INFO) — [PRO-31] ⑥ 단계 e
status: Closed
parent: PRO-31
evidence: "구현 완료(2026-11-29, 테스트 먼저 — 단언별 실패 확인). rcpt:n/a — 로컬 실행: decision-sweep.test 44(+6) · health.test 92(+5) · dashboard.test 195 · 전체 스위트 56 중 54(실패 2 = 누설·ref, 기존). weakening: health.test 의 차원 수 20→21 은 임계 완화가 아니라 차원 추가에 따른 정답 갱신. 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-04_health.md]
version: 1.0
---
# [WO-31e-1] health 관측 — affects 선언 뒤 소급 검토가 없는 결정 수(INFO) — [PRO-31] ⑥ 단계 e

## 목표
[PRO-31] ⑥: 결정이 영향을 선언하고도 소급 검토가 끝나지 않은 채 남는 것을 health 에서 보이게 한다. 판정이 아니라 계기판이다 — 차단하지 않는다.

## 수용 기준
- 미검토 = 검토 기록(그 결정 ID 를 인용하는 `ANL-*`)이 없고 **그리고** 선언 대상 중 비종결 문서가 남은 결정.
- 기록이 있으면 대상이 비종결이어도 미검토가 아니다("유지" 판정일 수 있다). 대상이 전부 종결이면 기록이 없어도 끝난 것.
- 색인에 없는 대상은 미검토가 아니라 미해소로 따로 낸다. 선언 0건은 0 이 아니라 "선언 무기입".
- health 차원은 INFO 전용 — 실패·경고 수와 종료 코드 불변. 미수집이면 차원 없음.

## 증거
- 수정 전 실패 확인: decision-sweep(함수 없음) · health 단언 3.
- 구현: `decision-sweep.js`(`allDeclarations` 로 선언 수집 공용화 · `sweepBacklog` 순수 · `gatherBacklog`) · `health.js`(`sweepInfo` 인자 · `decision sweep` 차원 · `gatherSweep` — 고장은 null).
- 이 레포 실측: `decision sweep  INFO  선언 무기입`. 선언이 0건이라 **미검토가 실제로 표시되는 모습은 픽스처로만** 확인했다.
- 차원 수 20 → 21(상류 +1). health.test 의 기대값을 그에 맞게 고쳤다.
- **근사의 한계**: "검토 기록"을 그 결정 ID 를 인용하는 분석 기록으로 판정한다. 검토 표가 아닌 분석이 우연히 그 ID 를 인용해도 검토된 것으로 센다(미탐 방향). 표의 처분 칸이 실제로 채워졌는지는 보지 않는다.
- 어답터 팔(8 형상)은 이번에 다시 돌리지 않았다 — env 형상의 요약 줄 파싱 문제는 그대로다(HANDOFF §4).
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
