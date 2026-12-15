<!-- 방법론 자산 카드(leakage-guard METHODOLOGY 등재) — 이 템플릿이 실제로 배송하는 도구. -->
---
id: TOOL-21
title: 템플릿 업데이트 (어답터 ↔ 상류 버전·드리프트 계측)
kind: cli
impl: scripts/template-update.js
status: Active
version: 1.2
---

# [TOOL-21] 템플릿 업데이트

## 용도
어답터의 템플릿 버전·방법론 파일 드리프트를 상류와 대조하고 sync 범주만 갱신한다.

어답터 레포의 템플릿 버전(CHANGELOG 최신 헤딩)과 방법론 파일 드리프트를 상류(github.com/ingookang1988/union-stack)와 대조하고, sync 카테고리만 갱신한다.

> **로컬 개조 보호(3-way, [ADR-29]).** sync 는 "덮어써도 잃을 것이 없다"가 전제였는데 실전 어답터는
> sync 파일에 정당한 개조를 갖는다(실측: `--apply` 가 2건을 조용히 덮어써 게이트 2개가 즉시 FAIL).
> 이제 `로컬 vs 마지막 정합 앵커 vs 상류` 를 대조해 `clean` 만 쓰고, `modified`(개조)·`unknown`
> (앵커 없음 — 판별 불가)은 **건너뛴다**. `--force` 로만 덮어쓴다.
> 앵커는 `.union-stack/template-sync.json` — `--apply` 가 쓴 파일의 상류 sha 를 기록하고 `init.js`
> 가 클론 시점에 시딩한다. **개조를 없애는 정공법은 설정 흡수다**: `.union-stack/adapter.json` 의
> `private`·`zfsIgnored`·`statusMap`·`evidenceFields`(MIGRATION.md §"Adopter configuration").

> **배송 범주([PRO-24] ①, 2026-10-17).** 스크립트는 상류가 `scripts/ship-manifest.json`([TOOL-34], `@ship` 태그에서 생성)으로 **열거한 것만** sync 다.
> 상류 전용(eval·eval-arm·fetch-eval·scenario-rubric·token-accounting·hook-replay·check-prereqs·adopter-arm·e6-workspace·adopter-census)은 배송·보고에서
> 빠지고, 남은 로컬 사본은 INFO 로만 알린다. 매니페스트 밖의 로컬 스크립트는 **기본 로컬**(오보 0). 어답터 고유 파일은 `adapter.json localOwned`(글롭)로
> 선언한다 — 상류가 열거한 파일과 겹치면 **sync 우선**(경고). 3-way 의 `modified` 는 **localForked**(동명 파일의 로컬 분기)로 안내한다.
> **upstreamIgnored**(adapter.json 글롭): 상류 파일 **거부** — localOwned 와 달리 매니페스트 배송보다 우선해 배송·재배송·보고 전부에서 뺀다
> (어답터 실측: Actions 를 폐기한 레포에 harness.yml 이 매 `--apply` 마다 돌아옴). scripts/ 거부는 게이트 약화일 수 있어 보고서가 경고.
> **의존 불일치 경고**: 갱신될 파일이 require 하는 파일이 보존(갱신 보류)되면 인터페이스가 어긋날 수 있다(어답터 실측: 갱신된 dashboard 가
> 보존된 handoff-linter 의 새 export 를 못 찾음) — 보고서가 `! 파일 → 의존` 으로 알리고 `--force <의존>` 을 제안한다. 로컬 본문의 require 기준.
> 검사 대상은 이번 런의 갱신 대상 **+ 이미 동기화된 파일**이다 — 지난 회차에 갱신된 파일의 불일치가 다음 dry-run 에서 침묵하지 않게(어답터 실측).
> 판정은 **심볼 수준** — 구조 분해 `require` 의 심볼을 보존 파일의 `module.exports` 키와 대조해 없는 심볼이 있을 때만 ⚠, 나머지는 INFO 한 줄 집계
> (어답터 실측: 경로만 보면 41쌍, 실제 불일치 1쌍). 기본 require·exports 판별 불가는 INFO 의 "판별 불가" 로 센다.
> **보류(HOLD)**: 없는 심볼을 require 하게 될 갱신 대상은 `--apply` 가 받지 않는다(받으면 로드 크래시) — `--force <보존 파일>` 로 함께 갱신하거나 포크를 상류 인터페이스에 맞춘다.

## 언제 쓰나
- 주기 점검 또는 상류 릴리스 공지 후. `--apply` 전에 보고를 먼저 읽는다.
- 보고에 ⚠(마이그레이션 필요)가 있으면 MIGRATION.md §"Upgrading" 절차를 함께 수행한다.
- 갱신 후 검증: `node scripts/health.js` + 테스트. review 카테고리(AGENTS.md·_GUIDE)는 인간이 diff를 보고 반영한다.

## 언제 쓰지 않나
- `.union-stack/` 콘텐츠(어답터의 실제 문서) 동기화 — 이 도구는 절대 건드리지 않는다.
- 오프라인 — 상류 조회 실패 시 추측하지 않고 REJECT(1)로 끝난다.
- 포크로 템플릿 자체를 개발 중일 때의 역방향 기여 — 그건 PR이지 update가 아니다.

## 호출
```bash
node scripts/template-update.js              # 확인만: exit 0(최신) / 3(업데이트 있음, 비차단)
node scripts/template-update.js --apply      # sync 파일 갱신(개조·판별불가는 보존, review는 보고만)
node scripts/template-update.js --apply --force  # 보존 해제 — 개조·판별불가까지 덮어씀
node scripts/template-update.js --apply --force scripts/dashboard.js,scripts/x.js  # 그 파일만 보호 해제(나머지 개조 보존)
node scripts/template-update.js --ref v6.1.0 # 특정 태그 기준 (--json 지원, guard 목록 포함)
node scripts/template-update.js --proposal   # 사람용 제안문(stdout · 쓰기 0) — 바뀐 것·⚠·HOLD·분기·적용 명령. 승인 뒤 --apply([PRO-29] ①)
node scripts/template-update.js --ack-review   # review 변화를 "봤다"로 기록(반영 없이 알림만 끈다 — 상류에서 다시 바뀌면 다시 알림 · --apply 도 기록한다)
node scripts/template-update.js --refresh-cache  # 확인 캐시(template-sync.json lastCheck)만 갱신 — health `upstream` 이 24h 만료 시 부른다
node scripts/template-update.js --seed clone@6.0.0  # 전 파일을 정합 앵커로(명시적 단언 — 개조가 있었다면 그것도 정합이 된다; 키트[TOOL-35]는 동일 파일만 기록)
```
- **출처 판정**([PRO-33] ③): 앵커의 출처 커밋과 대상 ref 의 커밋 관계를 본다. 대상이 더 옛것(다운그레이드)이거나 이력이 갈라졌거나 출처 커밋이 상류에 없으면 `--apply` 는 **보류**되고 파일을 바꾸지 않는다 — 의도한 것이면 `--allow-downgrade`. 출처 미상(옛 앵커)·dirty 출처는 경고만 한다: `--seed <ref>`(예: `--seed main`)가 그 ref 의 커밋을 조회해 출처로 확정한다. 같은 판정이 확인 캐시(`hold`)·health·`--proposal` 에도 실린다 — 보류면 제안문은 "업데이트 보류"이고 푸는 길을 안내한다.
