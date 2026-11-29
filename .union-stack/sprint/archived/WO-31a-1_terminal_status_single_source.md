<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-31a-1
title: 종결 집합 1벌 · Superseded 색인 인식 — [PRO-31] ③ 단계 a
status: Closed
parent: PRO-31
evidence: "구현 완료(2026-11-13, 테스트 먼저). rcpt:n/a — 로컬 실행: adapter.test 101(+5) · query.test 74(+1) · retro.test 25(+1) · work-close.test 72(+1) · zfs_index.test 34(+3) · dashboard.test 195. 전체 스위트 55 중 53(실패 2 = 누설·ref, 기존). 2026-11-13 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-31a-1] 종결 집합 1벌 · Superseded 색인 인식 — [PRO-31] ③ 단계 a

## 목표
[PRO-31] ③ 의 첫 단계. 종결 상태 집합이 3벌(질의·회고 2종 · 대시보드 5종)이라, 문서를 무력화로 표시해도 로드맵 배선·회고 지표에서 활성으로 집계되고 PLAN GC 조건을 못 채웠다.
- 종결 집합의 정본을 adapter 한 곳에 두고 소비자가 그 **집합 객체**를 그대로 읽는다.
- 색인이 `status: Superseded`(산문 꼬리 허용)와 `superseded_by: <결정 ID>` 를 읽는다.
- 평면 문서의 상태 값은 건드리지 않는다. 영향 선언·검토 표·진입 맥락 경고는 단계 b·c.

## 수용 기준
- 테스트 먼저([ADR-40]): 종결 5종 · 미기입은 종결 아님 · 집합 변경 불가 · 질의·회고·대시보드가 같은 객체 · 산문 `Superseded (…)` 의 머리 토큰.
- 무력화·기각·보관 문서가 로드맵 배선에서 활성으로 안 잡힌다. 자식이 Closed + Superseded 인 PLAN 이 GC 후보가 되고, 무력화된 PLAN 자신은 후보가 아니다.
- work-close 의 형제 종결 판정이 같은 집합을 쓴다.
- `superseded_by` 는 frontmatter 에서만 읽는다(본문 언급 무시 · 따옴표·브래킷·끝 주석 벗김).
- 기존 스위트 회귀 0(기존 실패 2 제외).

## 증거
- 수정 전 실패 확인: 질의 1 · work-close 1 · adapter 4 · retro 1(색인 테스트는 신규 필드라 3건 모두 신규).
- 정본: `scripts/adapter.js` 의 `TERMINAL_STATUS` · `isTerminal`. 소비자: query · retro(`gcPlanIds` 순수 함수로 분리) · dashboard · work-close. 색인: `supersededBy`.
- 드러난 것: 종전 로드맵 배선은 `Archived` · `Rejected` 문서도 활성으로 셌다(픽스처에서 활성 4 → 0).
- 한계: 회고의 "증류 정체" 지표도 같은 집합을 쓰므로 무력화된 WO 가 증류 후보 수에 들어간다 — 무력화는 완료가 아니어서 과대 계수일 수 있다. 현재 평면에 해당 문서가 0건이라 수치 영향은 없고, 단계 b 에서 판정한다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
