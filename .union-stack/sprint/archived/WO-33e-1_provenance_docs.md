<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-33e-1
title: MIGRATION · 카드 — 이식 출처와 템플릿 전용 파일 안내 — [PRO-33] 단계 e
status: Closed
parent: PRO-33
evidence: "none — 문서 작업(2026-11-29). 로컬 실행: 린트 · 누설 가드 · HANDOFF 린터 통과. 2026-11-29 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-33e-1] MIGRATION · 카드 — 이식 출처와 템플릿 전용 파일 안내 — [PRO-33] 단계 e

## 목표
[PRO-33] 단계 e: a~d 의 동작 변화를 어답터가 읽는 문서에 적는다 — 이미 이식한 레포가 무엇을 한 번 해야 하는지.

## 수용 기준
- MIGRATION 에 절 하나: 출처 없는 옛 앵커의 `--seed <ref>` · 보류의 뜻과 푸는 법 · 더러운 출처 거부 · 템플릿 전용 파일.
- [TOOL-06] 에 ④(배송 제외). [TOOL-21] · CHANGELOG 는 a~d 에서 이미 적었다 — 빠진 것만 확인.

## 증거
- MIGRATION "PRO-33 — record where your copy came from" 절 추가. [TOOL-06] 한 줄 추가.
- 확인: [TOOL-21] 에 출처 판정 · `--allow-downgrade` · `--seed <ref>` 가 있고, CHANGELOG `[Unreleased]` 에 a~d 항목이 있다.
- **한계**: MIGRATION 의 "가드 파일을 지워도 된다"는 코드 확인에 근거한다(`health` · `ref-linter` 가 없을 때를 처리). 가드 없는 트리에서 실행해 보지 않았다.
