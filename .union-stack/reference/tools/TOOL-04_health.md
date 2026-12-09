<!-- 방법론 자산 카드(leakage-guard METHODOLOGY 등재) — 이 템플릿이 실제로 배송하는 도구. -->
---
id: TOOL-04
title: Health 조견표 (게이트 + 구조 지표)
kind: script
impl: scripts/health.js
status: Active
version: 1.0
---

# [TOOL-04] Health 조견표

## 용도
전 게이트 상태(naming·history·leakage·크기·ref·context budget·잠금 노출)와 구조 지표(도메인 분포)를 한 번에 보고한다.
관측 4절(plane sync·lessons lifecycle·**effect surface**·tier distribution)은 전부 INFO — 판정·점수를 만들지 않는다([PRO-11] §4).
`effect surface`는 평면 밖 권한 allowlist(`.claude/settings*.json`)를 계수한다 — 비가역 외부 효과의 유일한 통제면이라 관측만 붙였다([ADR-23]).
`retro due` 절([PRO-25] ①)은 회고 지표 7(발행 증분·보관 부채·정체 WO·GC 가능 PLAN·평면 지연·증류 정체·원장 크기)을 싣고 하나라도 임계를 넘으면 **WARN**(= PRO 의 CLARIFY, 비차단)이다 — 에이전트는 HANDOFF §4 에 제안 한 줄만([TOOL-32]).
`receipts` 절([PRO-22] 단계 2)은 `adapter.json checks[]` 의 **차단 검사별 최신 영수증 포인터·나이**(INFO)다 — 영수증이 끊기면 꺼진 CI 가 여기서 보인다. 선언 부재는 무기입.
`upstream` 절([PRO-29] ①)은 어답터가 **명령을 기억하지 않아도** 상류 새 버전을 보인다(INFO 전용): `template-sync.json lastCheck` 캐시를 읽고, CLI 를 자기 레포에서 돌릴 때만 24h 만료 시 `template-update --refresh-cache` 를 1회(15s 상한). 출처 판정이 보류([PRO-33] ③)면 "업데이트 있음" 대신 **적용 보류**와 이유를 낸다.
`--root`·`--offline`·`gather()` 호출(census·대시보드)은 읽기 전용 — 쓰기·네트워크 0. 업데이트가 있으면 `--proposal` 제안문을 사람에게 보인다. 상류 자신은 "해당 없음".
`adopter census` 절([PRO-29] ②, 상류 자신만 · INFO): 마지막 census 회차 날짜·신규 이탈 수 — **7일 초과면 "회차 필요"**. 어답터에는 없다.
`decision sweep` 절([PRO-31] ⑥ · INFO 전용): `affects:` 를 선언한 결정 수와 그중 **미검토** 수 — 검토 기록(그 결정을 인용하는 `ANL-*`)이 없고 선언 대상이 아직 비종결인 결정. 선언이 없으면 "선언 무기입". 판정이 아니다 — 검토 표는 [TOOL-38].
`reservations` 절([PRO-32] ④ · INFO 전용): 예약(Reserved)된 PLAN 수 · 재검토일(`review_by`) 지남 · 조건(`start_when`) 미기입 · **착수 판단 후보**(조건에 적힌 대괄호 ID 가 전부 종결). 판정이 아니다 — 상태는 사람이 바꾼다. 같은 질문은 `work-close --table` 이 CLARIFY 로도 낸다.
"업데이트 있음"은 **실행 가능 항목**(자동 적용 · 안 본 review · ⚠ · 릴리스 뒤처짐)이 있을 때만 켜진다([WO-29a-4]) — 보존 포크·앵커 없음·HOLD·확인된 review 는 "실행할 것 없음(…)"의 숫자다.

## 언제 쓰나
- 세션 마무리·커밋 전 자기 점검, 하네스 구조 변경 직후.

## 언제 쓰지 않나
- 단일 게이트만 볼 때(각 린터를 직접 — 더 빠르고 exit 코드가 명확).

## 호출
```bash
node scripts/health.js
node scripts/health.js --root <어답터 레포 또는 팔 사본>
```
- `--root <dir>` 는 **그 레포를** 측정한다([PRO-27] ④). 누설 게이트는 그 레포에 `scripts/leakage-guard.js` 가 없으면 "해당 없음"([WO-29a-8]). `.union-stack` 이 없으면 REJECT "측정 대상 아님" — 플래그를 무시하고 상류 자신을 재던 결함(하류 실측, "0건 검사 = 통과" 클래스)의 수리. 어답터 로컬 설정은 INFO.
