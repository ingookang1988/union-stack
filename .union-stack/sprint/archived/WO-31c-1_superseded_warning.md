<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-31c-1
title: supersedes 파생 표시 · 진입 맥락 경고(Upward Fetching · MCP) — [PRO-31] ③④ 단계 c
status: Closed
parent: PRO-31
evidence: "구현 완료(2026-11-13, 테스트 먼저 — 단언별 실패 확인). rcpt:n/a — 로컬 실행: ledger.test 25(+4) · zfs_index.test 42(+8) · query.test 80(+6) · decision-sweep.test 38(+3) · blocks-index 27 · mcp-server 13 · 전체 스위트 56 중 54(실패 2 = 누설·ref, 기존). 2026-11-13 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-02_upward_fetch.md]
version: 1.0
---
# [WO-31c-1] supersedes 파생 표시 · 진입 맥락 경고(Upward Fetching · MCP) — [PRO-31] ③④ 단계 c

## 목표
[PRO-31] ③④: 무력화된 문서가 작업 진입 맥락에 실릴 때 표시가 붙게 한다. 문서는 맥락에서 빼지 않는다.
- 사람 판정(2026-11-13): append-only 문서의 무력화 근거는 검토 표가 아니라 **결정의 원장 메타 행** `supersedes:` 에서 읽는다.
- 범위: Upward Fetching CLI · MCP `upward_fetch` / `list_docs`. 대시보드 계보 트리는 이번에 하지 않는다.

## 수용 기준
- 원장 메타 행 파서 한 벌(키별 · 같은 결정 합침 · 펜스·인라인 코드·귀속 불가 제외) — 차단 색인과 같은 펜스 제거 함수.
- append-only 대상만 파생: status Superseded · rawStatus 원문 · supersededBy · supersededDerived. 파일 무수정.
- 수정 가능한 문서는 파생하지 않고(정본 = frontmatter), `decision-sweep` 가 CLARIFY 로 알린다.
- 맥락·LSN 행에 `superseded` · `supersededBy`. 무력화 문서도 맥락에 남는다. 근거 결정이 없으면 그 사실을 문구에 드러낸다.
- 기존 스위트 회귀 0(기존 실패 2 제외) · 차단 색인 8건 동기화 유지.

## 증거
- 수정 전 실패 확인: ledger(함수 없음) · zfs_index(함수 없음) · query 단언 2 + 함수 없음 · decision-sweep 단언 3.
- 구현: `ledger.js`(`stripFences` 이관 · `parseRefs` · `metaRows`) · `zfs_index.js`(`applyDerivedSupersession`, buildIndex 가 적용) · `query.js`(`supersededNote`, upwardFetch 행 필드) · `upward-fetch.js` 배너 · `decision-sweep.js`(파서 공용화 · `misplaced`).
- MCP 는 코드 변경 없이 따라온다 — `upward_fetch` 는 질의 결과를, `list_docs` 는 색인 레코드를 그대로 내기 때문이다. 별도 MCP 단언은 추가하지 않았다(기존 13건 통과).
- **실물 확인의 한계**: 이 평면에는 무력화 문서도 `supersedes:` 선언도 0건이라, 실제 CLI 출력에서 경고 줄을 본 것은 아니다. 문구와 필드는 가공 색인·임시 디렉터리 픽스처로만 검증했다.
- 순환 의존: 색인이 append-only 판정을 권한 가드에서 빌려 오는데 권한 가드도 색인을 읽는다 — buildIndex 안의 늦은 require 로 풀었다.
- 범위 밖: 대시보드·계보 트리 표시 · 절차 문서화(d) · health 관측(e). 같은 문서를 여러 결정이 가리키면 먼저 적힌 결정만 근거로 남는다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
