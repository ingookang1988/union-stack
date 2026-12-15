<!-- 방법론 자산 카드(leakage-guard METHODOLOGY 등재) — 이 템플릿이 실제로 배송하는 도구. -->
---
id: TOOL-42
title: plan-close (PLAN 종료 점검 · 완료 기록)
kind: cli
impl: scripts/plan-close.js
status: Active
version: 1.0
---

# [TOOL-42] plan-close

## 용도
자식 WO 가 전부 종결된 PLAN 을 완료 기록 후보로 내고, 짝 기록(EVD)의 빈 칸·낡음을 묻는다([PRO-38]).

WO 는 종료 의례([TOOL-23])가 있고 PLAN 은 GC 규칙뿐이었다. 완료 기록은 약속(PLAN)과 결과를 같은 계보 ID 로 짝짓는다 — `PLAN-01a` ↔ `verification/derived/EVD-01a_<slug>.md`.
짝의 단위는 WO 를 직접 자식으로 가진 PLAN 이다. 예약된 자식이 있으면 후보가 아니다(할 일이 남았다).

## 언제 쓰나
- `work-close` 가 "완료 기록 후보" 한 줄을 냈을 때 · 묶음 리뷰 때 · 회고의 PLAN GC(4행) 전에.
- 기록을 쓰기 전 `--draft` 로 뼈대를 본다. 파일은 `scaffold EVD --parent PLAN-01a --write`([TOOL-36])가 만든다.

## 언제 쓰지 않나
- **상태 변경** — 읽기 전용이다. PLAN 의 Verifying·Crystallized 전이와 `result:` 판정은 사람이 한다([ADR-12]).
- **종결 차단** — 기록이 없어도 종결·GC 는 된다. 없다는 사실이 CLARIFY 로 보일 뿐이다.
- **PLAN 본문 수정** — 결과는 기록에 적는다. PLAN 은 Schema 다.
- PLAN 이 아닌 부모(PRO 등)의 계보 — 범위 밖이다(제안의 결과는 결정 로그와 CHANGELOG 가 맡는다).

## 호출
```bash
node scripts/plan-close.js                  # 전 PLAN 점검: 0 / 3(후보·질문 — 비차단)
node scripts/plan-close.js PLAN-01a         # 한 PLAN
node scripts/plan-close.js --draft PLAN-01a # 완료 기록 뼈대(stdout) — 하위 작업 표 · 시간 · 목표 항목의 빈 판정 칸
```
- 결과 어휘: `met` · `partial` · `not-met` · `superseded`(무력화된 PLAN 은 이 한 줄로 족하다).
- 질문: `record-candidate` · `no-record` · `no-result` · `bad-result` · `empty-promise` · `stale-count` · `state-mismatch` · `closed-with-open` · `record-open`.
- Upward Fetching([TOOL-02])이 같은 계보의 EVD 를 "완료 기록" 절로 함께 싣는다. `health` 의 `plan close` 행(INFO) · MCP `plan_close`.

## 한계
- 약속 항목은 PLAN 의 목표·요구·수용 기준 절의 목록에서 옮긴다. 산문으로만 쓴 PLAN 은 빈 행 하나가 나온다.
- 판정이 옳은지, 근거가 그것을 증명하는지는 보지 않는다. 전 항목이 "충족"뿐인 기록이 이어지면 형식이 의례가 된 것이다.
