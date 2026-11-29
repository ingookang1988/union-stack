<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-29a-12
title: 이식기 ③ init --adopt --apply — 사람이 고친 매핑안을 git mv 로 적용 · 평면 골격 · 앵커 시딩 · 린트 1회 — [PRO-29] ③(b)
status: Closed
parent: PRO-29
evidence: "구현 완료(2026-10-28, 테스트 먼저): adopt-apply(행 선택 · ops · 링크 목록 · 배송 목록 · 적용) + init --adopt --plan [--apply] + plan 행 kind. rcpt:n/a — adopt-apply.test 54 · init.test 39(+3) · adopt-map.test 57 · 스위트 53 중 51(실패 2 = fdt spike·ref, 기존) · 팔 7 형상 충족. OSS 실측 nodejs/TSC 신규 shallow clone(scratchpad): 402 행 적용 · ZFS 린트 통과 · 발행 린트 CLARIFY 0 · 앵커 adopt@6.0.0 · health 게이트 전부 통과(private:true) · git log --follow 원 커밋 도달 · dry-run 쓰기 0 · 더러운 트리 거부 · 재실행 멱등. template-update dry-run 은 샌드박스 네트워크 불가로 '조회 실패' 정상 종료(exit 0) — 온라인 확인 2026-11-29 완료: 새 픽스처 레포 이식 뒤 template-update dry-run 이 상류를 실제로 조회해 성공(조회 실패 아님). 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/reference/tools/TOOL-06_init.md]
version: 1.0
---
# [WO-29a-12] 이식기 ③ init --adopt --apply — 사람이 고친 매핑안을 git mv 로 적용 · 평면 골격 · 앵커 시딩 · 린트 1회 — [PRO-29] ③(b)

## 목표
[PRO-29] ③(b): [WO-29a-11] 의 매핑안을 사람이 고친 뒤 **대상 레포에서 그 사람이** 적용한다. 이식 직후 레포가 ① 고리(health upstream · template-update)에 바로 들어오는 것이 끝점이다.
- 실행 주체: 이식 대상 레포의 사람(그 레포 안에서). 상류 세션은 남의 레포를 쓰지 않는다([PRO-24] §5) — 실측은 scratchpad 사본에서만.
- `init --adopt <repo> --plan plan.json [--apply]`: 기본은 **적용 계획 출력**(dry-run), `--apply` 로만 쓴다. 대상의 git 작업 트리가 깨끗하지 않으면 거부.
- **적용 행 규칙**: high 는 적용 · medium 은 행에 `"approved": true` 가 있을 때만 · low·`to: null` 은 건너뛰고 목록만. 사람이 `to`·`proposedId` 를 고쳤으면 고친 값을 쓴다(ZFS 유효성 재검사, 무효 = 그 행 거부).
- 적용 내용: ① 하네스 배송(템플릿의 sync 범주 — 키트·template-update 와 같은 목록, 상류 전용 제외) ② 평면 골격(`.union-stack/` 디렉터리·`_GUIDE` · next.md 마커) ③ **`git mv`**(이력 보존) — `kind: id/dir` 행
  ④ `kind: file` 행(원장·HISTORY·IDENTITY·HANDOFF)은 옮기지 않고 그 파일에 **원문 경로 링크 목록**을 남긴다(여러 문서를 한 파일에 합치는 건 사람 몫 — 자동 재작성 금지, [ADR-12])
  ⑤ `adapter.json` 초안 기록 ⑥ 정합 앵커 시딩(배송한 파일 = 상류와 동일) ⑦ 린트 1회(zfs-linter · work-close --table).

## 수용 기준
- 테스트 먼저([ADR-40]): 적용 행 선택(high · approved medium · low 제외 · 사람 수정값 우선 · 무효 이름 거부) · 깨끗하지 않은 트리 거부 · dry-run 쓰기 0 · git mv 로 이력 보존(`git log --follow`) ·
  file 행은 링크 목록 · 재실행 멱등(이미 옮긴 행은 건너뜀) — 실 git 픽스처.
- **성공 바([PRO-29] §6 ③)**: TSC 사본(scratchpad)에 `--apply` 뒤 ZFS 린트·발행 린트 CLARIFY 0 · 앵커 존재 · `template-update` dry-run 성공 · health 크래시 0. 빈 레포(`init`)·키트 경로 회귀 0(팔 7 형상).
- 범위 밖: MIGRATION "세 경로" 재편(③(d)) · 냉독 완주 · 하위 설치([WO-29a-10]). 카드 [TOOL-06] · CHANGELOG.

## 증거
- 2026-11-03 사용자 채팅 승인으로 Verifying 잠금 해제(Active). [PRO-30] B의 후속 경계 구현을 허용한다. 온라인 template-update 확인은 미완료이며 완료/Closed로 간주하지 않는다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
- 테스트(먼저): adopt-apply 신규 54(kind 추론 4 · 행 선택 14 — high/approved medium/low/veto/사람 수정값/ZFS 무효/proposedId 불일치/자리 밖/글롭 잔존/중복 자리 · ops 멱등·충돌 4 · 링크 목록 3 · 배송 목록 5 · 실 git 픽스처 24) · init +3(--plan 없음 exit 2 · dry-run 쓰기 0 · --apply) · adopt-map(file 자리 글롭 → 파일 하나).
- **OSS 실측 nodejs/TSC**(신규 shallow clone · scratchpad · 상류 쓰기 0): 415 문서 → high 396 · medium 13 · low 6. 사람 역할로 medium 7 승인(거버넌스 ARCH 4 · 전략 PHASE 2 · README→IDENTITY). dry-run 쓰기 0 → `--apply`: rename 402 · 링크 1(IDENTITY.md ← README.md) · 배송 100 · _GUIDE 24 · adapter.json · 앵커 adopt@6.0.0 · zfs-linter 통과 · work-close CLARIFY 0 · health 게이트 전부 통과 · 커밋 뒤 `git log --follow` 가 원 커밋(e1c5dd2) 도달 · 재실행 변경 0.
- **드러난 것 3**: ① 규칙의 file 자리 글롭(`IDENTITY*.md`)이 `to` 로 그대로 나갔다 → adopt-map 이 파일 하나로 내리고 적용기는 글롭 잔존 행을 거부. ② 행마다 `git mv` 는 Windows 에서 ≈1초/행 — 402 행 6분 → fs.rename + `git add --pathspec-from-file` 1회 = 9초(같은 인덱스 결과). ③ 적용 직후 health leakage FAIL 343 — 실콘텐츠 레포에서 누설 가드는 의미 반전(adapter.js 주석) → adapter.json 초안에 `private: true`.
- 한계: `template-update` dry-run 은 이 샌드박스에서 네트워크 불가('상류 조회 실패' exit 0, 크래시 0) — 온라인 1회 확인은 사람 몫. 미승인 medium 6·low 6 은 의도대로 목록만.
- **온라인 확인(2026-11-29)**: scratchpad 의 새 픽스처 레포(문서 3개)에 이 체크아웃에서 `--adopt … --apply` → 배송 155 · _GUIDE 24 · 앵커(출처 커밋 기록 · dirty 아님) · zfs-linter 통과. 그 레포에서 `template-update`(dry-run)가 상류 main 을 **실제로 조회**해 버전 줄 · 출처 판정 · 변경 파일 목록을 냈다 — "조회 실패"가 아니다. 성공 바의 남은 한 칸 충족.
  - 출처가 기능 브랜치 커밋이라 판정은 "이력이 갈라졌다"였고 `--apply` 는 보류됐다(exit 3 · 배송 파일 변화 0 — 바뀐 것은 앵커 파일의 확인 캐시 `lastCheck` 뿐이고 이는 dry-run 도 쓰는 설계다). [PRO-33] ③ 의 main 흐름이 실제 어답터 트리에서 돈 첫 실측이다. 정상 적용 경로(조상 → 적용 → 출처 갱신)와 `--seed <ref>` 는 여기서 돌리지 않았다.
  - 가드 없는 트리: 배송에 누설 가드 0([PRO-33] ④) · `health` 는 "해당 없음"(exit 0) · `ref-linter` 통과.
  - 범위: 픽스처는 문서 3개짜리다. 종전 TSC 규모(402 행) 실측은 2026-10-28 것이고 다시 돌리지 않았다.
