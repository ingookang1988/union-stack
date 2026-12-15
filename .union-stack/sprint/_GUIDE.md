# sprint/ — actual × action (current work) guide
> **Grid:** actual (observed) × action. **Permission:** Wiki. **Change velocity:** very frequent.
## Goes in: "what is being done." WO (work order) / WF (workflow) documents + HANDOFF.
## Stays out: planning intent (→ .union-stack/plan), finished decisions (→ archive_ledger).

---

## WO — the work order document ([PRO-15])

> **`status:` in frontmatter is the single source of truth.** `next.md` is a *generated view* of it —
> never encode the lifecycle in two places (same rule as `plan/_GUIDE`: duplication → drift).

### Anatomy (4 required elements — enforced by the issuance lint in `work-close --table`, [PRO-19])
`## 목표` · `## 수용 기준` · `## 증거` sections, plus frontmatter `parent:`.
The lint also checks that `parent:` **resolves** (domain+ID exist in the ZFS index — no dead parents)
and **connects** (lineage `isDescendant` — else fleet partitioning [PRO-05] mis-splits). All CLARIFY,
never blocking — 발행을 막지 않는다.
```yaml
status: Draft | Reserved | Active | Verifying | Closed
parent: PLAN-01a
start_when: "<what must be true to start>"                # Reserved 일 때만 — 조건 없는 예약은 방치와 구별되지 않는다
review_by: 2027-01-31                                    # 선택 — 다시 볼 날(착수일이 아니다)
evidence: "<test/artifact/commit>"  |  "none — <이유>"   # 빈 값 금지
closed_by: []                                            # 상위 축 흔적(파일 경로)
```
**Issue with the scaffold, not by copying the last WO** ([PRO-28] ④, [TOOL-36]): `node scripts/scaffold.js WO --parent PLAN-01a --title "…" --write`
proposes the next number under the parent (legacy ranges: domain max + 1), refuses a dead parent or an existing file, and writes the
frontmatter plus the three required sections (an adopter's own headings via `adapter.json sections`) in ≤400 tokens. Copying is how
heading variants, duplicate IDs and missing `status:` lines appeared downstream.

### Reserved — agreed, waiting on a condition ([PRO-37])
A WO (or a bundle, below) whose content is settled but whose start waits on something — a prerequisite WO, a
contract, capacity — is `status: Reserved` + `start_when:`. It is neither stale nor active: `retro` does not count it as
a stale WO, and the worktable lists it in its own section (`### 예약`) instead of the active table. Issue one with
`node scripts/scaffold.js WO --parent … --reserved --start-when "<condition>" [--review-by YYYY-MM-DD]` (the tool refuses a
reservation without a condition). When every document cited in `start_when` is terminal the worktable marks the row
**착수 판단 후보** — starting (Reserved → Active) stays a human decision. A reserved WO with filled-in work or a
`closed_by` trace is asked about (`started-trace`): either it started, or the status is wrong.

### Budget: target 1,500 tok · warn 2,000 — and what an overrun *means* ([PRO-36])
The target is where a WO should sit; between target and warn nothing is reported; past warn the issuance lint asks
(`wo-oversize`, CLARIFY). Adopters tune both in `adapter.json` (`budgets.wo` · `budgets.woWarn`). Per [PRO-13], an overrun is a **routing
failure, not a size problem**: decisions → `archive_ledger`, pitfalls → `lessons`, contracts → `CON-*`,
process narrative → drop it (git has it). And note the second reading:
**if WOs habitually approach the cap, the work is too big — split the WO, don't shrink the doc.**

### Closing a WO — the work-exit ritual (mirror of Upward Fetching)
A WO is not closed by declaring it closed. Two facts must be checkable in the diff:
1. **A trace on a parent axis** (`closed_by:` ≥ 1) — `feature/live.md` · `verification/derived/{state,gap}.md`
   · `CON-*`. `work-close` verifies the file *actually* references the lineage, catching "declared but not applied."
2. **Evidence stated** (`evidence:`) — a value, or `none — <이유>`. Distinguishing *forgot* from
   *not applicable* is the whole requirement (the `— 해당 없음` trick from [PRO-13]).

```bash
node scripts/work-close.js WO-01a-1        # 점검 (CLARIFY only — never blocks)
node scripts/work-close.js --table --write # 작업대 뷰 재생성
```
At **session end**, move Closed WOs to `archived/` and regenerate the view. Closed WOs are **never
deleted** — they keep `plan/_GUIDE`'s GC condition ("every successor is terminal") computable.

**Time is recorded by the tool, not by hand** ([PRO-35] ④). When the closing check passes, `work-close` appends one
line to `verification/raw/run-journal.md` (start = a `run-journal --start` stamp, else the commit that first set the WO
Active, else unknown; `--no-journal` turns it off). `node scripts/run-journal.js --eta WO-a,WO-b` turns those lines into a
range (median to upper quartile). With fewer than five samples it prints "근거 부족" and **no number** — an estimate
without a basis is worse than none.

When the WO just closed was the last open child of its plan, `work-close` adds one line: the plan is a
**completion-record candidate** ([PRO-38] — see `plan/_GUIDE`).

## WF — the run bundle ([PRO-35])
A bundle is one document that plans a long run across several plans: which WOs, in what order, split how, under what
stop conditions, and what the human approved in advance. **The agent proposes; a human starts it.**

1. **Direction first.** `node scripts/direction-check.js --scope PLAN-a,PLAN-b` reports whether identity and roadmap are
   filled in and which phase each plan connects to. Unfilled is not a blocker: the bundle records
   `direction: "unconfirmed — <reason>"` and proceeds. Filling it in is the direction interview (`project/_GUIDE`).
2. **Candidates** (read-only): `node scripts/run-bundle.js --scope PLAN-a,PLAN-b` lists the WOs to include and the ones
   left out with a reason — reserved, under a reserved plan, awaiting judgement (Verifying), inside a Verifying lock, no
   parent context, issuance contract unmet. Included WOs are split by lineage root (one partition = one subagent, serial
   inside, parallel across), ordered parent-first, and given an expected time from the run journal.
3. **The document**: `node scripts/scaffold.js WF --scope PLAN-a,PLAN-b --title "…" --slug <slug> --write` writes
   `WF-00<letter>_<slug>.md` (meta lineage `00` — a bundle crosses lineages) filled from step 2, `status: Draft`.
   The agent writes `## 목표`; the human writes `approved_scope:` (what may be done without asking again — never
   Schema edit rights) and `approved_by:`, then sets `status: Active`. `work-close --table` asks about a missing
   direction, stop condition, approved scope or approval, and the worktable shows open bundles in `### 묶음`.
   Start small: two or three plans and about ten WOs for a first run; the formal ceiling is ten plans.
4. **Run.** Each WO goes through its usual ritual and stops at **Verifying** (or is parked with a question in its
   journal line). `stop_when:` is checked between WOs — the default is three parked WOs, a red gate, or an edit outside
   the approved scope. No hook or scheduler drives this ([ADR-08] · [ADR-54]); the bundle is document state.
5. **Review after the run.** `node scripts/run-bundle.js --review WF-00a` prints one row per WO (status, journal result,
   evidence, traces, time, parked question). A reviewer **other than the agent that ran it** fills the recommendation
   column against the acceptance criteria; the human fills the judgement column. Empty = pending. Closed is the human's
   batch judgement, never automatic ([ADR-12]).
6. **Round record**: `node scripts/run-bundle.js --record WF-00a --write` drafts `plan/analytics/ANL-00<x>_run_<date>.md`
   (see `plan/analytics/_GUIDE`). Then the bundle's `evidence:` cites the journal and that record, and it is Closed.

A bundle's budget scales with its scope instead of a fixed cap: target 1,500 tok + 60 per included WO ([PRO-36] ③).
Bundles can be reserved like WOs (`status: Reserved` + `start_when:`).

> **prev.md is not revived** — see below. The rolling window was removed, not automated.

---

## Session commands — 자연어 세션 진입점

### 2. 자연어 해석 계약
단어 일치가 아니라 **사용자의 실행 의도·현재 대화·명시한 제한**으로 해석한다. 다음은 예시이며 고정 어휘 목록이 아니다.

| 의도 | 표현 예시 | 기본 동작·산출물 | 요청 자체의 쓰기 범위 |
|---|---|---|---|
| 맥락 복원 | 개발 컨텍스트 파악해줘 / 어디까지 했는지 파악해줘 / 이어서 할 맥락 읽어줘 | project→활성 profile→HANDOFF→해당 WO·부모·LSN, 실제 변경·증거 대조. 목적·현재 위치·주의·첫 진입점 브리핑 | 조회·응답. 발견한 시차는 보고하며 자동 수정하지 않음 |
| 현황 브리핑 | 현황 브리핑해줘 / 진행 상황 알려줘 / 지금 상태만 요약해줘 | 기준 시점, 완료·진행·검증/승인 대기, 근거, 다음 작업·판단 필요사항 | 조회·응답. WO 완료 판정·규범/Profile 갱신 없음 |
| 종료 준비 | 핸드오프 업데이트 후 세션 종료하자 / 오늘은 여기까지, 다음에 이어가자 / 세션 마무리하자 | 주요 축 점검, 정리안·다음 작업 보고, 승인 범위 반영·검증, HANDOFF 최종 갱신 | 점검·구체안 작성과 최소 사실 인계. 새 정리 변경의 일괄 승인은 아님 |
| HANDOFF만 갱신 | HANDOFF만 업데이트해줘 / 종료하지 말고 인계만 써줘 | 현재 사실·재개점의 5부 기록 | 요청된 HANDOFF 편집만. 종료·광범위 정리로 확장하지 않음 |

- “정리해줘”처럼 대상이 넓으면 현재 작업의 사실과 정리 후보를 먼저 정리한다. 문서 일괄 변경으로 추측하지 않는다. 독립 조회는 진행하고, 쓰기 범위가 실제로 불명확할 때만 구체안을 놓고 묻는다.
- “A 문서의 B를 C로 수정해줘”는 해당 편집에 대한 직접 승인이다. 종료 절차라는 이유로 다시 승인받지 않는다. 권한·규범 충돌은 기존 Fail-close를 따른다.
- 인용문, 가정(“종료하자고 하면 어떻게 해?”), 명령 설계 요청은 실제 종료 트리거가 아니다. 단순 인사만으로 파일을 갱신하지 않는다.
- “브리핑하고 이어서 WO를 구현해줘”는 두 요청을 순서대로 수행한다. 조회만이라는 기본값으로 명시된 구현 요청을 누락하지 않는다.
- “종료 취소, 계속하자”는 종료 준비를 중단하고 원래 작업을 계속한다. 이미 수행한 승인 범위는 사실대로 남기되 채팅 보관·프로세스 종료·커밋·푸시는 별도 요청 없이는 수행하지 않는다.

### 3. 조회 범위와 세 역할
bootstrap을 이미 읽었다면 이번 변경과 관련된 부분만 다시 읽는다. 현재 WO·변경 위치·최근 승인·증거에서 출발해 필요한 부모와 가이드로 확장하며 전체 평면 재주입은 하지 않는다.

| 역할 | 확인할 사실 | 금지되는 혼동 |
|---|---|---|
| 상류 개발·운영 | 자체 WO/PRO/ADR·실제 코드·검증·배송 상태 | 상류 결정·미완 작업을 하류 기본값으로 설명하지 않음 |
| 하류 전달 템플릿 | 규범/가이드·스크립트·초기 골격·sync/review와 생성 뷰 | 구조·형식의 공유를 실제 사용자 값 배송 승인으로 취급하지 않음 |
| 공통 실사용 정보 | 명시 활성 user·확인된 선호·현재 범위·근거 접근 상태 | 비공개 값/경로/원문을 공개 보고·HANDOFF·검증물에 복사하지 않음 |

Profile은 [CON-30c]·[TOOL-37]에 따라 읽고 reviewRequired의 의미·규범 대조를 마친 항목만 적용한다. 정본 접근 실패는 미적용으로 표시하며 무관한 조회·개발을 막지 않는다. 브리핑과 종료 요청에서 새 개인 성향을 자동 생성하지 않는다.

브리핑의 상태는 WO frontmatter와 실제 diff·증거를 대조한다. “구현됨”, “검증됨”, “승인됨”, “배포됨”을 구별한다. 파일 부재/검증 미실행을 완료로 추정하지 않는다. 기존 실패와 새 실패를 근거로 구분하고, 시차가 있으면 양쪽 근거와 수정 후보를 제시한다. 조회 중 `--write`, 전체 테스트, 네트워크/실사용 하류 작업을 관행적으로 실행하지 않는다. 필요한 좁은 확인만 수행한다.

### 4. 종료 시 주요 축 점검·라우팅
다음 축을 이번 요청·변경·결정에 비추어 확인한다. **점검 대상과 수정 대상은 다르다.** 관련 없음/변경 불필요는 함께 짧게 보고하고, 모든 축에 새 문서를 만들지 않는다.

| 축 | 갱신 후보가 되는 근거 | 처리 경계 |
|---|---|---|
| project·roadmap·HISTORY | 목적/방향의 실제 변경, 전략 분기와 이유 | Schema 권한 및 PRO 필요 여부 확인. 가공 분기 생성 금지. 이전 문서를 무효로 만드는 결정이면 소급 검토([PRO-31] — `affects` 초안과 `decision-sweep` 표를 정리안에 싣고, 처분은 사람이 판정; 절차는 project 가이드) |
| architecture·plan·계약·도메인 | 승인된 설계와 구현의 차이, 계약 변경, 새 미결 결정 | 규칙 변경은 PRO, 새 Schema 초안은 draft. 과거 MTG/ANL 수정 없이 새 기록. PLAN 의 예약(Reserved)·착수 전이는 사람의 결정([PRO-32]) — 에이전트는 health 의 재검토·착수 판단 후보를 정리안에 싣기만 한다 |
| feature·verification·WO | 관측된 제품 상태, 수용 기준·증거·불일치 | Wiki 행 단위. Closed는 closed_by·evidence를 충족할 때만 |
| 원장·lessons | 전술 결정, 동일 계보 반복 실패와 근거 | ADR append-only; LSN 등재 기준 유지. 한 번의 시행착오를 일반 규칙으로 승격하지 않음 |
| 배포 자산·가이드·도구 | 승인 변경으로 생긴 배송/사용법 시차 | 역할·sync/review/로컬 소유 구분. 실제 하류 쓰기는 승인 범위 밖 |
| Profile·공통 사용 정보 | 사용자가 지속 저장·범위를 명시한 선호 또는 검토 요청한 후보 | confirmed와 candidate 분리. 공통 범위 일반화·승격 금지, 실제 값 비공개 |
| sprint·생성 뷰·인계 | 완료 WO·후속 의존성·세션 재개 정보 | WO 정본을 고치고 next 생성; Closed 보관; HANDOFF는 최종 상태 |
| raw·증거 원장 | 실제 도구 실행이 만든 증거 | 시스템 생성·append-only 유지. 에이전트가 영수증을 수기로 쓰지 않음 |

기존 Git 변경을 먼저 구별하며 이번 요청 밖의 미커밋 사유물은 정리하지 않는다. 이미 승인된 작업을 완성하는 데 필수인 상태·문서 반영은 그 승인 범위로 진행한다. 반대로 GRANT가 있다는 사실만으로 종료 시 발견한 모든 새 정리 변경을 승인받았다고 해석하지 않는다. 파일 편집 권한과 변경 의도의 승인은 별개다.

### 5. 검토 가능한 정리 보고와 승인 단위
보고는 아래 형식의 작은 변경 묶음이다. 별도 영구 보고 파일은 필수가 아니다. 채팅에서 먼저 제시하거나, 큰 안은 PRO/WO 초안에 두고 해당 ID·버전을 연결한다.

```text
검토 묶음: close-1 (현재 세션 내 식별자, ZFS 도메인 아님)
기준: 현재 WO/관련 변경 상태, 근거 확인 시점
점검 결과: 관련 축 / 변경 없음·미확인 축
항목 | 대상 ID·파일 | 역할·권한 | 근거·이유 | 실제 변경 전→후/추가 문구 | 배송 영향 | 승인 상태
R1   | ...          | ...       | ...       | ...                     | ...       | 기승인/승인요청/보류
검증: 각 변경에 필요한 검사와 예상 완료 조건
다음 작업: 단일 WO(또는 해당 없음), 선정 이유·첫 행동·완료 기준·승인/외부 조건
결정 요청: 미승인 R항목만, 의존 관계와 함께
```

- “문서 정리해도 될까요?” 같은 범위 없는 승인은 요청하지 않는다. 실제 수정 문구·삭제/이동 대상·의미를 먼저 준비한다. 공개 채팅에 부적절한 개인 값은 해당 비공개 검토 표면에서만 제시하고 공개 보고에는 값 없는 항목 식별자만 남긴다.
- 기존 명시 승인·적용 가능한 GRANT와 승인된 작업의 연결이 확인되면 해당 행은 기승인으로 표시하고 진행한다. 추가 확인을 반복하지 않는다.
- “전부 승인”, “R1만 진행”, “그 안대로 진행” 등은 직전의 식별 가능한 안에 연결한다. 문맥상 명백한 수락을 불필요하게 모호하다고 취급하지 않는다. 단순 시간 경과·무응답은 승인이 아니다.
- 승인 뒤 대상이 바뀌어 의미·범위·권한·배송 영향이 달라지면 바뀐 행만 다시 제시한다. 승인된 나머지 독립 항목은 계속한다. 부분 승인으로 필수 의존 행이 빠지면 그 묶음은 보류하며 적용한 척하지 않는다.
- 승인 근거는 해당 WO의 증거/작업 기록에 범위와 함께 연결한다. 장기적 전술 결정이면 원장에 append하고, Schema 커밋은 Approved-by를 기록한다. 모든 단순 확인을 별도 ADR로 증식하지 않는다.

### 6. 종료 상태와 실패·보류
절차는 **점검·다음 작업 도출 → 구체안 보고 → 미승인 항목 승인 → 승인분 반영 → 필요한 생성 뷰·검증 → 최종 HANDOFF → 결과 보고**다.

| 상황 | 문서 반영 | 종료·재개 기록 |
|---|---|---|
| 전부 승인 | 승인된 행을 의존 순서로 적용 | 실제 결과와 검증 후 최종 5부 인계 |
| 부분 승인 | 승인된 독립 행만 적용 | 보류 행/이유·다음 첫 행동과 승인 조건 |
| 정리 보류·지금 종료 | 정리 변경 미적용 | 확인된 사실·미완·재개점의 최소 HANDOFF는 보존 |
| 보고 후 응답 없음 | 미승인 변경 미적용 | 안을 대기 상태로 유지. 인계 손실 방지용 사실 기록은 가능; 정리 완료/승인으로 표현 금지 |
| 정리할 것 없음 | 불필요한 수정·승인 질문 없음 | 다음 작업을 판별하고 HANDOFF 갱신 후 종료 |
| 검증 실패 | 실패 원인·영향에 따라 완료 판정 보류 | 실패 명령·관측 결과·미실행 범위·기존/신규 구분, 복구/재검증 진입점 |
| 검증 불가 | 실행 못 한 검사를 통과로 쓰지 않음 | 환경/승인/외부 조건과 다음 실행 방법 |
| 세션 도중 중단·복구 | 실제 diff와 마지막 승인 범위를 재대조 | 미적용 안과 적용 사실을 구별해 재개; 승인을 추측하거나 기승인 항목을 다시 승인받지 않음 |

검증 실패를 이유로 이미 승인된 작업을 무조건 되돌리지 않는다. 안전한 수정이 승인 범위 안이면 진행하고, 범위 밖이면 구체적인 추가안으로 분리한다. WO 종료 조건을 충족하지 못하면 Active/Verifying 등 실제 상태를 유지한다. 사용자가 종료를 원하면 미완 상태로 인계할 수 있다.

HANDOFF를 “마지막에” 쓴다는 것은 최종 5부를 실제 반영·검증 상태와 일치시킨다는 뜻이다. 중단 대비 임시 사실 인계를 금지하지 않는다. 그 후 허용되는 린트가 문제를 찾으면 필요한 줄을 정정하고 다시 검사한다. 새 작업을 끼워 넣고 오래된 HANDOFF를 최종이라고 부르지 않는다. HANDOFF 자체를 쓸 수 없으면 5부 내용을 채팅으로 전달하고 미저장 사실을 명시한다.

### 7. 다음 세션 작업 도출 (별도 요청 불필요)
1. 입력은 사용자의 미완 요청, 현재 WO의 미충족 수용 기준/검증, 승인 대기, 선행 완료로 열린 기존 후속 단계다. 새 개선 아이디어는 별도 제안으로 분리한다.
2. 명시한 사용자 우선순위가 먼저다. 그 안에서 현재 작업의 미완/새 실패 복구 → 기존 승인 범위의 다음 의존 단계 순으로 단일 진입점을 고른다. 승인 대기가 첫 병목이면 그 WO의 **검토**가 첫 행동이며 구현 착수라고 쓰지 않는다.
3. 기록할 내용: WO ID, 현재 상태·남은 이유, 첫 행동, 완료 기준, 필요한 승인/외부 조건. 상세는 WO에, HANDOFF §3은 짧은 ID·첫 행동 중심으로 둔다.
4. 새 WO가 필요하면 scaffold로 만들 **내용/부모/범위**를 정리안에 포함한다. 미승인 새 범위를 실행 확정 작업으로 만들지 않는다. 승인 전에는 기존 검토 WO를 진입점으로 쓰거나 `— 해당 없음(확정된 실행 작업 없음)`과 별도 제안 포인터를 남긴다.
5. 이어갈 일이 정말 없으면 명시적으로 `— 해당 없음`을 쓴다. 다음 작업을 채우려고 업무를 발명하지 않는다. 여러 독립 후보의 우선순위만 불명확하면 근거 있는 권고 하나를 제시하고, 충돌하는 사용자 요구가 있으면 그 결정만 질문한다.

---

## HANDOFF.md — the session relay (agent-generated)

> The period of a session and the comma to the next. The *fast time-axis* linking session to session.
> (cf. .union-stack/reference/lessons/ is the repeated pattern across many sessions = the slow time-axis)

### Who / when
- The **agent ending a session** writes it, organizing its own work (Wiki atomic write).
- On the next session's bootstrap it is read **first**, right after project (identity).
- **Fleet ([PRO-06]):** when sub-agents run as a team, the **lead alone** writes HANDOFF — sub-agents
  return structured results to the lead. HANDOFF is latest-only, so a single author avoids contention.

### Volatile — only the latest one is valid
- Overwrite `HANDOFF.md` at the end of each session. **No rolling copy** — the previous version is already
  in git history (`git show HEAD~1:.union-stack/sprint/HANDOFF.md`), so a `prev.md` would duplicate the
  fact and drift. (Pre-2026-07 guidance said to roll one into `prev.md`; no session ever did, and the file
  never existed — the discipline was removed rather than automated.)
- Not for permanent retention. Once the next session reads it, its role is done.
- Lasting lessons are promoted separately to .union-stack/reference/lessons/, decision records to archive_ledger.

### Session history — where it lives (don't accumulate a giant log)
- **git history is the session archive.** HANDOFF is latest-only, not a log — past sessions are
  recovered from commits, so HANDOFF stays small (avoids the 70KB-sessions.md trap).
- Want a human-readable running log? Append session summaries to `.union-stack/verification/raw/` (append-only),
  NOT to HANDOFF. Promote anything lasting to lessons/archive_ledger.

### Authoring discipline (the agent must follow)
1. **A format a machine can pick up.** No prose diary. Structured items stamped with ZFS IDs.
2. **Changed locations as an ID list.** Not prose but `[WO-01a-2] [FLOW-01a]` style.
   The next agent runs Upward Fetching on those IDs to restore context itself.
3. **Extreme compression.** Don't explain everything. Point *exactly to where to look*.
4. **Next task as a single entry point.** 위 세션 명령 절의 다음 세션 작업 도출을 따른다. One clear "start from [WO-01a-3]". `handoff-linter` surfaces
   a §3 without a `[WO-*]` pointer (or explicit `— 해당 없음`) as CLARIFY — a carried-over prose item
   must take the promotion path ([PRO-13] §4-4 → a WO document), not survive by silence ([PRO-19]).
5. **Blockers/cautions stated separately.** Open issues and pitfalls as distinct items (so the next session doesn't fall in again).

### The 5 mandatory parts (miss any one and the relay fails)
- Session summary (1–3 lines) · changed locations (ID list) · next task (single entry point) · open/caution · verification status (did tests pass)
- An empty part must say `— 해당 없음` explicitly (distinguishes "not applicable" from "forgot to write").

### Routing decision tree + budget ([PRO-13] — token bloat is a routing failure, not a size problem)
Per item, first match wins:
1. Re-derivable from git/code/plane docs? → **don't record** (process narrative, attempt logs, raw tool output)
2. Strategic pivot + reason? → `project/HISTORY.md`  3. Decision + rationale? → `archive_ledger.md`
4. Pitfall repeated ≥2 in a lineage? → `reference/lessons/`  5. Harness rule change? → `proposals/`
6. 미착수 큐는 WO frontmatter가 정본; `next.md`는 `work-close --table --write` 생성 뷰  7. Needed by next session's bootstrap? → **HANDOFF, as ID pointers only**
8. None of the above → drop it. "Feels wasteful" is not a reason.

Compression rules: pointer over copy · measurements = number + one repro command · discussions = one
conclusion line + one why line · an item surviving 3 sessions in HANDOFF is misrouted (promote or drop).

> **"Don't re-propose X" does NOT belong in HANDOFF** ([PRO-14]·[ADR-18]). It reads like rule 7
> ("needed by the next session's bootstrap"), but HANDOFF is latest-only and hand-copied — an item
> that must survive *every* future session cannot live in a file each session overwrites. Put the
> `blocks:`/`reopen_when:` fields on the decision itself (ledger entry or `PRO-*` frontmatter);
> `blocks-index` compiles them into the AGENTS.md block. Copying the list back into HANDOFF
> re-creates the drift this rule removed.
Budget: target 1,500 tok · warn 2,500 ([PRO-36]) — `node scripts/handoff-linter.js` notes a HANDOFF over target and asks
(CLARIFY) past warn (**never blocks** — an imperfect HANDOFF beats a lost one; unresolved findings appear at the next
session's bootstrap). The "3 sessions" rule above is measured, not remembered: an open item whose first 40 characters
appear unchanged in the HANDOFF of three earlier sessions is reported as `stale-item`. Route it (WO, ledger, lesson) or
drop it — `context-budget` counts those items as **movable** tokens, the part of the budget that is managed firmly.
