<!-- 방법론 자산 카드(leakage-guard METHODOLOGY 등재) — 이 템플릿이 실제로 배송하는 도구. -->
---
id: TOOL-23
title: work-close (작업 종료 의례 — 진입 의례의 거울)
kind: cli
impl: scripts/work-close.js
status: Active
version: 1.0
---

# [TOOL-23] work-close

## 용도
WO 를 닫을 때 상위 축 흔적·증거를 묻고, 작업대 뷰(활성 표 · 예약 절)를 WO 문서에서 재생성한다.

WO를 닫을 때 상위 축 흔적(`closed_by`)과 증거(`evidence`)를 검사해 미충족을 CLARIFY로 표면화하고, `sprint/next.md` 작업대 뷰를 WO 문서에서 재생성한다([PRO-15]). `--table`은 활성 WO의 **발행 계약**(필수 3절 + 실존·계보 일치 `parent:`)도 함께 표면화한다([PRO-19] — 종료 의례의 상류 대칭).
필수 3절은 `adapter.json sections` 별칭 맵으로 해소한다([PRO-28] ①② — 정규화 뒤 정확·접두 일치, 맵 없음 = 상류 표기). `## 증거` 절이 없어도 frontmatter
`evidence:` 가 있으면 충족. 매칭 실패는 CLARIFY 에 맵 안내 한 줄 — 문서를 고치라고 하지 않는다. `next.md` 가 없으면(손 이식 어답터) 검사는 CLARIFY, `--table --write` 가
마커 블록을 가진 뷰를 만든다. 상류 어휘로 시작하는 산문 status(`Active — …`)는 첫 토큰으로 읽는다(어답터 실측: 정확 일치로는 440 중 2건만 활성).

## 언제 쓰나
- WO 작업을 마쳤을 때 → `node scripts/work-close.js <WO-ID>`로 닫힘 조건 점검.
- WO를 새로 만들었거나 status를 바꿨을 때 → `--table --write`로 작업대 뷰 갱신.
- 세션 종료 시 → Closed WO를 `sprint/archived/`로 옮기고 뷰를 다시 갱신.

## 언제 쓰지 않나
- **작업이 정말 끝났는지 판정** — 이 도구는 흔적의 *존재*만 본다. 반영 내용이 옳은지, 수용 기준이 충족됐는지는 사람과 테스트의 몫이다(`--contract`의 scope 참조).
- **`next.md` 직접 편집** — 표는 파생 뷰다. 상태를 바꾸려면 WO 문서의 `status:`를 고친다(정본이 둘이면 드리프트).
- **흐름 차단** — REJECT를 내지 않는다. 불완전하게 닫힌 WO가 안 닫힌 WO보다 낫다([PRO-13] 동형 논리).

## 호출
```bash
node scripts/work-close.js WO-01a-1          # 닫힘 점검: 0(충족) / 3(CLARIFY, 비차단)
node scripts/work-close.js --table           # 작업대 뷰 드리프트 검사
node scripts/work-close.js --table --write   # next.md 마커 블록 재생성
node scripts/work-close.js WO-01a-1 --json   # 기계 판독 (--contract 로 계약 출력)
node scripts/work-close.js WO-01a-1 --no-journal   # 실행 일지 종료 행을 붙이지 않는다([TOOL-41])
```

## 검사 항목
| 검사 | 판정 |
|---|---|
| `closed_by:` 비었음 | CLARIFY — 흔적 후보 제시 |
| `closed_by:`가 가리킨 파일에 그 계보 브래킷 참조 없음 | CLARIFY — **선언만 하고 반영 안 함** |
| `evidence:` 빈 값 | CLARIFY (`none — 이유`는 통과 — 미기입과 해당없음의 구별) |
| 부모의 자식 WO가 전부 Closed | 정보 — PLAN status 전이 **후보 제시**(강제 전이 없음) |
| `evidence:` 가 영수증을 인용하지 않음(선언 검사가 있는 레포만) | CLARIFY — `rcpt:<검사명>@<sha>`(ci.js 가 쓴 `receipts.md` 줄과 대조) 또는 `rcpt:n/a — 이유`([PRO-22] 단계 2, 소급 없음) |
| 인용한 영수증이 `receipts.md` 에 없음 | CLARIFY — **수기 인용** 의심 |

작업대 행의 ID 는 파생 라벨을 단다 — `[WO-27a-1 · prereq_upstream]`([PRO-26] ④, [TOOL-33]; slug 첫 1~2 토큰 또는 `mnemonic:` override).
어답터 어휘([PRO-27] ②): `adapter.json statusMap` 이 `Done`→`Closed` 처럼 매핑하면 그대로 집계되고(원문은 `rawStatus`), `evidenceFields` 의 별칭(`implementation_commit`·`surfaces`)도 `evidence`·`closed_by` 로 읽힌다. `status:` 가 없는 문서는 [TOOL-29] 로 백필.
| 계보에 PHASE 존재 | 정보 — exit criteria **검토 후보**(로드맵은 Schema — 대필 아닌 표면화, [PRO-19]) |

발행 점검(`--table`, 활성 WO 전수 — [PRO-19]):
| 검사 | 판정 |
|---|---|
| `## 목표`·`## 수용 기준`·`## 증거` 절 부재 | CLARIFY — 해부 미충족(sprint/_GUIDE §Anatomy) |
| `parent:` 부재 / 색인에 없음(도메인+ID) | CLARIFY — 미기입 / **죽은 부모** |
| `parent:`와 계보 불일치(`isDescendant` 위반) | CLARIFY — 파티션([PRO-05]) 오분할 |
