<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-32d-1
title: 진입 맥락의 예약 표시 — Upward Fetching · MCP 필드 — [PRO-32] ④ 단계 d
status: Closed
parent: PRO-32
evidence: "구현 완료(2026-11-29, 테스트 먼저 — 실패 확인). rcpt:n/a — 로컬 실행: query.test 101(+5) · mcp-server.test 13 · 전체 스위트 56 중 54(실패 2 = 누설·ref — 미커밋 ref/·spike 탓). 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-02_upward_fetch.md]
version: 1.0
---
# [WO-32d-1] 진입 맥락의 예약 표시 — Upward Fetching · MCP 필드 — [PRO-32] ④ 단계 d

## 목표
[PRO-32] ④: 예약된 기획의 하위 작업에 들어가는 에이전트가 "아직 시작 조건이 안 됐다"를 진입 시점에 보게 한다. 예약 문서는 맥락에서 빼지 않는다.

## 수용 기준
- 맥락 행에 `reserved` · `startWhen` · `reviewBy`. 예약된 조상도 맥락에 남는다.
- 안내 문구: 조건과 재검토일을 한 줄로. 조건이 없으면 그 사실을 드러낸다. 예약이 아니면 빈 문자열.
- 예약은 PLAN 의 어휘다 — 다른 도메인의 같은 상태 값에는 표시하지 않는다([PRO-32] §8-1).
- 기존 스위트 회귀 0(기존 실패 2 제외).

## 증거
- 수정 전 실패 확인: query 단언 1 + 함수 없음.
- 구현: `query.js`(`reservedNote` · upwardFetch 행 필드 — 무력화 표시와 같은 자리) · `upward-fetch.js` 배너.
- MCP 는 코드 변경 없이 따라온다(`upward_fetch` 는 질의 결과를, `list_docs` 는 색인 레코드를 그대로 낸다). MCP 전용 단언은 추가하지 않았다(기존 13건 통과). 실제 CLI 의 `--json` 출력에 `reserved` 필드가 실리는 것은 예시 문서로 확인했다.
- **실물 확인의 한계**: 이 평면에 예약 문서가 0건이라, 실제 CLI 출력에서 `⏸` 줄을 본 것은 아니다. 문구는 가공 색인으로만 검증했다.
- 대시보드·계보 트리의 예약 표시는 하지 않았다(PLAN 분포는 상태 머리 토큰으로 이미 집계된다).
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
