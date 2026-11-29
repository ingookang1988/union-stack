<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-31d-1
title: 소급 검토 절차 문서화 — project·plan·sprint·proposals 가이드 · 회고 6번 — [PRO-31] ⑤ 단계 d
status: Closed
parent: PRO-31
evidence: "none — 문서 변경이라 전용 테스트 없음. 회귀 확인만: 아래 증거 절의 스위트 수치. 가이드 diff 는 추가 위주(삭제 = 회고 6번 행 · 종료 점검 축 행의 제자리 교체 2). 2026-11-13 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/project/_GUIDE.md]
version: 1.0
---
# [WO-31d-1] 소급 검토 절차 문서화 — project·plan·sprint·proposals 가이드 · 회고 6번 — [PRO-31] ⑤ 단계 d

## 목표
[PRO-31] ⑤: 단계 a·b·c 로 만든 부품(종결 어휘 · `decision-sweep` · 무력화 표시)을 **하나의 절차**로 가이드에 적는다. 새 계기는 만들지 않고 세션 종료 점검([PRO-30e] §4)과 회고 6번([PRO-25])에 연결한다.

## 수용 기준
- 절차 정본은 한 곳: 선언 → 후보 수집 → 사람 판정 → 판정 범위만 반영 → 표 보관 → 뷰 재생성.
- 처분별 반영 방식이 권한 성격대로 적혀 있다(수정 가능 = frontmatter · append-only = 원장 메타 행 · 보관 = 무력화 뒤 이동 · 삭제 없음).
- 다른 가이드는 정본을 **가리키기만** 한다(규칙 복제 금지).
- AGENTS · 부트스트랩 예산 무변경. 스위트 회귀 0(기존 실패 2 제외).

## 증거
- 정본: project 가이드 HISTORY 절의 "After a turning point"(+21줄). 포인터: plan(+5) · plan/analytics(+3, 회고 6번 행 교체 1) · proposals(+2) · sprint 종료 점검 축 행(교체 1) · 원장 회전 가이드(+3 — 메타 행은 자기 줄의 ID 로 귀속되어 회전에 견딘다).
- 회고 기록 초안(`retro.js`)의 6번 문구 교체. 과거 회차 기록([ANL-00a] 계열)은 append-only 라 손대지 않았다.
- Schema 가이드 편집은 GRANT-02(`_GUIDE.md`)가 덮는다 — 커밋에 `Approved-by: GRANT-02`.
- 스위트: 전체 56 중 54(실패 2 = 누설·ref, 기존) · retro.test 25 · context-budget: project 610 · 총합 무변경 · AGENTS 6288 무변경.
- **한계**: AGENTS 에 절차 포인터를 넣지 않았다([PRO-31] `injects` 유지). 결정 시점에 에이전트가 이 절차를 떠올리는 경로는 도구 색인 [TOOL-38] 한 줄과 세션 종료 점검 축뿐이다 — 냉독으로 확인하지 않았다([PRO-31] §6 의 냉독 바는 미수행).
- **넘긴 판정 2건(미결)**: ① 회고 "증류 정체"가 무력화 WO 를 센다(a 에서 이월) ② §8-3 계약이 무력화될 때 소비자 WO 의 처리. 둘 다 무력화 문서가 실제로 생긴 뒤 실측으로 정하는 편이 낫다고 보아 가이드에 규칙을 만들지 않았다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
