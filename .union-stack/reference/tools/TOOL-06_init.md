<!-- 방법론 자산 카드(leakage-guard METHODOLOGY 등재) — 이 템플릿이 실제로 배송하는 도구. -->
---
id: TOOL-06
title: init 스캐폴딩 (템플릿 → 실프로젝트 1-샷 전환)
kind: cli
impl: scripts/init.js
status: Active
version: 1.0
---

# [TOOL-06] init 스캐폴딩

## 용도
정체성 시딩·더미(example) 제거·매니페스트 초기화로 템플릿을 실프로젝트로 전환한다(dry-run 기본).

## 언제 쓰나
- 클론 직후 **정확히 1회**. 미리보기 확인 후 `--apply`.

## 언제 쓰지 않나
- 이미 init된 레포 재실행 — 변경 없이 종료한다. `--force`도 HISTORY·원장 초기화를 허용하지 않는다.
- 상류 원본 자신 또는 더러운 대상/원본 — 적용하지 않는다. 별도의 깨끗한 템플릿 체크아웃을 `--source`로 지정한다.

## 호출
```bash
node scripts/init.js --name "My Project"          # dry-run
node scripts/init.js --adopt <기존 레포> [--out plan.json]  # 이식 매핑안(dry-run, 대상 쓰기 0) — 경로·헤딩만 → 자리·ZFS ID·확신도 + adapter.json 초안([PRO-29] ③(a))
node scripts/init.js --adopt <기존 레포> --plan plan.json [--apply]  # 사람이 고친 안의 적용 — **대상 레포의 사람이 그 레포에서** 실행. 기본 dry-run · 깨끗한 트리만 · high + approved:true 행만 · id/dir 행은 rename 스테이징(이력 보존) · file 행은 링크 목록 · 배송·골격·adapter.json(private:true)·앵커·린트 1회 · 재실행 멱등([PRO-29] ③(b), [WO-29a-12])
node scripts/init.js --name "My Project" --source <clean-template-checkout> --apply  # 출처·정합 대조 후 상류 실기록 제외·골격 생성·AGENTS 투영. --drop-template-bits는 템플릿 전용 검사도 제거([WO-30b-1]).
```
- `--adopt … --apply` 는 **출처(이 상류 체크아웃)**도 본다([PRO-33] ①): 배송될 파일에 미커밋 변경·미추적 신규가 있으면 거부한다(dry-run 은 경고). 의도한 것이면 `--allow-dirty-source` — 앵커에 `dirty: true` 로 남는다. 앵커는 출처 커밋을 기록한다(`source`).
- adopt 의 배송 목록에는 템플릿 전용 파일(누설 가드 · 그 테스트 · `zfs_index.test.js`)이 없다([PRO-33] ④) — `--drop-template-bits` 가 지우는 집합과 같다. 이미 받은 레포의 것은 지우지 않는다.
