<!-- 방법론 자산 카드(leakage-guard METHODOLOGY 등재) — 이 템플릿이 실제로 배송하는 도구. -->
---
id: TOOL-39
title: direction-check (방향 확인)
kind: cli
impl: scripts/direction-check.js
status: Active
version: 1.0
---

# [TOOL-39] direction-check

## 용도
묶음을 고르기 전에 정체성·로드맵이 채워졌는지와 PLAN 의 PHASE 연결을 사실로 낸다([PRO-35] ⓪).

정체성 문서에 남은 예시 표식·TODO, 활성 PHASE 와 그 exit gate, 범위의 PLAN 이 어느 PHASE 에 이어지는지(무연결 목록)를 계산한다.
판정하지 않는다 — 묶음 문서에 적을 `direction:` 한 줄과 질문 목록을 낼 뿐이다.

## 언제 쓰나
- 실행 묶음([TOOL-40])을 제안하기 직전, `init` 직후.
- `health` 의 `direction` 행이 "미확인"일 때 무엇이 비었는지 볼 때.

## 언제 쓰지 않나
- **방향의 옳고 그름 판정** — 묶음이 그 gate 에 실제로 기여하는지는 사람이 확인한다.
- **빈 칸 채우기** — 채우는 절차는 프로젝트에서 하는 방향 인터뷰다(`project/_GUIDE`). 이 도구는 쓰지 않는다. 답은 `tier: draft` 문서로만 적는다([PRO-12]).
- **차단** — 미확인이어도 묶음은 `direction: "unconfirmed — <이유>"` 로 진행할 수 있다.

## 호출
```bash
node scripts/direction-check.js                          # 열린 PLAN 전부: 0(확인 가능) / 3(CLARIFY, 비차단)
node scripts/direction-check.js --scope PLAN-01a,PLAN-02   # 범위의 PLAN 만
node scripts/direction-check.js --json
```

## 한계
- 예시 표식·TODO 의 **존재**만 본다. 채워진 문장이 이 프로젝트의 것인지는 읽지 않는다.
- PHASE 연결은 계보와 선언 부모로만 잡는다. 본문에서 언급만 한 PHASE 는 연결이 아니다.
