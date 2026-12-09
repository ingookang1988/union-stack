<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-29a-13
title: 어답터 보고 결함 5건 — 접두 자기 ID · 카드 한도 계산 · 대시보드 clip · 카탈로그 참조 · 카드의 상류 수치
status: Closed
parent: PRO-29
evidence: "구현 완료(2026-11-29, 테스트 먼저 — 단언별 실패 확인). rcpt:n/a — 로컬 실행: ref-linter.test 26(+4, 실패 1 = 기존 spike) · distribution-policy.test 18(+4) · smell-linter.test 23(+3) · dashboard.test 200(+5) · test-catalog.test 19(+4) · 전체 스위트 56 중 54(실패 2 = 누설·ref — 미커밋 ref/·spike 탓). weakening: dashboard.test 의 누설 검사가 코드 스팬 내용을 제외하게 좁힌 것은 오탐 제거다 — 코드 밖 원문 마커는 여전히 잡는다는 단언을 함께 넣었다. 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-29a-13] 어답터 보고 결함 5건 — 접두 자기 ID · 카드 한도 계산 · 대시보드 clip · 카탈로그 참조 · 카드의 상류 수치

## 목표
2026-11-29 어답터 보고 7건 중 범위가 분명한 결함 5건(보고 3~7번)을 고친다. 1번(출처 기록·다운그레이드)과 2번의 배송 쪽은 규칙 변경이라 [PRO-33] 으로 뺐다. 보고 원문은 공개 평면에 두지 않는다.

## 수용 기준
- 3 접두: 문서 자신의 ID 는 접두하지 않는다(CLI 는 파일명에서, 배송 투영은 자기 ID + 함께 배송되는 카드 ID). 잘못 접두된 사본에 다시 돌리면 되돌아온다.
- 4 카드 한도: 접두를 빼고 센다. 내용이 실제로 넘으면 여전히 bloat.
- 5 대시보드: 여는 마커 바로 뒤 절단에서 빈 스팬이 생기지 않는다. 스팬 한가운데 절단은 종전대로 닫는다. 누설 테스트는 코드 스팬 내용을 제외한다.
- 6 카탈로그: 어답터에서 로컬에 없는 ID 만 접두해 쓴다. 상류에서는 종전과 같다.
- 7 카드: TOOL-25 에 상류 실측 수치가 없다.
- 기존 스위트 회귀 0(기존 실패 2 제외).

## 증거
- 보고 내용 확인(수정 전): 3 — `# [up:ARCH-00]`·`# [up:TOOL-25]` 재현 · 4 — main 기준 3,997→4,057자, 3,987→4,032자 재현 · 5(a) — `"…로컬(``…"` 재현 · 6 — 태그의 ID 와 상류 전용 구현 확인 · 7 — 카드 46~48행. 5(b)는 코드를 읽어 확인했고 수정 전 실행 재현은 하지 않았다.
- 수정 전 실패 확인: ref-linter 3 · distribution-policy 2 · smell-linter 1 · dashboard 2 · test-catalog 2.
- 구현: `ref-linter.js`(`prefixUpstreamRefs` 에 `keep`) · `upstream-prefix.js`(자기 ID · `--keep-local`) · `distribution-policy.js`(`shippedDocIds` — 매니페스트에서 유도, 종전의 ARCH-00 하드코딩 대체) · `smell-linter.js` · `dashboard.js`(`closeDanglingMarker`) · `test-catalog.js`(`localizeRefs` · `tableFor`) · TOOL-25 · TOOL-27 카드.
- 실행 확인: CLI 가 ARCH-00 · TOOL-25 의 제목을 접두하지 않는다. 카드 린터 38장 통과.
- **한계**: ① `upstream-prefix` 는 기본값으로 다른 카드의 ID 를 여전히 접두한다 — 어답터에서 `--keep-local` 을 줘야 한다. ② 실제 어답터 트리에서 다시 돌려 보지 않았다 — 상류 픽스처와 이 레포로만 확인했다. ③ TOOL-25 는 3,958자로 한도까지 42자 남았다(접두는 이제 세지 않는다). ④ `**` 쌍의 한가운데(별표 하나 뒤)에서 잘리는 경우는 다루지 않았다.
- 어답터 팔(8 형상)은 다시 돌리지 않았다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
