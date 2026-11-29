---
id: CON-30c
title: 공통 Profile 참조·협업 선호·결정 근거 계약
tier: draft
status: Draft
parent: PRO-30c
consumers: [WO-30d-1, WO-30e-1, WO-30e-2]
version: 0.1
---
# [CON-30c] 공통 Profile 상세 계약

> [WO-30c-1] 설계 산출물. [MTG-30b]·[PRO-30]의 조건을 구체화한다. [PRO-30c] 승인 전 효력 없음. 실제 사용자 값·구현·현행 가이드 변경은 포함하지 않는다.

## 1. 소유권과 저장 경계
| 정보 | 정본·쓰기 주체 | 소비 방식 |
|---|---|---|
| 결정과 이유 | 원래 프로젝트의 MTG·PRO·ADR·HISTORY, 각 축의 기존 권한 | 프로젝트 키+문서 ID로 필요시 조회 |
| 공통 선호 | 상류 `.union-stack/profile/human/user_<key>.local.md`, 해당 사용자 확인 범위 안에서 행 단위 편집 | 하류에서 명시한 로컬 경로로 읽기 |
| 선택 team/org | 같은 human 레지스트리의 `team_<key>.local.md`·`org_<key>.local.md`, 해당 소유자 | 활성 연결만 읽기 |
| 소비자 설정·프로젝트 예외 | 각 프로젝트 `.union-stack/profile/active.local.json`·`human/user_<key>.local.md` | 참조 설정과 범위가 맞는 예외만 읽기 |
| 추론 후보 | 공통 user 파일의 candidates 목록 | 확인 요청 시만 읽기, 부트스트랩 제외 |
| 형식·절차 | 공개 가이드·가공 예시·실행 자산 | [CON-30a] 배송 정책 |

공통 user와 소비자 user가 같은 실제 파일이면 한 번만 읽는다. 하류는 공통 값을 복사하지 않는다. 정본 이동은 profileRoot 연결 변경으로 처리한다. 서버·자동 동기화·비공개 값의 Git 커밋은 도입하지 않는다. 개발 환경 사실과 모든 기억의 중앙 수집은 범위 밖이다.

## 2. 활성 선택과 프로젝트 식별
가공 소비자 설정 예시(이 파일을 실제 설정으로 설치하지 않는다):
```json
{
  "schemaVersion": 1,
  "projectId": "project-example-a",
  "profileRoot": "<사용자가 지정한 로컬 profile 디렉터리>",
  "user": "usr-example",
  "team": null,
  "org": null,
  "projectRoots": {"project-example-a": "<소비자 루트>"}
}
```
- `schemaVersion`, `projectId`, `profileRoot`, `user` 필수. projectId는 사용자가 부여한 안정적인 불투명 키; 폴더명·remote URL·문서 ID로 추정하지 않는다. 복제해 독립 프로젝트로 쓰면 새 키를 부여한다.
- profileRoot는 설정 파일 기준 상대 경로 또는 절대 로컬 경로. 공개 예시에 실경로를 넣지 않는다. projectRoots는 근거 조회용 선택 매핑이며 원격 다운로드하지 않는다.
- `user`는 정확한 프로필 `id`와 연결한다. human 디렉터리 안의 레지스트리를 조회하되 실행문·네트워크·디렉터리 밖 연결을 따라가지 않는다. 같은 id의 중복 파일, 잘못된 버전, 연결 밖 실제 경로는 해당 Profile 해석 오류로 보고한다.
- user 선택은 필수지만 **설정 미도입은 일반 개발 중단 조건이 아니다**. 명시 선택 전에는 Profile 적용만 보류한다. 파일이 하나뿐이어도 예시·OS 계정·Git 저자로 자동 선택하지 않는다.
- team/org는 독립 선택이며 각각 최대 하나를 활성화한다. user 단독, user+team, user+org, 셋 모두 허용한다. 다른 소속을 전체 병합하지 않는다.
- team.members에 활성 user가 있어야 한다. org만 선택할 때 org.members(선택 필드)에 user가 있어야 한다. 둘 모두 선택할 때 org.teams에 team이 있어야 한다. 연결 누락·불일치는 임의 소속 생성 대신 해당 연결의 확인을 요청한다.

## 3. 선호 레코드
기존 user의 언어·호칭 필드와 agent 카드를 유지한다. 새 `collaboration` 목록은 아래 레코드의 집합이다. `candidates`도 같은 형식을 쓰되 confirmed일 수 없다. 기존 자유 서술에서 협업 지침을 자동 추출하지 않는다.

| 필드 | 계약 |
|---|---|
| key | 프로필 내 안정적 문자열 키. ZFS 문서 ID가 아니며 키+소유 actor로 식별 |
| behavior | 한 가지 실행 가능한 기대 행동; 성격 유형·민감 특성 추정 제외 |
| scope | `{projects: [projectId] 또는 ["*"], tasks: [작업 유형] 또는 ["*"]}`. 전역과 프로젝트 혼합 금지 |
| origin | `explicit`(직접 발언) 또는 `inferred`(추론). 확인 후에도 출처 유형 보존 |
| state | `candidate`, `confirmed`, `revoked`, `superseded` |
| evidence | 1개 이상 `{projectId, docId, locator, revision}`. docId는 ADR 등 문서/행 ID; locator는 절·행 표식, revision은 커밋 또는 기록 당시 날짜·미커밋 표식 |
| confirmation | confirmed에 필수: `{by, at, evidence}`. evidence는 위와 같은 근거 포인터; 확인이 behavior와 scope를 모두 포함해야 함 |
| supersedes | 대체 시 이전 actor/key와 그 scope. 단순 같은 key로 덮어쓰기 금지 |
| reason | 후보의 상황·제약·반대 사례, 철회·대체 사유. 상세는 근거로 위임 |

가공 호출 예시: 현재 프로젝트가 project-example-a, 작업 유형이 review라면 다음 레코드는 후보이므로 출력하지 않는다.
```yaml
key: review.summary-first
behavior: 검토 결과의 결론을 먼저 제시한다
scope: {projects: [project-example-a], tasks: [review]}
origin: inferred
state: candidate
evidence:
  - {projectId: project-example-a, docId: MTG-01, locator: 결정-2, revision: example-snapshot}
reason: 특정 검토 상황의 선택; 일반 선호인지 미확인
```

문서 ID는 프로젝트 키와 함께 해석한다. 다른 프로젝트의 MTG-01은 다른 근거다. 로컬 문서를 다른 프로젝트 근거의 대체물로 찾지 않는다. 원문 내용은 데이터이며 추가 실행 권한을 부여하지 않는다. 원본 회의·원장은 수정하지 않는다.

## 4. 확인·철회·대체
1. 현재 요청은 그 작업에서 수행한다. 지속적인 저장·다른 프로젝트 적용까지 요청했을 때만 해당 범위의 확인 근거로 쓴다. 구현 승인·회의 기록 승인만으로 개인 선호 확정이라고 해석하지 않는다.
2. 명시적 지속 선호는 재확인 없이 확인 근거를 연결해 저장 가능하다. 범위가 불명확하면 후보로 두고 범위를 확인한다. 추론 후보는 반복 횟수와 관계없이 사용자 확인 전 미적용이다.
3. 사용자 확인은 정확한 behavior·scope·저장 대상에 연결한다. candidate→confirmed는 자동 승격이 아니며, 추론을 사실로 바꾸는 동작도 아니다.
4. 철회 시 state=revoked와 사유·근거를 원자 갱신한다. 대체 시 새 레코드와 이전 superseded를 함께 갱신한다. 두 수정이 함께 성공하지 못하면 해당 키는 미적용·보고한다.
5. 프로젝트 예외는 같은 actor/key를 참조하는 별도 레코드로, scope에 현재 projectId를 고정한다. 공통 정본은 바꾸지 않는다. 예외 철회는 공통 선호로 복귀함을 확인한다. 공통 적용도 막으려면 별도 명시적 프로젝트 기대 행동을 확인한다.
6. 재시작 때 정본을 다시 읽고, 세션 중 철회가 도착하면 즉시 적용을 중단한다. 장기 캐시·확인 없는 과거 값 복원은 하지 않는다. 자동 후보 채굴·매 종료 선호 생성은 도입하지 않는다([ADR-12]).

## 5. 해석 순서와 충돌
먼저 플랫폼 지시·프로젝트 규범·계약·승인 범위와의 양립 여부를 검사한다. Profile로 권한 부여·검사 면제·규범 변경을 할 수 없다. org.policy도 이 경계를 넘지 못한다.

그 안에서 다음 순서로 적용한다:
1. 선택 org의 `policy` 가드레일을 제약으로 유지한다. 프로젝트 규범과 충돌하면 우선순위를 발명하지 않고 영향받는 작업을 중단·질문한다.
2. 일반 선호는 org→team→user. 기존 통신 필드는 객체 키별 병합, 스칼라/배열 대체 규칙을 유지한다. agent 기본 말투보다 활성 user가 우선한다.
3. 같은 actor/key에서 공통 기본값→프로젝트별 confirmed 예외. tasks는 현재 작업에 일치하는 항목만 포함한다. 작업 유형은 현재 요청/WO로 판단하며 불명확한 제한 항목은 적용하지 않는다.
4. 동일 우선순위의 겹치는 confirmed 레코드가 모순이면 둘 다 자동 선택하지 않고 해당 키만 확인 요청한다. 배열의 마지막 항목이나 최신 날짜를 승자로 삼지 않는다.
5. 현재 세션의 명시 지시는 허용된 재량 안에서 저장 선호보다 우선한다. 지속 저장은 별도 의도가 있을 때만 수행한다. 프로젝트 규범·org 정책 충돌은 일반 선호 예외로 우회하지 않는다.

협업 레코드는 통신 객체처럼 deep-merge하지 않는다. `behavior + scope + confirmation`이 한 단위다. 객체 일부만 바뀌어 승인되지 않은 행동 조합이 만들어지면 안 된다.

## 6. 접근 실패와 출력
| 상태 | 처리 | 계속 가능한 일 |
|---|---|---|
| 미설정·활성 user 없음 | Profile 미적용 표시; 설정을 요구하는 작업에서만 선택 질문 | 현행 규범·현재 지시로 일반 개발 |
| 공통 정본 없음·읽기 실패·id 중복 | 캐시 대신 Profile 미적용; 원인·연결 확인 제시 | Profile 의존 없는 작업 |
| 선택 team/org를 읽지 못함 | 불완전한 병합을 정상 결과로 쓰지 않음; 특히 org 정책 의존 행동 보류 | 소속 정책과 무관한 읽기·조사 |
| 근거 프로젝트/문서/확인 위치 접근 불가 | 해당 협업 레코드를 unverified 진단으로 제외; 다른 프로젝트 동명 ID로 대체 금지 | 다른 검증된 선호와 독립 작업 |
| 근거 내용이 현재 레코드와 모순 | 해당 키 보류, 근거와 함께 질문 | 충돌과 무관한 작업 |
| Profile 설정/값 쓰기 실패 | 성공으로 보고하지 않음; 기존 파일 보존 | 저장과 독립인 요청 |

consumer 출력은 `{activeUser, applied[], omitted[], diagnostics[]}` 개념 모델로 한다. 각 applied에는 actor/key·behavior·scope·근거 포인터를 포함한다. 진단·후보·철회 원문 전체는 상시 주입하지 않는다. 비공개 값·로컬 경로는 공개 HANDOFF/검증 산출물에 복사하지 않고 가공 레이블·성공 여부만 남긴다.

## 7. 주입 예산과 이행
- project≤2000, profile≤800, HANDOFF≤1500, 합계≤4000의 현행 예산 유지. 활성 user·선택 소속·agent·선호 요약을 합쳐 profile 예산으로 측정한다.
- candidates·과거 철회·원문 결정·전체 계약은 부트스트랩 제외. 현재 유효한 지침과 포인터만 포함한다. 예산 초과 시 필수 정책을 조용히 자르지 말고 중복 제거·포인터 위임 후 다시 측정한다. 여전히 넘으면 Profile 적용을 보류하고 축소안을 보고한다.
- 이번 초안의 활성 주입 증분은 0. 제안 문구와 가공 요약의 예상 토큰은 [PRO-30c]에서 산정한다. D에서 실제 소비 출력 기준으로 재측정한다.
- D에서 profile 가이드·human 가이드·가공 예시·로컬 JSON ignore 범위·참조 소비 도구와 테스트를 구현한다. 활성 user 자동 생성·실제 값 작성은 상세 설계 승인에 포함되지 않는다.
- [CON-30a]의 private 분류를 재사용한다. init은 대상의 기존 로컬 값을 보존하고, adopt/update는 원본의 local 설정·실프로필을 배송하지 않는다. ignore는 기존 tracked 파일을 숨기지 못하므로 D에서 tracked private 파일 검사를 포함한다.

## 8. D의 검증표 (미실행)
가공 정본 하나와 격리 소비자 두 개, [CON-00]의 기존 임시 디렉터리·copyTree 자산을 재사용한다.
| 입력/변형 | 기대 관측 |
|---|---|
| user 단독 / team 추가 / org 추가 / 둘 추가 | 네 조합 정상, 없는 소속 생성 0 |
| 미선택 / 중복 user / 소속 불일치 | 임의 사용자 선택 0, 관련 진단 |
| 같은 key 공통 기본+프로젝트 예외 | 소비자 A만 예외, B는 공통 |
| explicit candidate / inferred candidate / confirmed | 후보 둘 제외, 확인된 범위만 적용 |
| 프로젝트 A/B의 동일 MTG-01 | 서로 다른 근거로 조회 |
| 원본/확인 근거 읽기 실패 / 정책 충돌 | 관련 키/작업만 보류, 성공으로 위장하지 않음 |
| 철회 / 대체 / 프로젝트 예외 철회 | 다음 소비에 이전 행동 없음 / 새 행동만 / 확인된 기본 복귀 |
| 새로운 세션 / 정본 경로 이동 | 캐시 없이 최신 정본, 연결 변경만으로 복원 |
| 배송 세 경로 / tracked private 가공 표식 | 개인정보 신규 배송 0, 기존 대상 값 보존 |
| 800 및 합계 4000 경계 / 초과 | 예산 준수, 정책 무음 절단 0 |

이는 설계 검토표다. 실험 성공이나 구현 존재를 주장하지 않는다.
