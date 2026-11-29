---
id: CON-30a
title: 배포 역할·초기화·갱신 계약 상세안
tier: draft
status: Draft
parent: PRO-30
version: 0.1
---
# [CON-30a] 배포 역할·초기화·갱신 계약 상세안

> [WO-30a-1] 산출물. **검토용 draft, 규범 효력 없음.** [PRO-30]의 경계를 구현 가능한 인터페이스와 파일 처리안으로 구체화했다. 이 문서의 승격은 인간만 수행하며, 검토 승인과 tier 승격을 혼동하지 않는다.

## 1. 파일 인벤토리와 판정 범위
2026-11-03 HEAD fbf6793의 `git ls-files` 319개를 순서 있는 분류로 대조했다. 파일 수는 조사 스냅샷이며 새 고정 단언이 아니다. 미추적 파일·비공개 데이터의 본문은 조사하지 않았다.

| 조사 그룹 | 수 | 권고 처리 |
|---|---:|---|
| ship-manifest shipped | 93 | 92 JS와 manifest를 배포; 기존 목록이 정본 |
| ship-manifest upstreamOnly | 20 | 상류 전용, 초기화 사본에서 검증 후 제외 |
| scripts/HOOKS.md | 1 | 사용 가이드, review; 훅 설치 없음 |
| _GUIDE | 24 | 재사용 가이드, review; 상류 근거 참조는 외부 참조로 표현 |
| ARCH-00 | 1 | 재사용 명명 규범, review |
| init RESET_TARGETS | 10 | 상류 값 복사 대신 기존 resetTemplate 골격 생성 |
| adapter.json | 1 | 상류 suite 선언 복사 금지, 대상 설정 보존 또는 최소 초안 |
| 예제 이름 평면 문서 | 13 | IDENTITY는 identityScaffold, 나머지는 기본 활성 평면에서 제외 |
| Profile 예제 | 5 | 예시 형식은 참조용 원천, 실제 user 자동 생성·선택 금지 |
| TOOL 카드 | 36 | 아래 §3의 impl 기반 분류 |
| 그 외 평면 내용 | 71 | §3의 상류 콘텐츠/예제 구분 후 기본 설치 제외 |
| eval | 22 | 상류 측정·평가 자산, 기본 설치 제외 |
| .claude 명령·스킬 | 6 | 플랫폼용 review, 설치는 사용자 선택; 시나리오 활성화 없음 |
| 루트·CI·플랫폼 설정 | 16 | §3의 개별 행으로 판정 |
| **합계** | **319** | 그룹 중복 0, 미분류 파일 0; 내용 투영의 검토 사항은 §6 |

71개 그룹은 상류 실기록 70개와 가공 공유 타입 [CON-01] 1개다. 조사 분류는 의미 판단의 최종 자동화가 아니다. 추가된 [MTG-30]·[MTG-30a]·[MTG-30b]·[PRO-30]·이 계약·WO 8개는 모두 상류 개발 산출물이며 기본 배송 제외로 선언한다. 기존 미추적 ref/·spike와 *.local.md는 수집·포장·삭제하지 않는다.

재현: `git ls-files`를 입력으로 ship-manifest의 shipped/upstreamOnly, init.RESET_TARGETS, _GUIDE·ARCH-00·Profile 예제·TOOL·나머지 평면·eval·플랫폼·루트 순으로 그룹화한다. TOOL의 impl은 본체 manifest와 대조한다. 이는 읽기 전용 조사이며 실제 도입 결과가 아니다.

## 2. 구현 인터페이스와 정본
- 신규 `scripts/distribution-policy.js`에 문서·골격 정책과 순수 `classifyAsset(rel, context)`를 둔다. 스크립트 분류는 기존 ship-manifest.readManifest를 호출한다. 기존 스크립트 파일명을 새 목록에 복제하지 않는다.
- 반환 계약: `{ role, owner, init, adopt, update, source, reason }`.
- role: `upstream | template | shared-use | unknown`; owner: `upstream | adopter | user`.
- init/adopt: `copy | seed | project | exclude | review | preserve`; update: `sync | review | ignore`.
- source는 스크립트 manifest, 정확한 문서 규칙, 골격 함수 또는 투영 함수 이름을 가리킨다. exclude는 **출력에서 제외**라는 뜻이며 기존 대상 파일 삭제 권한이 아니다.
- 미분류는 `unknown/review/ignore`, 경로 충돌은 적용 전 보고·HOLD. 자동 의미 추론으로 배포하지 않는다.
- template-update.classifyPath는 공개 반환형 sync/review/null을 유지하고 정책 결과를 변환한다. init·adopt-apply는 같은 판정을 소비하되 대상 존재 여부에 따라 작업을 계획한다.
- 의존은 정책 → ship-manifest로 단방향. 정책이 init/template-update를 require하지 않는다. 기존 골격 함수는 호출자가 넘기거나 공용 모듈로 이동하되 로직을 복제하지 않는다. 이 정책 JS 자체는 일반 배송 자산이며 manifest 생성으로 반영한다.
- 정책은 파일 역할의 정본, ship-manifest는 스크립트 배송 구성의 정본, CONTRACT 문서는 승인된 인터페이스다. 별도 수기 전체 파일 목록은 만들지 않는다.

## 3. 파일별 처리 상세안
초기 설치의 copy/review는 대상 부재에만 설치 가능하며 기존 내용은 보호한다. 아래는 실제로 바꿀 정책안이다.

| 경로/자산 | 역할 | init/adopt | update |
|---|---|---|---|
| scripts JS·manifest | template 또는 upstream(manifest 위임) | 배송 대상만 copy | sync 또는 ignore |
| scripts/HOOKS.md | template | review | review |
| _GUIDE·ARCH-00 | template | project(외부 참조 정규화), 기존이면 review | review |
| TOOL-01 예제 | template 예제 | exclude | ignore |
| 상류 전용 impl TOOL 7개 | upstream | exclude | ignore |
| 배송 JS impl TOOL 24개 | template | project(근거 참조 정규화), 기존이면 review | review |
| 외부 도구 TOOL-11·12·13 및 선택 시나리오 TOOL-17 | template 선택 | review, 자동 설치·활성화 없음 | review |
| 상류 실제 PRO·WO·MTG·PHASE·ANL·LSN·CON 및 회전 원장 | upstream | exclude | ignore; 기존 사본 삭제 없음 |
| 예제 평면·Profile | template 예제 | 활성 내용으로 설치하지 않음; IDENTITY만 seed | ignore |
| RESET_TARGETS 10곳 | template 골격/대상 내용 | seed, 기존 대상 내용 preserve | ignore |
| .union-stack/adapter.json | 상류 값은 upstream, 대상은 adopter | 상류 checks 복사 금지; 대상 없음이면 최소 초안, 있음 preserve | ignore |
| *.local.md·로컬 참조 설정·eval/private·비추적 사유물 | shared-use 또는 로컬 내용 | 출력 exclude, 기존 대상 preserve | ignore |
| eval 22곳 | upstream | exclude | ignore |
| AGENTS.md | template+상류 사용 | project, 기존 대상이면 review | review |
| README.md·README.ko.md | template 설명 | review, 대상 README 자동 대체 금지 | review |
| DESIGN_RATIONALE.md·MIGRATION.md·CHANGELOG.md | template 배포 문서 | copy(공개 설계·제품 이력 설명 유지) | sync, 로컬 개조 보호 |
| LICENSE | template 법적 원문 | 신규 clone 보존; 기존 프로젝트에서는 별도 의존 라이선스 취급 검토 | ignore; 대상 LICENSE 대체 금지 |
| package.json | template+상류 설정 | clone은 기존 이름/버전 초기화; adopt는 대상 보존·안내 | review |
| .gitignore·.gitattributes | template+대상 설정 | 신규 clone 유지; 기존 대상은 추가안 review | review |
| .mcp.json·CLAUDE.md | template 플랫폼 연결 | review, 기존 대상 보존 | review |
| .claude/commands 5곳·선택 skill 1곳 | template 플랫폼 연결 | review | review |
| ci/Dockerfile·docker-compose.harness.yml·harness.yml | template | copy, 기존 파일 충돌 보호 | sync |
| template-guard.yml | template 선택(공개 템플릿용) | opt-in review; 기존 drop-template-bits 유지 | review; 제거·재설치 자동화 금지 |

TOOL 수의 분모: 36 = 예제 1 + upstream impl 7 + shipped impl 비예제 24 + 외부/선택 4. 문서의 근거 ID가 상류 기록인 경우 기존 prefixUpstreamRefs를 재사용한다. 실제 하류의 로컬 참조를 일괄 prefix하지 않는다.

### AGENTS 등 복합 파일
- 상류 AGENTS를 하류 파일로 그대로 복사하지 않는다. 방법론 본문은 유지하되 근거 링크를 외부 참조로 변환한다.
- tools-index 블록은 대상에 설치된 TOOL 카드만으로 재생성한다. blocks-index 블록은 **대상의 결정 원장·제안**에서 생성한다. 상류 결정 목록을 하류의 로컬 결정으로 심지 않는다.
- 이것은 상류 AGENTS의 재제안 차단 목록 삭제가 아니다. 상류 파일은 그대로 유지하고 신규 대상 투영에만 적용한다.
- 범용 규칙·가이드에 섞인 상류의 활성 WO·개인 경로는 전달하지 않는다. §6 검토에서 분리점을 확인하지 못한 파일은 review/HOLD하며 임의 요약하지 않는다.
- 투영 대상과 결과의 blob sha를 구별한다. seedAnchor가 **원본과 다른 투영본을 상류 원본과 같다고 기록해서는 안 된다.** review 투영은 자동 sync 앵커 대상에서 제외하고 필요시 별도 출처 정보만 남긴다.

## 4. 삭제·기존 내용 보호 계약
- clone/init의 제외 적용은 명시적으로 초기화할 **템플릿 사본**에 한정한다. 제거 예정 파일은 상류 출처와 정합 hash를 확인하고 사용자 변경·출처 미상은 HOLD한다. 상류 자신 또는 더러운 트리의 파괴적 전환은 거부한다.
- adopt/update는 기존 콘텐츠를 삭제하지 않는다. 새 파일 계획에 exclude를 적용하고, 남은 상류 사본은 경로와 판정 근거만 보고한다.
- 신규 clone의 상류 HANDOFF 등 리셋도 출처 확인을 거친다. 하류가 이미 작성한 HANDOFF·GRANTS·원장·설정은 seed 대상이 아니다.
- dry-run은 파일·인덱스 쓰기 0. 계획 적용 전 대상 상태가 달라지면 재계획한다. 개인 로컬 파일은 원문을 로그에 출력하지 않는다.
- git clone의 과거 이력을 지우지 않는다. 경계 보장은 초기화 이후 작업 트리와 배포 파일 집합에 해당한다.

## 5. 검증과 구현 영향
- [CON-00]의 copyTree·dataShape를 재사용한다. 기존 init/adopt/update/ship 테스트를 확장하고 새로운 중복 fixture는 만들지 않는다.
- 테스트 우선 순서: 실제 상류 기록이 남는 형상 재현 → 역할별 계획 → 세 경로 출력 → 로컬 변경/출처 미상 보존 → dry-run·멱등 → 투영 앵커 검증.
- 표식은 가공 개인 값과 가공 상류 상태로 만든다. 세 경로에 공통 실제 값·상류 활성 상태 혼입 0, 로컬 값 보존, TOOL impl 폐포, 블록 생성 결과를 검사한다.
- clone의 정책 목록 부재·구버전 manifest·알 수 없는 파일은 조용한 자동 삭제/배송이 아니라 HOLD/review를 검증한다. 기존 하류 호환은 read-only 계획 결과부터 비교한다.
- 변경 대상: 배포 정책 신규 모듈·ship-manifest 생성본, init/adopt-apply/template-update와 테스트, 생성 블록·앵커 연결, MIGRATION·TOOL 카드. 기존 [WO-29a-12]의 검증 종료/소유 해소 전 겹치는 구현을 수정하지 않는다.

## 6. 사용자에게 검토할 구체적인 선택
1. **정책 정본:** 신규 순수 배포 정책 모듈 하나를 두고 스크립트 목록은 기존 manifest에 위임한다.
2. **설치 결과:** 상류 실기록·평가 데이터는 새 활성 평면에 남기지 않는다. 실제 사용자 값은 어느 경로에도 배송하지 않는다.
3. **복합 파일:** AGENTS의 대상별 투영과 두 생성 색인 재생성, 투영본의 앵커 분리를 적용한다.
4. **호환:** 기존 하류 파일 자동 정리 없음. 신규 초기화에서도 출처·정합 확인 실패 시 보존한다.
5. **의도된 정책 변화:** 현재 update review 대상인 eval/PROTOCOL·CALIBRATION은 upstream으로 제외한다. template-guard.yml은 자동 sync에서 선택 review로 바꾼다. 다른 제품 설명 문서는 현행 sync를 유지한다.
6. **남은 내용 검토:** README의 오래된 상태 문구, _GUIDE/ARCH/TOOL의 상류 고유 상태, LICENSE의 기존 프로젝트 배치 방식은 B의 사본 검증에서 명시적 review로 다룬다. 확인되지 않은 파일은 자동 투영·자동 설치하지 않는다. 이 미정 사항을 완료로 감추지 않는다.

위 상세안 승인 전 구현하지 않는다. [PRO-30] 전체 승인과 별도로 A 상세안을 검토한다는 승인된 진행 조건을 이 문서로 구체화한 것이다.
