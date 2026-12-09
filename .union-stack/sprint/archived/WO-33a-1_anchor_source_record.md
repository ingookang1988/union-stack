<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-33a-1
title: 앵커 출처 필드 — 출처 커밋·dirty 기록(init·adopt·seed) · 옛 앵커 호환 — [PRO-33] ② 단계 a
status: Closed
parent: PRO-33
evidence: "구현 완료(2026-11-29, 테스트 먼저 — 실패 확인). rcpt:n/a — 로컬 실행: template-update.test 141(+13) · init.test 56 · 전체 스위트 56 중 54(실패 2 = 누설·ref — 미커밋 ref/·spike 탓). 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-33a-1] 앵커 출처 필드 — 출처 커밋·dirty 기록(init·adopt·seed) · 옛 앵커 호환 — [PRO-33] ② 단계 a

## 목표
[PRO-33] ②: 어답터가 "어느 상류 커밋에서 왔는지"를 앵커에 남긴다. 다운그레이드 판정(단계 c)의 토대다.

## 수용 기준
- 앵커에 `source: { commit, dirty, describe, recordedAt }`. 커밋은 40자 hex 일 때만 — 브랜치 이름·짧은 sha 를 커밋으로 적지 않는다.
- 출처 디렉터리에서 시딩하면 그 커밋과 dirty(추적 파일의 미커밋 변경)가 남는다. git 이 아닌 출처 · 출처를 모르는 시딩은 미상(null)이다.
- 옛 앵커(필드 없음) · 깨진 값은 null 로 읽고 예외를 내지 않는다.
- update 가 앵커를 다시 써도 출처가 지워지지 않는다.
- 기존 앵커 내용(blob · 확인 캐시 · 본 review)은 그대로다.

## 증거
- 수정 전 실패 확인: 함수 없음으로 스위트 중단.
- 구현: `template-update.js` — `sourceRecord`(순수) · `describeSource`(git) · `readSource` · `seedAnchor` 가 출처를 적고 `writeAnchorRaw` 가 보존한다. `init`(새 클론)은 `--source` 디렉터리에서 자동으로 읽는다(코드 변경 없음 — 시딩이 출처 디렉터리를 이미 받는다).
- 실 git 픽스처: 깨끗함 · 추적 변경 · 미추적만 · 비 git.
- **범위에서 뺀 것**: `template-update --apply` 가 **적용한 대상 커밋으로 출처를 갱신**하는 것. 지금 update 는 트리만 받아 커밋 sha 를 모른다 — 커밋 조회가 필요하고 조상 판정과 같은 통신이라 단계 c 로 넘겼다. 그때까지 update 뒤의 출처는 "처음 이식한 커밋"으로 남는다(실제보다 옛 값 — 조상 판정에서는 안전한 쪽).
- 키트 경로는 손대지 않았다(c 에서 함께).
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
