---
id: PRO-30c
title: Profile 협업 선호 확장과 공통 정본 상세안
status: Approved
decided_by: human-maintainer (chat approval, 2026-11-03)
reason: "CON-30c와 PRO-30c 상세안 승인 및 WO-30d-1 구현 요청. 실제 사용자 값 작성은 포함하지 않음."
parent: PRO-30
sources: [MTG-30b, CON-30c]
injects: "+336 tok — D 실측: AGENTS 197(문구121+색인76) + 가공 소비 요약139; 실제 사용자 설정은 미생성"
version: 0.1
---
# [PRO-30c] Profile 상세 규칙 개정안

## 1. 결정 요청과 효력
2026-11-03 사용자 승인([ADR-59])으로 [WO-30d-1]에서 적용했다. Schema draft tier는 에이전트가 승격하지 않는다. 아래 제안 문구는 승인 당시 검토안이다.
[PRO-30]의 C 산출물로 [CON-30c]를 제안한다. 기존 승인은 경계·작업 진행에 관한 것이며, 이 상세안은 별도 검토 대상이다. 승인 전 현행 Profile 규범과 AGENTS는 바꾸지 않는다. 상세안 승인 뒤 [WO-30d-1]에서 구현하며 실제 사용자 값의 작성은 별도 명시된 범위만 다룬다.

## 2. 현행 → 제안
| 현행 | 개정안 | 적용할 표면 |
|---|---|---|
| [PRO-03]: 통신·페르소나 선호만 | 사용자가 확인한 협업 기대 행동까지 확장. 프로젝트 규범·권한은 기존 축에 유지 | profile 가이드 What goes in/out |
| user ⊂ team ⊂ org 표현 | user 필수 선택, team/org 독립 선택; 없는 관계 생성 금지 | human 가이드 관계·활성 선택 |
| user > team > org 객체 병합 | 기존 통신 병합 유지; 협업은 레코드 단위·범위별 예외·확인 상태 적용 | profile Cascade |
| [ADR-11]: 환경/교차 레포 정보는 플랫폼 사적 기억 | 사용자가 확인한 공통 협업 선호에 한해 상류 비공개 Profile 정본 허용 | AGENTS 기록 라우팅 + profile 가이드 |
| 활성 user/agent를 읽음 | 명시 로컬 연결에서 읽고, 미확인/철회/근거 불명 항목 제외 | AGENTS bootstrap 단계 2 |

[ADR-11]의 환경 사실·머신 설정·일반 교차 레포 기억은 기존 경계를 유지한다. 과거 ADR·[PRO-03]은 재작성하지 않고 승인 시 새 원장 항목으로 대체 범위를 연결한다. [ADR-12] 자동 증류·승격 및 [ADR-54] 상시 서버 금지는 유지한다. 새 pillar·도메인·조직 필수 계층은 만들지 않는다.

## 3. 적용 예정 문구 (검토용 diff)
profile 가이드의 descriptive-only 문장을 다음으로 대체하고 상세 해석은 [CON-30c]의 내용을 가이드에 필요한 만큼 반영한다:
> 통신 선호와 사용자가 확인한 협업 기대 행동을 기록한다. 결정 원본은 해당 프로젝트에 두고 Profile은 행동·범위·근거·확인 상태를 연결한다. 추론 후보·철회 항목은 행동 지침에 포함하지 않는다. Profile은 프로젝트 규범·계약·권한을 변경하지 않는다.

AGENTS bootstrap 단계 2 끝에 추가할 문구:
<!-- profile-bootstrap-proposed:begin -->
공통 Profile은 비공개 active.local.json의 명시적 user 연결로 읽는다. 확인된 현재 범위만 적용하고, 후보·철회·근거 미확인은 제외한다. 접근 실패는 밝히되 무관한 작업은 계속한다. 상세 절차는 profile 가이드를 따른다.
<!-- profile-bootstrap-proposed:end -->

AGENTS 기록 라우팅의 환경 사실 행 다음에 추가할 문구:
<!-- profile-routing-proposed:begin -->
- 사용자 확인을 받은 공통 협업 선호 → 비공개 Profile 정본. 결정 원본은 원래 프로젝트에 남기고 프로젝트 키+ID로 연결한다. 일반 환경 기억은 기존 플랫폼 사적 기억 경계를 유지한다.
<!-- profile-routing-proposed:end -->

## 4. 주입량 검토
현재 현행 문구 변경 0, 활성 실프로필 0. 아래는 비용 추정을 위한 가공 요약이며 실제 사용자 선호가 아니다.
<!-- profile-summary-example:begin -->
활성 사용자: usr-example. 언어: 한국어, 존댓말. 프로젝트: project-example-a. 확인된 선호: 검토 결론을 먼저 제시한다. 범위: review. 근거: project-example-a / MTG-01 / 결정-2. 후보·철회는 미적용.
<!-- profile-summary-example:end -->

측정치는 기존 context-budget.estimateTokens로 산정하여 아래에 기록한다. 이 요약은 크기 예시이며 [CON-30c] §3의 candidate를 confirmed로 승격하는 데이터가 아니다. D는 실제 출력과 기존 user/agent 합계를 측정하며 profile 800/총 4000 상한을 늘리지 않는다.
- 2026-11-03 측정: bootstrap 추가 65 + routing 추가 56 = AGENTS **+121 tok**. 현행 5,925 → 적용 예상 6,046 tok. 기존 AGENTS 예산 판단 미결은 유지하며 이 수치를 예산 승인으로 해석하지 않는다.
- 가공 요약 **57 tok**; 기존 user_example + agent_example **345 tok**와 단순 합산 시 **402 tok**. team/org·실제 근거 포인터 포함 측정은 D에서 수행한다. 실제 사용자 프로필 부재를 345 tok의 실제 기준선이라고 주장하지 않는다.

## 5. 승인 단위와 후속
구현 결과: [TOOL-37]의 구조 검사와 호출자의 의미·규범 검토를 구분했다. 가공 실제 소비 요약 139 tok(예산 800), AGENTS 6,122 tok(기준 5,925 대비 +197; 제안 문구 121 + 도구 색인 76). 실제 사용자 값은 생성하지 않았다. D 검증 결과는 [WO-30d-1]에 기록하며 다음 설계는 [WO-30e-1]이다.
검토 대상은 [CON-30c] 전체와 위 규범 개정 diff다. 특히 명시 user 선택, 선택 소속의 관계 확인, 공통/프로젝트 예외, 확인 근거 접근 실패 시 해당 선호 제외를 함께 검토한다. 승인되면 C를 닫고 D 구현에 진입한다. Schema tier 승격은 사람 몫이며 draft 파일을 에이전트가 ratified로 바꾸지 않는다.
