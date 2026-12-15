<!-- 방법론 자산 카드(leakage-guard METHODOLOGY 등재) — 이 템플릿이 실제로 배송하는 도구. -->
---
id: TOOL-41
title: run-journal (실행 일지 · 예상 시간)
kind: cli
impl: scripts/run-journal.js
status: Active
version: 1.0
---

# [TOOL-41] run-journal

## 용도
WO 별 소요 시간을 도구가 일지에 적고, 그 표본으로 예상 완료 시간을 범위로 낸다([PRO-35] ④).

일지는 `.union-stack/verification/raw/run-journal.md` 다(append-only · 도구만 쓴다 — 영수증과 같은 자리).
종료 행은 `work-close`([TOOL-23])가 닫힘 조건을 통과할 때 자동으로 붙는다. 시작 시각 = `--start` 로 찍은 행 > WO 를 처음 Active 로 만든 커밋 > 알 수 없음.

## 언제 쓰나
- 묶음 실행 중 WO 를 시작할 때 `--start`(선택 — 없으면 git 에서 추정한다).
- 묶음을 제안할 때 `--eta` — 중앙값~상위 사분위 범위를 낸다.

## 언제 쓰지 않나
- **손으로 행 쓰기·고치기** — raw 는 시스템만 쓴다. 틀린 행은 지우지 않고 새 행으로 바로잡는다.
- **약속으로 쓰기** — 예상 시간은 과거 표본의 범위다. 표본 5건 미만이면 "근거 부족"을 내고 **숫자를 내지 않는다**.
- 비용 정산 — 토큰은 전사가 있을 때만 적힌다(`--transcripts <dir>`).

## 호출
```bash
node scripts/run-journal.js --start WO-01a-1 [--bundle WF-00a]
node scripts/run-journal.js --end WO-01a-1 --result parked --note "규범 충돌 — 질문"   # 주차·실패는 직접 적는다
node scripts/run-journal.js --eta WO-01a-1,WO-01a-2    # 예상 완료 시간(분할은 병렬, 분할 안은 직렬)
node scripts/run-journal.js                            # 표본 요약
```
- 결과 어휘: `Verifying` · `Closed` · `parked`(질문을 남기고 주차) · `failed`. 알 수 없는 값은 `-` 로 남긴다(추정해 채우지 않는다).
- 작업 시간(전사의 유휴 5분 초과 구간 제외)이 있으면 그것을, 없으면 벽시계를 쓰고 그 사실을 표시한다. `work-close --no-journal` 로 자동 기록을 끈다.

## 한계
- 벽시계는 사람이 자리를 비운 시간을 포함한다. 전사가 없는 평면의 예상 시간은 넓게 나온다.
- 모델·강도가 섞인 표본을 구분하지 않고 합친다 — 설정을 바꾼 직후의 범위는 참고만 한다.
