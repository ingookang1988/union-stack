<!-- 방법론 자산 카드(leakage-guard METHODOLOGY 등재) — 이 템플릿이 실제로 배송하는 도구. -->
---
id: TOOL-40
title: run-bundle (실행 묶음 — 후보 · 리뷰 표 · 회차 기록)
kind: cli
impl: scripts/run-bundle.js
status: Active
version: 1.0
---

# [TOOL-40] run-bundle

## 용도
여러 PLAN 의 WO 를 묶어 돌릴 후보·제외 사유·순서·예상 시간과, 끝난 뒤의 리뷰 표·회차 기록 초안을 낸다([PRO-35]).

후보 = 범위 안의 열린(Draft·Active) WO. 예약 · 예약된 상위 문서 아래 · 판정 대기(Verifying) · Verifying 잠금 · 계보 전거 0건 · 발행 계약 미충족은 **사유와 함께** 뺀다.
포함 WO 는 계보 뿌리로 분할하고(한 분할 = 한 서브에이전트), 부모 먼저 단계를 매기고, 실행 일지([TOOL-41])로 예상 시간을 붙인다.

## 언제 쓰나
- 관련 PLAN 여러 개의 WO 를 장시간 한 번에 돌리려 할 때 — 후보를 보고 `scaffold WF`([TOOL-36])로 묶음 문서를 만든다.
- 묶음 실행이 끝났을 때 — `--review` 표를 리뷰어에게, 판정 뒤 `--record --write`.

## 언제 쓰지 않나
- **실행 시작** — 에이전트는 제안하고 사람이 시작한다. 묶음의 Draft → Active 는 사람의 승인(`approved_by`)이다.
- **판정** — 리뷰 표의 권고 칸은 실행한 쪽이 아닌 리뷰어가, 사람 판정 칸은 사람이 채운다. 자동 Closed 없음([ADR-12]).
- **스케줄링** — 훅·상시 서버로 돌리지 않는다([ADR-08] · [ADR-54]). 묶음은 문서 상태다.
- WO 한두 건 — 묶음 문서가 일보다 크다. 그냥 WO 로 한다.

## 호출
```bash
node scripts/run-bundle.js --scope PLAN-01a,PLAN-02   # 후보(읽기 전용): 0 / 3(포함 0건 · 겹침 · 범위 초과 — 비차단)
node scripts/run-bundle.js --check [WF-00a]           # 묶음 문서 발행 검사(범위 · 방향 · 정지 조건 · 승인 범위 · 승인)
node scripts/run-bundle.js --review WF-00a            # 실행 후 리뷰 표(판정 칸은 비어 있다)
node scripts/run-bundle.js --record WF-00a --write    # 회차 기록 초안 → plan/analytics/ANL-00<x>_run_<날짜>.md
```
- `--scope` 를 비우면 종결되지 않은 PLAN 전부. PLAN 이 없는 평면은 열린 WO 의 부모가 범위가 된다. 형식상 상한은 10개 — 첫 회차는 PLAN 2~3개 · WO 10건 안팎을 권한다.
- 회차 기록의 **승인 WO 당 비용** = 실패·주차한 시도까지 포함한 총량 ÷ Closed 로 판정된 건수. `health` 의 `run bundles` 행은 **같은 모델·강도인 직전 회차**와만 비교한다.
- 회차 글자는 회고 기록([TOOL-32])과 같은 열을 쓴다. MCP: `bundle_candidates`.

## 한계
- 구조와 상태만 본다. 순서가 최선인지, WO 내용이 옳은지는 판정하지 않는다.
- 같은 부모 아래 포함 WO 가 여럿이면 앞의 것이 Verifying 이 되는 순간 그 부모의 편집이 잠긴다 — 도구는 건수만 알린다(잠금 규칙은 그대로다).
- 토큰·작업 시간은 전사가 있어야 잰다. 없으면 "알 수 없음"으로 적고 통과로 쓰지 않는다.
