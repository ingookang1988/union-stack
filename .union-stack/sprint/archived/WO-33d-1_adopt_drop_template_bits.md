<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-33d-1
title: adopt 배송에서 템플릿 전용 파일 제외 — [PRO-33] ④ 단계 d
status: Closed
parent: PRO-33
evidence: "구현 완료(2026-11-29, 테스트 먼저 — 실패 확인). rcpt:n/a — 로컬 실행: adopt-apply.test 68(+2) · 전체 스위트 56 중 54(실패 2 = 누설·ref — 미커밋 ref/·spike 탓, 기존). 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-33d-1] adopt 배송에서 템플릿 전용 파일 제외 — [PRO-33] ④ 단계 d

## 목표
[PRO-33] ④: 공개 템플릿을 지키는 도구(누설 가드 · 그 테스트 등)가 adopt 로 실콘텐츠 레포에 가지 않는다. 집합은 `init --drop-template-bits` 와 같다(§8 판정 ④).

## 수용 기준
- adopt 의 배송 목록에 `init` 의 템플릿 전용 집합이 하나도 없다.
- 집합을 따로 적지 않고 `init` 의 것을 쓴다 — `template-update` 가 재추가하지 않는 집합과 같다.
- 그 밖의 배송 파일은 그대로다.

## 증거
- 수정 전 실패 확인: "배송: 템플릿 전용 파일 0" 1건 실패(67 통과).
- 구현: `adopt-apply.js` 의 `deliveryList` 가 `init` 의 `TEMPLATE_BITS` 를 뺀다. 실제로 빠지는 것은 스크립트 3개(누설 가드 · 그 테스트 · `zfs_index.test.js`)다. 워크플로 1개는 종전에도 검토 범주라 배송되지 않았다.
- 배송되는 스크립트 중 누설 가드를 부르는 곳은 `health` 와 `ref-linter` 둘이고, 둘 다 없을 때를 이미 처리한다(코드 확인 — 가드 없는 트리에서 실행해 보지는 않았다).
- **한계**: 배송 목록만 단언했다. 실제 대상 레포에 `--apply` 해서 끝까지 돌려 보지 않았다. 이미 이식한 어답터의 가드 파일은 지우지 않는다 — 안내는 단계 e(MIGRATION).
