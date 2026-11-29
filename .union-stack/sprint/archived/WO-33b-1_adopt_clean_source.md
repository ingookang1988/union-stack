<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-33b-1
title: adopt 의 출처 청결 검사 · --allow-dirty-source — [PRO-33] ① 단계 b
status: Closed
parent: PRO-33
evidence: "구현 완료(2026-11-29, 테스트 먼저 — 단언별 실패 확인). rcpt:n/a — 로컬 실행: adopt-apply.test 66(+12) · init.test 56(+1) · 전체 스위트 56 중 54(실패 2 = 누설·ref — 미커밋 ref/·spike 탓). 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-33b-1] adopt 의 출처 청결 검사 · --allow-dirty-source — [PRO-33] ① 단계 b

## 목표
[PRO-33] ①: `init --adopt … --apply` 가 대상뿐 아니라 **출처(상류 체크아웃)**도 본다. 미커밋 작업본에서 이식하면 어느 커밋에도 없는 내용이 어답터로 가고, 이후 갱신 도구가 더 옛 판을 업데이트로 제안한다(어답터 보고 1번).

## 수용 기준
- 배송될 파일이 출처 커밋과 다르면 `--apply` 를 거부한다(exit 2 · 대상 쓰기 0). 무엇이 다른지와 우회 플래그를 말한다.
- dry-run 은 막지 않고 경고한다.
- `--allow-dirty-source` 로 진행하면 앵커에 `dirty: true` 가 남는다. 깨끗하면 커밋과 `dirty: false`.
- git 이 아닌 출처는 진행하되 앵커에 미상으로 적는다.

## 증거
- 수정 전 실패 확인: adopt-apply 단언 8 + 함수 없음.
- 구현: `adopt-apply.js` — `sourceCleanliness`(실 git) · `apply` 의 거부/경고 · 앵커에 출처 전달. `init.js` 가 `--allow-dirty-source` 를 넘긴다.
- **이 체크아웃 실측**: 배송될 파일 43건이 미커밋(그 밖 16건) → 지금 여기서 `--apply` 하면 거부된다. 판정에 0.3초.
- **제안서와 다르게 구현한 점**: [PRO-33] ①은 "추적 파일에 미커밋 변경이 있으면 거부"라고 썼으나, **배송될 파일**의 변경만 거부 사유로 삼았다(추적 변경 + 배송 목록에 든 미추적). 어답터에 가지 않는 파일(HANDOFF · 상류 전용 도구)의 변경으로 이식을 막을 이유가 없고, 미추적 신규 파일이 배송에 섞이는 것이 이번 사고의 실제 형상이라 그것은 반드시 잡아야 했다. 무관한 변경은 수만 센다. 제안서 §3① 에 구현 주를 달았다.
- **테스트가 자기 레포 상태에 좌우되지 않게 한 방법**: 이식 통합 테스트의 상류가 이 레포 자신이라, 개발 중에는 적용이 거부되어 기존 단언이 깨진다. `apply` 에 출처 상태 주입구(`sourceState`)를 두고 통합 테스트는 그것을 준다. CLI 테스트는 실제 상태를 읽어 "더러우면 거부 · 깨끗하면 적용" 두 갈래를 모두 단언한다 — 그래서 로컬(더러움)에서는 거부 갈래만, CI(깨끗함)에서는 적용 갈래만 실행된다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
