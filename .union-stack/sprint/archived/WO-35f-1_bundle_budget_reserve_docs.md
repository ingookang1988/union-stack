<!-- [Wiki] 작업 지시. 상태 정본은 이 frontmatter `status:` 하나뿐이다([PRO-15]). scaffold 생성 — 선택 절(배경·설계·절차)은 필요할 때만 추가. -->
---
id: WO-35f-1
title: 가이드 · 도구 카드 · CHANGELOG · MIGRATION — [PRO-35]~[PRO-38] 문서 단계
status: Closed
parent: PRO-35
evidence: "작성 완료(2026-12-15 — 커밋 48455b2). rcpt:n/a — 문서 단계: 권한 가드 strict 통과 · tools-index 통과(160자 초과 0) · smell 린터 42장 통과 · ZFS 네이밍 통과 · AGENTS.md 5953→6248 tok(색인 4줄 +213 · 예산 문단 +83). 2026-12-15 사용자 채팅 판정으로 Closed"
closed_by: [.union-stack/verification/derived/state.md]
version: 1.0
---
# [WO-35f-1] 가이드 · 도구 카드 · CHANGELOG · MIGRATION — [PRO-35]~[PRO-38] 문서 단계

## 목표
[PRO-35]~[PRO-38] 의 문서 단계를 한 번에 낸다 — 구현이 가이드 없이 배송되지 않게 한다.
- 가이드 6곳: sprint(WO 예약 · 목표/경고 예산 · 실행 일지 · 묶음 절) · plan(완료 기록) · project(방향 인터뷰 — 어답터 절차) · analytics(회차 기록) · verification(실행 일지 · EVD) · proposals(예산 읽기).
- AGENTS.md 의 Context budget 문단 · 도구 카드 4장([TOOL-39]~[TOOL-42])과 기존 카드 보강 · `init` 안내 한 줄.
- CHANGELOG [Unreleased] · MIGRATION 업그레이드 절.

## 수용 기준
- 가이드의 명령·필드·기본값이 구현과 일치한다(도구를 실제로 돌려 대조).
- 새 카드의 색인 줄이 160자 이하다. 생성 뷰(도구 색인 · 배송 매니페스트)는 도구로 재생성한다.
- Schema 문서 편집은 승인 표기와 함께 커밋한다 — 권한 가드 strict 통과.
- 상류는 인터뷰를 진행하지 않는다 — 절차만 싣고 예시 정체성 문서는 그대로 둔다.

## 증거
- 닫을 때 frontmatter `evidence:` 에 값 또는 `none — 이유`(선언 검사가 있으면 `rcpt:<name>@<sha>`). 상위 축 흔적은 `closed_by:`.
