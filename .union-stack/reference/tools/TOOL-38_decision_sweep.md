<!-- 방법론 자산 카드(leakage-guard METHODOLOGY 등재) — 이 템플릿이 실제로 배송하는 도구. -->
---
id: TOOL-38
title: decision-sweep (주요 결정의 소급 검토 표 — 영향 선언 · 계보 · 계약 · 역참조)
kind: cli
impl: scripts/decision-sweep.js
status: Active
version: 1.0
---

# [TOOL-38] decision-sweep

## 용도
결정이 건드리는 이전 문서를 표 한 장으로 모은다([PRO-31]).

피봇·아키텍처 결정이 **건드리는 이전 문서**를 표 한 장으로 모은다([PRO-31] ①②). 결정을 기록하는 경로와 문서를 종결하는 수단은 있었지만 둘을 잇는 절차가 없어, 결정 뒤에도 옛 문서가 현행처럼 읽혔다.
후보 = 결정의 `affects:` 선언 ∪ 각 대상의 영향권([TOOL-03] — 계보 자손 · 선언 자식 · 계약 소비자) ∪ 본문에서 대상의 대괄호 ID 를 인용하는 문서.
행마다 상태 · tier · 권한 성격(Schema / Wiki / append-only) · 후보가 된 경로를 채우고 **처분 칸은 비워서** 낸다.

## 언제 쓰나
- 전략 분기(HISTORY 등재)나 무효화를 동반하는 ADR·PRO 를 승인한 직후 — 선언을 쓰고 표를 만들어 사람에게 넘긴다.
- 선언을 쓰기 전 미리 보기 — `--affects` 로 초안을 줘서 영향 범위를 가늠한다.

## 언제 쓰지 않나
- **전술 결정** — 대부분의 ADR 은 `affects:` 를 선언하지 않는다. 선언이 없으면 표도 없다(CLARIFY).
- **문서 수정·상태 변경** — 이 도구는 읽기 전용이다. 유지 / 수정 / 무력화 / 보관은 사람이 처분 칸에 적고, 반영은 권한 tier 규칙대로 따로 한다([ADR-12] — 자동 일괄 수정 없음).
- **편집 직전의 잠금 확인** — 그건 [TOOL-03] 이다. 이 표는 잠금을 검사하지 않는다.
- 인용 행을 **의존의 증거**로 읽지 마라 — 언급일 뿐일 수 있다. 후보이지 판정이 아니다.

## 호출
```bash
node scripts/decision-sweep.js ADR-70                              # 원장 메타 행의 선언으로 표 출력
node scripts/decision-sweep.js PRO-40 --all                        # 역참조를 평면 전체로(기본은 Schema · lessons)
node scripts/decision-sweep.js ADR-70 --affects "PLAN-01a, ARCH-02" # 선언 전 초안으로 미리 보기
node scripts/decision-sweep.js ADR-70 --out sweep.md               # 표를 파일로(유일한 쓰기) · --json 은 기계 판독
```
- 선언 위치: 원장은 `blocks:` 와 같은 메타 행 — `  - [ADR-N] affects: "PLAN-01a, ARCH-02"`(N = 그 결정의 번호). 제안은 frontmatter `affects: [PLAN-01a, ARCH-02]`. 펜스·인라인 코드 안은 무시한다.
- 종료 코드: 0 PASS · 3 CLARIFY(선언 0건 · 선언 대상이 색인에 없음) — 차단하지 않는다.
- **빈 처분 칸은 유지가 아니라 미결**이다. append-only 문서(회의·분석·원장)는 유지 / 무력화만 가능하고 파일은 고치지 않는다.
- 한 문서가 여러 경로로 잡히면 강한 경로 하나로 낸다(선언 > 계보 > 계약 > 인용).
- 판정 뒤 무력화 기록: 수정 가능한 문서는 frontmatter `status: Superseded` · `superseded_by:`. **append-only 문서는 원장 메타 행** `  - [ADR-N] supersedes: "MTG-01a, ANL-02"` — 색인이 파생하고 파일은 무수정. 이 행에 수정 가능한 문서를 적으면 표시가 안 붙으므로 CLARIFY 로 알린다.

## 한계
- 계보는 [TOOL-03] 의 정의(같은 루만 번호 = 같은 계보)를 그대로 쓴다. 도메인마다 번호를 따로 매기는 평면에서는 무관한 문서가 "계보"로 잡힌다 — 처분 칸에서 유지로 거른다.
- ZFS ID 가 없는 문서(HANDOFF · 가이드 · README)와, 선언 대상의 **자손**을 인용하는 문서는 보지 않는다.
