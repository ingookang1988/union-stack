<!-- 방법론 자산 카드(leakage-guard METHODOLOGY 등재) — 이 템플릿이 실제로 배송하는 도구. -->
---
id: TOOL-02
title: Upward Fetching (작업 진입 의례 자동화)
kind: script
impl: scripts/upward-fetch.js
status: Active
version: 1.0
---

# [TOOL-02] Upward Fetching

## 용도
작업 ID의 부모 계보 맥락(PLAN·FLOW·CON·ARCH·MTG) + 같은 계보 LSN(사전경고)을 수집한다.

## 언제 쓰나
- 코드 작성 **전**, `WO-*`/`PLAN-*` ID를 받은 모든 작업 진입 시(AGENTS.md 의례 1~3단계 자동화).

## 언제 쓰지 않나
- ID가 아직 없는 자유 탐색(→ `spike/`). ID를 억지로 만들지 말 것.

## 호출
```bash
node scripts/upward-fetch.js WO-01a1-2
node scripts/upward-fetch.js WO-01a1-2 --sections                 # + 부모 문서의 계약 절 발췌([PRO-28] ③)
node scripts/upward-fetch.js WO-01a1-2 --sections "채택안,성공 바"  # + 지정 절(정규화 뒤 접두 일치)
```
- **부분 인출 `--sections`**([PRO-28] ③, `scripts/section-fetch.js`): 맥락·LSN 문서를 H2 로 갈라 **계약 절**(adapter.json `sections` 로 해소되는 목표·수용 기준·증거)
  과 지정 이름만 본문으로 주입하고, 나머지는 `(생략 N절 · ~M tok: 헤딩(~tok) …)` 한 줄 — 다음 인출의 좌표(목차)다. 절 경계 없는 문서는 머리 1,500 tok 까지. 문장은
  만들지 않는다([ADR-12]). 플래그 없으면 출력 불변. MCP `upward_fetch(id, sections=true, extra="…")` 는 `excerpts` 로 같은 것을 낸다.
같은 로직: 슬래시 커맨드 `/upward-fetch`, MCP `upward_fetch`, UserPromptSubmit 훅(자동 주입).
- 조상 = **ID 산술 ∪ frontmatter 부모**(`parent:`·`plan:`, 도메인 무관 — PRO·우산 WO·중간 PLAN 도 루트)([PRO-27] ③). 선언 부모는 `← frontmatter 부모` 로 표시되고 그 조상까지 폐포로 따라간다. `adapter.json lineage.arithmeticFrom` 아래 구간은 산술을 끄고 선언 부모만 본다.
- 계보 맥락이 **0건이면 `(없음)` 통과가 아니라 CLARIFY(exit 3)** — 기획 없는 진입인지, 부모를 frontmatter 에 선언해야 하는지 묻는다. 차단 아님.
- `up:` 접두 ID(상류 참조, `up:PRO-27`)는 로컬 색인에서 해소하지 않고 외부 참조 INFO 로 끝낸다([PRO-27] ①).
- **무력화 문서는 빼지 않고 표시한다**([PRO-31] ④): 맥락·LSN 행 뒤에 `⚠ superseded by [결정 ID]` 가 붙으면 그 문서는 효력이 없다 — 경위 참고용이고 현행 요구로 구현하지 않는다. `--json`·MCP `upward_fetch` 는 행마다 `superseded`·`supersededBy` 를 낸다. append-only 문서(회의·분석)의 표시는 원장 메타 행 `supersedes:` 에서 파생한다(파일 무수정).
- **예약된 조상 PLAN 도 빼지 않고 표시한다**([PRO-32] ④): 행 뒤에 `⏸ reserved — start_when: …` 이 붙으면 그 기획은 합의됐지만 **착수 조건이 아직 안 됐다** — 그 아래 작업을 시작하기 전에 조건이 충족됐는지 사람에게 확인한다. `--json`·MCP `upward_fetch` 는 행마다 `reserved`·`startWhen`·`reviewBy` 를 낸다.
