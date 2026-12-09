<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-33c-1
title: update 의 조상 판정 · 다운그레이드 보류 · 출처 갱신 · --seed 의 커밋 확정 — [PRO-33] ③ 단계 c
status: Closed
parent: PRO-33
evidence: "구현 완료(2026-11-29, 테스트 먼저 — 실패 확인). rcpt:n/a — 로컬 실행: template-update.test 164(+23) · 전체 스위트 56 중 54(실패 2 = 누설·ref — 미커밋 ref/·spike 탓). 상류 저장소 실조회 3형상 확인. 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-21_template_update.md]
version: 1.0
---
# [WO-33c-1] update 의 조상 판정 · 다운그레이드 보류 · 출처 갱신 · --seed 의 커밋 확정 — [PRO-33] ③ 단계 c

## 목표
[PRO-33] ③: `template-update` 가 CHANGELOG 숫자가 아니라 **커밋 관계**(앵커의 출처 → 대상 ref)로 판정한다. 더 옛 판으로 되돌리는 것을 업데이트로 제안하지 않는다.

## 수용 기준
- 관계: 정상(조상) · 같은 커밋 · 다운그레이드 · 갈라짐 · 출처 커밋이 상류에 없음 · 조회 실패.
- 다운그레이드 · 갈라짐 · 없음 · 조회 실패 → sync 자동 적용 보류(파일 변경 0)와 그 이유 출력. `--allow-downgrade` 로만 푼다.
- 출처 미상(옛 앵커) · dirty 출처 → 보류하지 않되 경고를 맨 위에. `--seed <ref>` 로 확정하라고 안내한다.
- 정상 적용 뒤 앵커의 출처를 대상 커밋으로 옮긴다. 미상·dirty 는 적용으로 확정하지 않는다.
- `--seed <ref>` 가 그 ref 의 커밋을 조회해 출처로 적는다. 조회 실패는 미상.
- 버전 줄은 숫자 판정과 함께 커밋 관계를 낸다.

## 증거
- 수정 전 실패 확인: 함수 없음으로 스위트 중단.
- 구현: `template-update.js` — `relationOf` · `provenanceVerdict`(순수) · `fetchCommitSha` · `fetchCompare` · `writeSource` · main 의 판정·보류·출처 갱신 · `--seed` 의 커밋 조회 · `--allow-downgrade`. `--json` 에 `provenance` · `targetCommit`.
- **상류 저장소 실조회(읽기 전용)**: ① 푸시된 기능 브랜치 끝 → main: 갈라짐(대상 +1 · 출처 +6) → 보류 ② 미푸시 커밋 → main: 출처 커밋이 상류에 없음 → 보류 ③ main → main: 같은 커밋 → 통과. ②가 어답터 보고 1번의 형상이다.
- **테스트 범위의 한계**: 판정은 순수 함수로 단언했다. main 흐름에 끼운 부분(경고 출력 · 보류 반환 · 적용 뒤 출처 갱신 · `--seed` 의 조회)은 **자동 테스트가 없다** — 이 도구의 main 은 상류 자신에서는 판정을 건너뛰고, 어답터 트리가 있어야 돈다. 통신 함수 2개는 위 실조회로만 확인했다.
- **동작 변화**: `--seed` 에 ref 가 아닌 라벨(예: `clone@6.0.0`)을 주면 커밋 조회가 실패해 경고 한 줄이 나오고 출처는 미상으로 적힌다. 종전에는 통신 없이 조용히 적었다.
- **드러난 것**: 이 저장소는 CI 가 main 에 증거 커밋을 붙이므로, 기능 브랜치에서 이식한 어답터는 main 과 "갈라짐"으로 나와 보류된다(①). 정상적인 갱신 경로는 main 에서 이식하는 것이다.
- 범위 밖: health 의 upstream 차원과 확인 캐시에 출처 판정을 싣는 것 · 키트 경로 · 템플릿 전용 파일 미배송(d) · 문서(e).
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
