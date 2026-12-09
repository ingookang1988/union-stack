<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-33c-2
title: 보류 판정을 안내 표면에도 — health upstream · 제안문 · 확인 캐시 — [PRO-33] ③ 잔여
status: Active
parent: PRO-33
evidence: "구현 완료(2026-12-10, 테스트 먼저 — 14건 실패 확인). rcpt:n/a — 로컬 실행: template-update.test 182(+18) · health.test 104(+4). 이식한 레포의 사본에서 상류 실조회로 전후 확인"
closed_by: [.union-stack/verification/derived/state.md, .union-stack/reference/tools/TOOL-21_template_update.md]
version: 1.0
---
# [WO-33c-2] 보류 판정을 안내 표면에도 — health upstream · 제안문 · 확인 캐시 — [PRO-33] ③ 잔여

## 목표
[WO-33c-1] 이 범위 밖으로 남긴 것: `--apply` 는 출처 판정으로 보류하는데, 사람이 먼저 보는 health `upstream` 과 `--proposal` 은 판정을 몰라 "자동 적용 43건 · 승인하면 --apply"라고 권했다. 같은 판정을 안내 표면에도 싣는다.

## 수용 기준
- 보류 4종(다운그레이드 · 갈라짐 · 출처 커밋 없음 · 조회 실패)에서 확인 캐시의 자동 적용은 0, `updates` 는 거짓이고 `hold`(종류 · 이유 · 막힌 건수)가 남는다. 상류 릴리스가 더 높으면 `updates` 는 참이다.
- health 는 보류를 "업데이트 있음"으로도 "최신"으로도 쓰지 않는다 — 조용히 건너뛰면 "업데이트 없음"으로 읽힌다([PRO-33] §4).
- 제안문은 보류와 이유를 맨 위에 내고, 그냥 `--apply` 를 승인안으로 내밀지 않으며, 푸는 길을 안내한다. 출처 미상·dirty 경고도 싣는다.
- 출처가 바뀌면(`--seed <ref>` · 적용) 옛 출처로 낸 보류 캐시를 버린다.
- 정상 갱신(조상)의 캐시와 제안문은 종전과 같다.

## 증거
- 수정 전 재현(이식한 레포의 사본, 상류 실조회): health "업데이트 있음 — 자동 적용 43" · 제안문 "승인하면 --apply" · 그러나 `--apply` 는 "적용 보류, 파일 변경 0".
- 구현: `template-update.js`(`checkSummary` · `renderProposal` 의 `prov`, 캐시용 판정은 `--allow-downgrade` 를 무시, 보고서 문구 2곳) · `health.js`(`upstream` 의 보류 행). handoff-linter 는 `updates` 를 읽으므로 코드 변경 없이 보류에서 침묵한다.
- 수정 후 같은 사본: health "적용 보류 — 이력이 갈라졌다" · 제안문 "업데이트 보류" + 푸는 길 · `--seed <ref>` 뒤 보류 캐시 없음.
- **동작 변화**: `--refresh-cache` · `--proposal` · `--ack-review` 는 보류에서도 종료 코드 3(사람이 볼 일)이다.
- **한계**: main 흐름에 끼운 부분은 여전히 자동 테스트가 없다([WO-33c-1] 과 같다) — 위 사본 실행으로만 확인했다. 이 판을 받기 전의 캐시에는 `hold` 가 없어 만료(24h)까지 종전 문구가 남는다.
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
