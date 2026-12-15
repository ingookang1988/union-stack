<!--
  Version history for union-stack adopters. Public.
  Source of truth = git log; this file is the human-readable digest.
  Format: Keep a Changelog (https://keepachangelog.com). Newest first.
  ⚠ = migration action required (see MIGRATION.md §"Upgrading from an older union-stack").
-->
# Changelog

All notable changes to union-stack per version. For *how* to apply an upgrade, see
[`MIGRATION.md`](./MIGRATION.md) (§"Upgrading from an older union-stack"). For the *why* behind a
design, see [`DESIGN_RATIONALE.md`](./DESIGN_RATIONALE.md). Entries marked **⚠** require a migration
action in already-adopted projects.

## [Unreleased]
- **Run bundles: plan a long run across several plans, review it afterwards, and keep a round record ([PRO-35]).** Until now the plane knew one WO, one session and one retro round. New: `direction-check` reports whether identity and roadmap are filled in and which phase each plan serves (facts only; an unfilled direction is written into the bundle as `unconfirmed`, not blocked). `run-bundle` lists candidate WOs for a scope with the reason each excluded WO was left out, splits them by lineage, orders them parent-first and gives an expected time. `scaffold WF --scope PLAN-a,PLAN-b` writes the bundle document (`WF-00<letter>`, Draft) — a human approves and starts it. After the run, `run-bundle --review` prints the per-WO table for a reviewer other than the running agent, and `--record --write` drafts `ANL-00<x>_run_<date>.md` with cost per approved WO and expected vs actual time. `health` gains `direction` and `run bundles` rows (INFO), MCP gains `bundle_candidates`. Nothing here starts work on its own: no hook, no scheduler, no automatic Closed.
- **Time per work order is recorded by the tool ([PRO-35] step d).** When a closing check passes, `work-close` appends one line to `verification/raw/run-journal.md` (`--no-journal` turns it off). `run-journal --eta` turns those lines into a range and prints no number below five samples. The direction interview that fills an empty identity and roadmap is documented in `project/_GUIDE.md`; it is run in the adopting project, not in the template.
- **⚠ Budgets are run by kind, with a target and a warn line ([PRO-36]).** The bootstrap budget was a single soft ceiling, so a HANDOFF at 1,520 tokens and one at 4,000 were reported the same way. Now each section has a target and a warn line (handoff 1500 / 2500, WO 1500 / 2000, total 4000 / 5300); only a warn-line overrun is a finding. A bundle document's budget grows with its scope. What can be moved is reported until it moves: tool-index lines over 160 characters (never truncated — the card is listed) and HANDOFF items carried unchanged for three sessions (`stale-item`). All 25 overlong upstream tool cards got a short first line; the generated index in `AGENTS.md` shrank by about 600 tokens. See MIGRATION for the new `adapter.json` keys.
- **⚠ Work orders and bundles can be reserved ([PRO-37]).** `Reserved` was a plan-only state; a WO waiting on a prerequisite had to sit in Draft or Active and was counted as stale. `status: Reserved` + `start_when:` now works for WO and WF: the worktable lists them in their own section and marks those whose cited prerequisites are all finished, `retro` no longer counts them as stale, `health` splits the reservation count by domain, and `scaffold WO --reserved --start-when "…"` issues one (a reservation without a condition is refused). Starting stays a human decision.
- **Plans get a closing check and a completion record ([PRO-38]).** A WO had a closing ritual; a plan only had GC. `plan-close` lists plans whose child WOs are all terminal and asks about a missing, empty, stale or mismatched record. `scaffold EVD --parent PLAN-01a --write` writes `verification/derived/EVD-01a_<slug>.md` — the same lineage ID as the plan — with the child table and time generated and the judgement cells empty. Upward Fetching now loads same-lineage `EVD` records, `work-close` says when the WO just closed was a plan's last open child, `health` gains a `plan close` row (INFO), MCP gains `plan_close`. A missing record blocks nothing, and no status is changed by a tool.
- **A held update is no longer advertised as an update ([PRO-33]).** `--apply` already refused to move an adopter to an older or diverged `main`, but `health` still said "update available, N files" and `--proposal` still told the human to approve `--apply`. Both now carry the same verdict: `health` shows *적용 보류* with the reason, and the proposal puts the hold first and lists the ways out (wait for the merge, `--seed <ref>`, or `--apply --allow-downgrade`). The proposal also shows the "source unknown" and "dirty source" warnings it used to omit. The check cache gains a `hold` field, which is dropped when the recorded source changes. Normal updates read exactly as before.
- **⚠ A locked secret is not a missing file ([PRO-34]).** `AGENTS.md` gains non-negotiable rule 5: when `<name>.locked` sits where a secret file should be, a local vault (Union Agent) encrypted it. Agents must not recreate the file or invent values, and ask the human through the vault when they need it. The note is trusted only for the vault's location, and only when it is untracked, so a committed fake note cannot make an agent run a command. Approval deletes the note, so the rule tells the agent to keep the vault location it checked and to relock the file's directory when done. Without a `.locked` file nothing changes. Existing adopters paste the rule by hand and ignore `*.locked` (MIGRATION, "PRO-34").
- **`init --adopt` no longer delivers template-only files ([PRO-33] step d).** The leakage guard, its test, and `zfs_index.test.js` protect the *public template*; an adopted repository holds real content and is marked `private: true`, so they were noise there. The adopt delivery list now excludes the same set that `init --drop-template-bits` removes and that `template-update` never re-adds. Adopters that already received these files keep them; nothing is deleted for you.
- **`template-update` judges by commit relation, and holds a downgrade ([PRO-33] step c).** The version line compared only the first numbered CHANGELOG heading, so an older `main` looked "identical" and was offered as an update. The tool now compares the anchor's source commit with the target ref's commit. If the target is older, the histories diverged, the source commit does not exist upstream (adopted from an unpushed checkout or a fork), or the relation cannot be fetched, `--apply` is **held** and changes no file; `--allow-downgrade` overrides. An anchor with no source (older anchors) or a dirty source only gets a warning at the top: run `--seed <ref>` once, which now looks up that ref's commit and records it. After a normal apply the source moves to the applied commit. `--json` adds `provenance` and `targetCommit`. Note: `--seed` with a label that is not a ref (for example `clone@6.0.0`) now prints a lookup warning and records the source as unknown.
- **`init --adopt … --apply` refuses a dirty source, and the anchor records where an adopter came from ([PRO-33] steps a and b).** Adoption used to check only the *target* tree. Run from an upstream checkout with uncommitted work, it delivered content that existed in no commit, and a later `template-update` then offered an older `main` as an "update". Now `--apply` stops when a file it would deliver differs from the source commit (a modified tracked file, or an untracked file on the delivery list); a dry-run only warns. `--allow-dirty-source` proceeds on purpose. `.union-stack/template-sync.json` gains `source: { commit, dirty, describe, recordedAt }`, written by `init`, `init --adopt` and `--seed`; older anchors without it are read as "source unknown". `template-update` does not act on the field yet — the ancestor check comes in a later step.
- **Five fixes from an adopter report ([WO-29a-13]).**
  - `upstream-prefix` no longer prefixes a document's **own ID** (read from the file name), so a delivered copy keeps `# [TOOL-25] …` instead of `# [up:TOOL-25] …`. Running it again on a wrongly prefixed copy restores the title. `--keep-local` also keeps every ID present in the current repository. Delivery (`init`, `init --adopt`) now keeps the IDs of all cards that ship, not only ARCH-00.
  - `smell-linter` measures a card without the `up:` prefix, so a card near the 4000-character limit no longer becomes `bloat` just by being prefixed.
  - `dashboard`: a cut right after an opening backtick or `**` produced an empty span and leaked raw markers; the dangling marker is now dropped. The leak test no longer flags markup quoted inside a code span.
  - `test-catalog --write` in an adopter prefixes IDs that do not exist locally (upstream-only tools, upstream proposals), so the generated block no longer adds unresolved references.
  - TOOL-25 no longer states upstream's own counts; it keeps the resume conditions and points to `health` for current values.
  If you worked around these locally (edited titles, shortened cards, reworded ledger lines), you can revert those after updating.
- **weakening-guard accepts `--root <dir>`, and its own tests no longer depend on your plane ([ADR-65]).** The guard turns CLARIFY into PASS when any active work order records a `weakening:` reason. Its test suite ran the guard against the repository itself, so the suite failed on any day an active work order carried such a reason. The tests now point the guard at an isolated empty plane. `--root` measures another repository: both the diff and the recorded reasons are read from there. If your suite ever failed in `weakening-guard.test.js` while you had an active work order with a `weakening:` line, this was the cause.
- **Plan reservation is documented ([PRO-32] step e).** `plan/_GUIDE.md` adds `Reserved` to the lifecycle (`Draft → (Reserved →) Active → Verifying → Crystallized`) with when to use it, the two fields, and the rule that reserving and starting are human decisions. The retro checklist gains a reservation-review row, so it now has nine rows (hygiene and record move to 8 and 9); past retro records are untouched. MIGRATION shows how to map a local word to `Reserved` through `statusMap`.
- **A reserved ancestor plan is flagged in the work-entry context ([PRO-32] step d).** `upward-fetch` keeps a `Reserved` plan in the context and appends `⏸ reserved — start_when: <condition>` (plus `review_by` when set), so an agent entering work under that plan sees that its start condition has not been met. `--json` and the MCP `upward_fetch` result carry `reserved`, `startWhen` and `reviewBy` per row; `list_docs` already exposes `startWhen` and `reviewBy` from the index. The flag applies to plans only.
- **Reserved plans get their own health row and four non-blocking questions ([PRO-32] step c).** `health` adds a `reservations` row (INFO only): reserved plans, those past `review_by`, those missing `start_when`, and "착수 판단 후보" — plans whose `start_when` cites bracket IDs that are all terminal. Nothing is activated automatically; a human changes the status. `work-close --table` asks, as CLARIFY: `Reserved` without `start_when`, a `review_by` that is not a date, `Reserved` with `tier: draft`, and started work orders (`Active`/`Verifying`) under a reserved plan. A work order marked `Reserved` gets a question too, because reservation is plan-only in this release and such a work order drops out of the worktable. The health row count goes from 21 to 22.
- **Reserved plans no longer count as active in the roadmap wiring ([PRO-32] step b).** A `Reserved` document is left out of "활성 계보" and is never reported as "로드맵 무연결". The `roadmap wiring` health row shows a separate `대기 N`, and a PHASE reached only by reserved lineage is listed as `대기만:` instead of `정체:`. The retro "정체 WO" indicator is unchanged: it counts work orders only, and reservation is a plan-level status in this release. The PLAN GC condition is also unchanged: a reserved child is not terminal, so its parent is not a GC candidate.
- **`Reserved` is recognised as a waiting status for plans ([PRO-32] step a, [ADR-64]).** A plan whose content is agreed but whose start waits on a condition can now say so: `status: Reserved` with `start_when: "<condition>"` (required by convention) and optional `review_by: <date>`. `scripts/adapter.js` owns a `WAITING_STATUS` set, distinct from active and terminal, and the index reads the two fields. This step only adds the vocabulary: counts, checks and the health row follow in later steps, so a `Reserved` document is still counted as active for now. Adopters can map a local word (`Backlog`, `On hold`, …) to `Reserved` through `statusMap`.
- **`health` shows decisions whose retroactive review is still open ([PRO-31] step e).** A new `decision sweep` row counts decisions that declare `affects:` and, of those, the ones with no review record (an `ANL-*` citing the decision) while a declared document is still non-terminal. It is INFO only and never changes the exit code; with no declarations it reads "선언 무기입". The health row count goes from 20 to 21.
- **The retroactive review is now a documented procedure ([PRO-31] step d).** `project/_GUIDE.md` gains "After a turning point": declare `affects:`, collect candidates with `decision-sweep`, a human fills the dispositions, apply only what was judged, keep the filled table as an `ANL-*` record. Pointers were added to the `plan`, `plan/analytics`, `proposals`, `sprint` and `archive_ledger` guides, and retro checklist item 6 now names decisions that were listed but never reviewed. Guides are review-category assets: `template-update` shows the difference and leaves your local guides alone.
- **Superseded documents are now flagged when they are loaded as work-entry context ([PRO-31] step c).** `upward-fetch` keeps a superseded parent or lesson in the context but appends `⚠ superseded by [decision ID]`; `--json` and the MCP `upward_fetch` / `list_docs` results carry `superseded` and `supersededBy`. Editable documents are marked in their own frontmatter (`status: Superseded`, `superseded_by:`). Append-only records (meetings, analyses) cannot be edited, so a decision marks them from its side with a ledger meta row `  - [ADR-N] supersedes: "MTG-01a, ANL-02"` and the index derives the status without touching the file. `decision-sweep` raises a CLARIFY when that row names an editable document. Nothing changes until a decision declares something superseded.
- **New tool `decision-sweep` — a review table of the documents a major decision touches ([PRO-31] step b, [TOOL-38]).** A decision declares what it invalidates with `affects:` (a ledger meta row like `blocks:`, or proposal frontmatter). `node scripts/decision-sweep.js <decision ID>` then lists the declared documents, their blast radius (lineage, declared children, contract consumers) and documents that cite them, each with status, tier and permission tier. The disposition column is left empty for a human: keep, edit, supersede or archive. The tool is read-only and never blocks; back-references default to Schema and lessons (`--all` for the whole plane). Decisions without `affects:` are unaffected.
- **One terminal-status set; `Superseded` is now a recognised terminal status ([PRO-31] step a, [ADR-63]).** Roadmap wiring and the retro indicators used `Closed`/`Crystallized` only while the dashboard used five values, so a document marked `Superseded` still counted as active and never satisfied the PLAN GC condition. `scripts/adapter.js` now owns `TERMINAL_STATUS` (`Closed`, `Crystallized`, `Superseded`, `Rejected`, `Archived`) and every consumer reads that one set. The index also reads an optional `superseded_by: <decision ID>` frontmatter field. Nothing is rewritten: documents change status only when you edit them. Adopters whose `statusMap` maps a local word to one of these values get the same treatment.
- **permission-guard now catches append-only loss hidden behind a rename ([ADR-62]).** Git reports a rename as one synthetic `{old => new}` path, which matched no plane rule, so renaming the ledger or a meeting record while dropping entries passed the append-only check. The guard now reads every diff with `--no-renames`, so the old path's removed lines enter the existing preservation check. Lossless moves and ledger rotation still pass. No migration action; adopters receive it through the normal `template-update` sync.
- **weakening-guard no longer rejects its own first delivery or documents that quote its markers ([ADR-61]).** Marker counts now exclude `scripts/weakening-guard.js`, its test and prose files (`.md`, `.mdx`, `.markdown`, `.rst`, `.adoc`). Other signals and exception-list file entries still count. An adopter that forked the guard can return with `node scripts/template-update.js --apply --force scripts/weakening-guard.js scripts/weakening-guard.test.js`.
- **Common Profile ([PRO-30c]):** explicit private user/source links, optional team/org, scoped confirmed collaboration records, evidence checks and compact budgeted output via `profile-resolve`. Existing identity/communication notes are preserved; semantic approval and norm comparison remain the caller's responsibility. Local Profile JSON is ignored; tracked private Profile files are rejected by the public leakage guard. See MIGRATION for opt-in setup.
- **PRO-30 — one distribution boundary for clone/init, adopt and update.** A shared policy classifies upstream records, reusable assets, project seeds and private user data. The script manifest remains the script list and now carries generated TOOL implementation metadata. New initialization excludes upstream work records/evaluation data, seeds project state, projects source references, and rebuilds AGENTS indexes from the target. Adoption preserves existing target files and installs only missing reusable assets/seeds. Review projections are not sync anchors; differing local sync files are not falsely anchored to upstream.
  **⚠ Fresh clone `init --apply` requires `--source <separate-clean-template-checkout>`** and checks clean tracked state and source identity/content before writes. `--force` cannot reset an initialized project. Existing downstream documents are not automatically removed. Evaluation documents leave update scope; template-guard becomes review-only. The bootstrap kit includes the new policy module.
- **PRO-29 ③(b) — `init --adopt <repo> --plan plan.json [--apply]`: apply a human-edited migration map.** Run by the target
  repo's own maintainer, inside that repo; the plan is the JSON from `--out`. Default is a dry-run (zero writes); `--apply` refuses a
  dirty git tree. Rows applied: `high`, plus `medium` rows marked `"approved": true`; `low` and `to: null` rows are only listed;
  edited `to`/`proposedId` values are used after a ZFS re-check (invalid → that row is rejected, as is a glob left in `to`).
  `id`/`dir` rows are renamed and staged in one `git add` (history survives `git log --follow`; per-row `git mv` took ~1 s each on
  Windows — 6 min for 402 rows, now 9 s); `file` rows (ledger, HISTORY, IDENTITY, HANDOFF) are not moved — the target file gets a
  list of source paths for a human to merge by hand. The run also delivers the sync-category files (same list as the kit and
  `template-update`, upstream-only excluded, existing differing files left alone and listed as `localOwned` candidates), lays the
  `.union-stack/` skeleton (`_GUIDE`s), writes an `adapter.json` draft with `private: true` (a real-content repo flips the leakage gate's
  meaning), seeds the sync anchor and runs `zfs-linter` + `work-close --table --write` once. Re-running is idempotent. Measured on a
  fresh nodejs/TSC clone: 402 rows moved, ZFS lint and publication lint clean, `health` all gates green. Plan rows now carry `kind`.
  New shipped file: `scripts/adopt-apply.js`. No migration for existing adopters.
- **MIGRATION.md mapping table: governance gets a home; roadmap includes strategy.** New row: governance / charter / policies /
  code of conduct / working-group structure → `.union-stack/architecture/ARCH-*`, as process norms (the same plane as the ZFS naming
  norm). The roadmap row now also covers strategy and strategic initiatives. Both came from running `init --adopt` on a public
  project (nodejs/TSC), where nine governance docs had no home. `init --adopt` follows the table. Fixes from the same run: only the
  repo-root README maps to IDENTITY; date-only file names keep their date in the proposed slug, and the slug starts with a letter, so
  proposed names are valid ZFS names (the run had produced 396 invalid ones). The summary now counts invalid proposed names. Already-adopted projects need no migration.
- **PRO-29 ③(a) — `init --adopt <repo>`: a filled-in migration map for an existing project (dry-run).** It reads only paths, file
  names and heading lines of the target's Markdown docs (no bodies) and proposes, per document, a home on the plane, a ZFS ID and a
  confidence (high = directory or file name and a heading agree; medium = one signal; low = no mapping, listed for a human). It also
  drafts `adapter.json` (`sections` aliases, `statusMap`, `localOwned`). The rules are tied one-to-one to the MIGRATION.md mapping table
  (a test enforces it), and the target repo is never written. Applying the plan is the next step. New shipped helper: `scripts/adopt-map.js`.
- **`init --drop-template-bits` also removes upstream-only scripts.** It used to delete only the four template bits, leaving the
  20 upstream-only scripts listed in `ship-manifest.json` (eval, adopter-arm, adopter-census …) in every new project, flagged forever
  as "safe to delete". With `--drop-template-bits` they are now deleted, along with their TOOL cards (which `tool-linter` would
  otherwise report as missing an impl), and the AGENTS.md tools-index block is regenerated. On a fresh dropped copy the test suite
  passes 39/39. No migration; existing adopters can delete the copies themselves (`template-update` lists them).
- **`health --root` judges the leakage gate only if the measured repo has it.** An adopter that dropped the template-only
  `leakage-guard.js` was still judged by upstream's own copy of the guard when the census measured it, so it showed a false FAIL.
  If the measured repo has no `scripts/leakage-guard.js`, the gate now reads "해당 없음", the same as when the adopter runs `health`
  itself. No migration.
- **Census weakening signals count only what the adopter changed.** In the first real round, all five weakening signals were
  false: adopters had received upstream's own test changes through `--apply`, or deleted upstream-only copies that upstream told
  them to remove. Files whose content now equals upstream's current blob, and deletions of upstream-only scripts, are excluded,
  and the number excluded is kept in the raw data. Recomputed: 5 → 0. No migration.
- **PRO-29 ② — new adopter deviations reach the upstream human without a new channel.** In the upstream repo only: the
  dashboard overview gets an "어답터 이탈(신규)" card, `adopter-census --handoff` prints the one line to paste into HANDOFF §4,
  `health` gains an `adopter census` line (INFO; asks for a round after 7 days), and `handoff-linter` raises a CLARIFY when the latest
  round has new deviations but HANDOFF §3/§4 does not mention them. A new shipped helper, `scripts/census_round.js`, reads the
  latest private raw data; adopters have none, so nothing changes for them. No migration.
- **PRO-29 ② — upstream sees when an adopter drifts from the rules, and only what is new.** `adopter-census` derives four fixed
  deviation kinds per adopter: a failing health gate; a missing or stale re-proposal blocks block in AGENTS.md, or a kept fork of
  `gate-contract.js`; weakening signals since the previous round's HEAD (upstream `weakening-guard` over the adopter's diff); and
  applicable sync lag. It compares them with the previous round's raw data as **new / persisting / resolved**. `--delta` prints one line
  per adopter, and `--write` adds an "이탈(신규)" column. Git and file reads only, no adopter writes; output holds kind names and counts only. `--raw-dir` keeps experiment data apart.
- **PRO-29 ① — "update available" means there is something to do.** After the second adopter round, all three adopters had
  nothing left to apply, yet `health` said *업데이트 있음* everywhere: kept forks and review files they had already looked at counted
  as updates. Now `template-update` raises it only for files `--apply` would update, unseen review changes, ⚠ migrations or a newer
  release. Kept forks, no-anchor and held files and seen review changes are counts under *실행할 것 없음*. Seen review changes are
  recorded in `template-sync.json` (`reviewSeen`) by `--apply`, or by the new `--ack-review`. `adopter-census` splits sync lag five
  ways: **applicable** (the bar is 0), kept fork, review, upstream-only copy, refused. No migration; expect one alert on first run.
- **Fixes from the first adopter apply round (PRO-29 ①).** Files that upstream tools *write into an adopter repo* now cite
  upstream IDs with the `up:` prefix: the `sprint/next.md` skeleton (`work-close --table --write`), the `scaffold` WO header
  and the `init` reset templates. An adopter's `ref-linter --strict` failed on `[PRO-15]` in a generated file it may not hand-edit.
  The upstream repo itself is unchanged. `adopter-census` now raises ⚠ for anchors missing from upstream history only on **sync**
  paths. The three-way guard ignores review-file anchors and `--apply` never writes review files, so those are shown as
  "review 이력 밖 N(덮어쓰기 없음)". ⚠ If an older generated header in your `next.md` cites `[PRO-15]`, see MIGRATION.md §PRO-15.
- **PRO-29 ①(c) — the update proposal has to reach a human, and upstream can see whether it did.** `handoff-linter` raises a
  CLARIFY (never a block) when the `upstream` cache says an update exists but neither "next work" nor "open items" in HANDOFF
  mentions it. Deferring is fine; it just has to be written down. It reads the cache only (no network) and stays silent upstream.
  `adopter-census` gains a **sync lag** column: the adopter's anchor (the upstream blobs it last received) against upstream
  `origin/main`, by file count, plus files removed upstream, **anchors found nowhere in upstream history** (a local fork
  seeded as "in sync", which the next `--apply` would overwrite), and the adopter's own last check. Git reads only; no anchor = undeterminable. No migration.
- **PRO-29 ① — adopters learn about upstream updates without remembering a command.** `health` gains an `upstream` line
  (INFO only): it reads a check cache (`template-sync.json` key `lastCheck`, next to the anchor — the anchor is untouched) and,
  when run by the CLI on its own repo, refreshes it at most once per 24h (`template-update --refresh-cache`, 15 s cap; offline =
  INFO). `template-update --proposal` prints a human-readable proposal — changes since your version (including unreleased
  upstream entries when files differ), ⚠ migrations, what `--apply` would update, skip (forked / no anchor) or hold, and the
  apply command — and writes nothing. `health --root`, `--offline` and every `gather()` caller (census, dashboard) stay
  read-only. The upstream repo itself shows "해당 없음". No migration.
- **PRO-28 ⑤ — `context-budget` measures `AGENTS.md` and reads `injects:` declarations (advisory).** The largest always-injected
  surface was not counted. It is now reported beside the bootstrap total, with the share taken by generated marker blocks, but kept
  **outside** the total, the OVER count and the exit code (no budget is set for it yet). A PRO that grows an always-injected surface
  declares frontmatter `injects: "+N tok — reason"`; the declarations are summed and a malformed value is a CLARIFY. Output without
  `AGENTS.md` or declarations is unchanged. No migration.
- **PRO-28 §6 — `adopter-census` measures required-section resolution on active WOs.** New column
  "필수 절 매칭(활성 WO)": active count, per-section resolution (목표 · 수용 기준 · 증거, through each adopter's `sections` map and
  frontmatter `evidence:`), and WOs with all three. Read-only, as before. A **잔여 원인** column classifies what is still unresolved:
  no H2 at all / section absent (outside any rule), alias candidate (a heading exists but no alias matches — the top unresolved
  headings are listed), or evidence to backfill in frontmatter.
- **Fixes from the third adopter's apply report (PRO-24 ① follow-up).** `work-close --table` no longer crashes when
  `sprint/next.md` is absent (hand-ported repos): the check is a CLARIFY and `--write` creates the view with its marker block.
  A prose `status:` that starts with an upstream word (`Active — core production green…`) is read as that word even without a
  `statusMap` (exact match counted 2 of 440 WOs as active); local words (`Done`, `Complete`) still need the map.
  `adapter.json sectionsExclude` pushes headings out of the alias match (`진행 기록`, `비목표`). `template-update --apply` now
  **holds** an update that would require a symbol the preserved file does not export (it would crash on load) until the preserved file
  is updated with `--force <path>`. The shipped `gate-contract.test` no longer requires the upstream-only `adopter-census`.
  Follow-up: the first status token now ends at a parenthesis, dash or colon as well as whitespace (`Diagnosed(정정)` → Diagnosed), and
  the dashboard renders work-close CLARIFY messages as inline prose (their own `none — 이유` backticks leaked into the page once an
  adopter mapped 150 active WOs). No migration.
- **Fixes from the first adopter's full apply report (PRO-24 ① follow-up).** `union-stack-kit` now anchors a file that matches
  the guessed clone tag with *that tag's* sha (it wrote the `main` sha, so byte-identical files were later reported as localForked
  and needed `--force`). `template-update` walks `ci/` and `docker-compose.harness.yml` locally (they re-appeared as "new" on
  every dry-run and were rewritten on every `--apply`), and no longer reports a `_GUIDE.md` in a directory upstream does not have
  as "removed upstream" (adopter-made sub-guides are the adopter's). Section resolution (`adapter.json sections`) adds a
  **token-run match** after exact and prefix — `5. G5 완료 기준`, `검증·완료 기준`, `2. 목표와 공통 완료 기준` now resolve to
  수용 기준 (prefix matches only at a token boundary, so `비목표`/`목표와` are not 목표). `scaffold` proposes the next **letter**
  child (`66a…66k` → `66m`, skipping l/o) when a parent already has a letter-child series instead of `66a-1`. After the re-apply
  report: the dependency-mismatch warning now also covers files **already in sync** (an updated `dashboard.js` requiring a preserved
  `handoff-linter.js` was silent in every later dry-run because only that run's targets were checked), and token matching strips
  Korean particles (`목표와 …` → 목표). The warning is then narrowed to **symbol level**: a destructured `require` is compared
  with the preserved file's `module.exports` keys and only a missing symbol is a ⚠ (the adopter saw 41 pairs of which one was real);
  the rest is one INFO line. No migration.
- **PRO-28 ③ — `upward-fetch --sections [names]` injects parent documents by section.** New `scripts/section-fetch.js` splits a
  document at H2, keeps the contract sections (resolved through `adapter.json sections`) plus any names given (prefix match), and
  replaces the rest with one line — `(생략 N절 · ~M tok: heading(~tok) …)` — a table of contents for the next fetch. Documents
  without sections are clipped to a 1,500-token head. The MCP `upward_fetch` tool takes `sections`/`extra` and returns
  `excerpts`. Default output is unchanged. No migration.
- **PRO-28 ④ — `scripts/scaffold.js` (TOOL-36) issues a WO skeleton in one line.** `node scripts/scaffold.js WO --parent PLAN-01a
  --title "…" [--slug …] [--lineage b] [--write]` proposes the next ID under the parent (letter-ending parent → `01a-N`, digit-ending →
  `28a-N`; below `lineage.arithmeticFrom` the domain max + 1), verifies the parent exists in the ZFS index, refuses an existing file,
  and writes frontmatter (status Draft, parent, `evidence: "none — …"`, `closed_by: []`) plus the three required sections — spelled
  with the first alias of your `sections` map — in ≤400 tokens. Dry-run by default; CLARIFY (3) on a dead parent, ID clash, missing
  slug for a non-ASCII title, or an unsupported domain. No migration.
- **PRO-28 ①② — the section contract becomes a read-time mapping.** `adapter.json sections` maps the three required WO
  sections (목표 · 수용 기준 · 증거) to an adopter's own headings (1:N, normalised, exact-then-prefix). `work-close` resolves the
  issuance lint through the map, accepts frontmatter `evidence:` in place of a `## 증거` section, and reports an unmatched
  document as CLARIFY naming the map. Without a map the behaviour is unchanged. Dashboard sprint and norm card titles now render
  inline code and bold instead of leaking the raw markers. No migration.
- **Canary fixes from a third adopter: budgets and refusals become configuration (ADR-29).** `adapter.json budgets`
  (`project · profile · handoff · total`) recalibrates the bootstrap token budgets for `context-budget`, `handoff-linter`
  (`analyze(text, budget)`), `health` and the dashboard — the adopter had forked `context-budget.js` for a 2,200-token HANDOFF
  and lost the CJK coefficient. `adapter.json upstreamIgnored` (globs) refuses upstream files outright — delivery, re-delivery
  and reporting — for repos that retired a shipped CI workflow; refusing `scripts/` files is flagged as possible weakening. The
  lineage tree's status filter and document rows (also embedded in the dashboard), the dashboard's product view (PLAN status
  pills and rows) and norm cards now show the **first token** of `status:` with the full text in a `title` — prose statuses
  leaked raw `**`/backticks into the page; `feature/live.md` cells with an unpaired marker (a `|` inside a code span splits
  the table cell) are closed before rendering. `adopter-census` counts only shipped
  instruments (upstream-only `adopter-arm` was still listed) and adds a **WO H2 heading distribution** column (PRO-28 input).
  No migration.
- **Canary fixes from a second hand-ported adopter (PRO-24 ① follow-up).** `ship-manifest` now returns CLARIFY when a shipped
  file unconditionally requires an upstream-only module (a shipped test required the evaluation-only `fetch-eval` and failed with
  MODULE_NOT_FOUND in the adopter; conditional `try { require }` is accepted and that test now skips the adversarial-plane checks
  when the module is absent). `template-update` warns when a file about to be updated requires a file that is being preserved
  (localForked / no anchor), since the two can drift apart in interface (an updated `dashboard.js` could not find the new
  `partBody` export of a preserved `handoff-linter.js`); `--json` carries `staleDeps`. Three more template-only assertions
  (health gate green, test-catalog asset count/sync, tools-index card completeness) are skipped outside the template repo
  ([ADR-30]). No migration.
- **PRO-24 ①(a) — bootstrap kit for hand-ported adopters.** `scripts/union-stack-kit.js` (**TOOL-35**) is a single
  dependency-free file fetched with one command; its first run is a dry-run, `--apply` fetches only the files
  `template-update` needs that you lack and seeds the sync anchor as `clone@<version>(추정)` with **byte-identical files
  only** — modified files stay unknown so the 3-way protection keeps them. `template-update --seed <ref>` is the explicit
  all-files alternative. Adopter arm gains the `kit` shape. No migration.
- **PRO-24 ① — delivery narrowed to a whitelist; adopter-owned files declared, not guessed.** `scripts/ship-manifest.json`
  (**TOOL-34**, generated from `// @ship upstream-only|optional` tags) lists the scripts upstream ships; `template-update` reads
  the local and the upstream manifest separately, so upstream-only tooling (eval, eval-arm, fetch-eval, scenario-rubric,
  token-accounting, hook-replay, check-prereqs, adopter-arm, e6-workspace, adopter-census) is no longer delivered or reported,
  leftover copies are listed as removable, and scripts outside the manifest are local by default (no more "removed upstream"
  noise for your own files). `adapter.json localOwned` (globs) declares adopter-owned files explicitly; where a glob overlaps a
  shipped file, sync wins and the report warns. The 3-way "modified" class is now reported as **localForked**. No migration —
  without a manifest the previous rules apply.
- **PRO-26 ④ — derived labels next to bare IDs; `mnemonic:` as an optional override.** Where an ID stands alone
  (`sprint/next.md` worktable, MCP `list_docs`) it now reads `[WO-27a-1 · prereq_upstream]`: the label is derived from the
  document's own slug (first 1–2 tokens), else its direct parent's, with a frontmatter `mnemonic:` overriding and being
  inherited through `plan:`/`parent:` then ID arithmetic — never across a legacy range below `lineage.arithmeticFrom`
  (three downstream repos and a cold read rejected slug prefixes and numeric-root inheritance: a false label is worse than
  none). `scripts/label.js` (**TOOL-33**) prints the generated table. No file or ID changes; ARCH-00 unchanged. No migration.
- **PRO-25 — retro is a consolidation machine: observed trigger, human-run round, append-only record.** `scripts/retro.js`
  (**TOOL-32**) measures seven indicators from files and git dates only — issuance since the last round, archive debt, stale
  non-terminal WOs (last commit ≥ 30 d), GC-able PLANs, plane lag (oldest plane; generated views listed separately), distillation
  stall (closures since the last LSN update), ledger size — thresholds in `adapter.json retro:`. `health` gains a `retro due` row
  (WARN when due); the agent's only move is one proposal line in HANDOFF §4. `--record --write` drafts the round record
  `plan/analytics/ANL-00<x>_retro_<date>.md` (meta lineage 00, append-only) with the snapshot, the 8-item checklist and the delta
  against the previous round. No auto-distillation (ADR-12 boundary unchanged). No migration.
- **PRO-22 §3 1·2 — check declarations and execution receipts; a check that saw nothing is a failure.**
  Nine downstream answers found the same defect class in 3/3 repos: a type check idling for three days, a
  permission guard passing an empty stage, a disabled CI staying green. `adapter.json checks[]` declares the
  product checks (`kind` 정적·동작·재현·측정·수용·메타, `env`, `cost`, `expected_zero_unless`); `ci.js` runs them
  after the harness chain and writes one **receipt** line per step to `verification/raw/receipts.md` — runner
  only, with sha · dirty · scope harness/product · targets · passed/failed/skipped · env · generator.
  **targets = 0 → REJECT** for a blocking full scan, NOOP_PASS for diff-conditional (`kind: 메타`), CLARIFY for
  env-conditional. `ci.js --scan` drafts declarations from package scripts, hooks and workflows. `health` gains a
  `receipts` row (latest receipt age per blocking check), `work-close` asks evidence to cite `rcpt:<name>@<sha>`
  (new WOs only). Adopter arm gains the `nonjs` shape. ⚠ `init` now resets `receipts.md` like `evidence.md`.
- **PRO-22 §3 3·4 — weakening is a question, a growing exception list is red.** `scripts/weakening-guard.js`
  (**TOOL-31**, in the CI chain after `permission-guard`) reads the range diff and asks one line per weakening
  signal — deleted test files, added `skip`/`only`, fewer assertions, snapshot updates (by changed *field*, not by
  line count), runner-config edits, changed numeric literals in tests — never blocking; a `weakening: <reason>` in
  the WO evidence answers them. Baseline expiry took form ⓑ: the exception list (skip/only, `eslint-disable`,
  `@ts-ignore`, `noqa`, `nolint`, allowlist/holdout/baseline entries) may grow only under
  `checks[].known_failures` entries with an owner and an expiry, and an expired entry is REJECT.
- **PRO-24 ② — adopter census: read-only measurement of sibling repos, anonymised rows.**
  `scripts/adopter-census.js` (**TOOL-30**) runs the upstream tools with `--root` against a private list of
  local adopter checkouts (never executing adopter scripts, never reading document bodies, never writing to
  them) and appends one anonymised row per repo to `eval/CENSUS.md`: version/anchor, instruments present,
  status distribution (first token, after `statusMap`), evidence rate, backfill targets, duplicate IDs,
  collisions with upstream IDs, an `arithmeticFrom` suggestion, upward-fetch vacancy and
  `upstream_candidate` PROs (IDs only). Raw per-repo JSON stays in gitignored `eval/private/`. No migration.
- **PRO-27 — cross-repo prerequisites: upstream tools read the adopter's plane as it is.** Three adopters
  showed the upstream's assumptions do not hold downstream: upstream and local IDs share one space, status
  is a free vocabulary and often absent, lineage lives in frontmatter rather than ID arithmetic, and
  `health --root` silently measured the upstream itself. **①** `[up:ID]` names an upstream document from an
  adopter; `ref-linter`, `upward-fetch`, `blast-radius` and the MCP server treat it as an external reference
  (INFO), never a local miss — `scripts/upstream-prefix.js` adds the prefix when upstream docs are shipped.
  **②** `adapter.json` gains `statusMap` and `evidenceFields`; `zfs_index` and `work-close` map local vocabulary
  on read (`rawStatus` keeps the original). `scripts/frontmatter-backfill.js` (**TOOL-29**) lists documents
  without `status:` with an estimate and source, dry-run by default; `--apply` inserts one line in *your*
  vocabulary. **③** lineage is first-class in frontmatter: `parent:` / `plan:` are read by the index and
  followed by `upward-fetch`, `blast-radius` and roadmap wiring (ancestors = ID arithmetic ∪ declared
  parents); `adapter.json lineage.arithmeticFrom` switches arithmetic off below a legacy range.
  **④** `health --root <dir>` measures that repo and REJECTs a root without `.union-stack`.
  **⑤** `zfs-linter` REJECTs duplicate IDs within a domain. An empty `upward-fetch` is now CLARIFY (exit 3),
  not a silent pass. Adopter arm gains `legacy`, `serial` and `vocab` shapes. No migration required —
  the keys are optional and absent means the previous behaviour.
- **PRO-17 / ADR-40 — adopter arm: the same gates, run once more in a different shape.**
  Upstream only ever runs its own shape, so a fact that is only true in another shape is observed
  nowhere — eight measured defects across three axes ([LSN-17]). `scripts/adopter-arm.js` (**TOOL-26**)
  makes a copy, changes the shape, and runs the **existing** tools; it is a second execution, not a new
  gate, so the logic stays single-sourced. Two axes:
  `env` (a real `init --apply --drop-template-bits` copy → suite failures 0 · no upstream ADRs left ·
  `health` exit 0 · JS-less reachability) and **`data`** (plane *content shape* only — 13 per-zone tables
  with non-English headers, a `**title — subtitle**` ledger convention, heading-form HISTORY, wrapped
  bold — → no crashes · zero raw markdown markers in the rendered body · live and HISTORY counts exact).
  The `data` axis is new: PRO-17 §5 deferred a shape matrix until "a real adopter breaks after the single
  shape passes", and ADR-31/ADR-37 were exactly that. Every bar was **proven to bite** against the
  pre-fix code before being wired (118 markers · 65 vs 52 rows · 0 turning points · 24 residual ADRs).
  Wired as one CI step. No migration — adopters get a stronger upstream, not a new obligation.
- **ADR-41 — `prose` converts inline markup over the whole text, not per line.** Plane prose wraps at
  ~100 chars, so bold spanning a wrapped line is common; per-line conversion split the pair and the safe
  fallback exposed the raw markers. Bold may now cross a newline but not a blank line (a paragraph
  boundary), so one unmatched marker cannot swallow half a document.
- **⚠ PRO-18 / ADR-36 — ledger rotation: append-only now protects *entries*, not *lines*.**
  `archive_ledger.md` only grows, and the rotation protocol `DESIGN_RATIONALE` §7 has declared since
  v5.11 was **unexecutable** — rotation moves lines out, and `permission-guard` Check A rejected any
  line leaving an append-only file. So the ledger crossed the 30KB cap and could only ever stay over it.
  Check A now runs a **conservation check**: a removed substantive line must reappear **verbatim in
  another append-only path in the same commit**. A move passes; losing one line is still REJECTed, and
  the guard names the lost entry. There is no bypass flag — it verifies rather than trusts.
  Rotated blocks live in `.union-stack/archive_ledger/ADR-<first>_<last>.md` and are append-only too;
  `scripts/ledger.js` is the single source of ledger paths so all five consumers (`ref-linter` row
  anchors, `blocks-index`, dashboard time axis, `health`, `leakage-guard`) read head + shards and
  rotation stays invisible to them. Measured: skipping that step produces 24 ghost references and takes
  the re-proposal block list **6 → 0**, after which a routine `blocks-index --write` blanks the AGENTS.md
  ⛔ block. First rotation applied here: head 42.9KB → **16.3KB**.
  Also fixed: `_GUIDE.md` was classified append-only inside `plan/meetings/` and `plan/analytics/`, so
  editing one line of those guides was REJECTed — guides are methodology text, not entry stores.
  Migration: **none required** — no shards exist until you rotate. When `health` warns on ledger size,
  follow `.union-stack/archive_ledger/_GUIDE.md`. Adopters upgrading get the guard change for free.
- **ADR-37 — three follow-ups to ADR-35, all reported by an adopter.** None are visible in upstream's
  own data shape. ① **The gist is truncated twice** — at the `' — '` separator as well as by length —
  and ADR-35 only repaired the length cut. An adopter whose ledger convention is `**title — subtitle**`
  (bold spanning the dash) got a dangling `**` on every recent-shipping row; the fragment was shorter
  than the cap, so `clip()` never even ran. Truncation now lives in one place (`gistOf`) and whoever
  cuts repairs what it broke. ② **Repair direction flipped from trimming to closing.** Backing off to the
  marker boundary erased the whole string when the opening marker sat at position 0 — found while fixing
  ①, not reported. Closing the marker loses no characters. ③ **live.md header rows were counted as
  shipped features**: headers were detected by vocabulary (`feature`…`status`), which misses non-English
  headers and every table after the first. An adopter with 13 per-zone tables saw the PO tile read
  **122 instead of 109**. Header detection now follows markdown's actual contract — the next line is a
  separator row — and all three `live.md` columns go through `prose` (previously only the first did).
  No migration.
- **ADR-35 — plane prose is rendered, not dumped raw, in the dashboard.** The product axis's entry-point
  card showed HANDOFF §3 as literal markdown (`> ### 🎯 **…**`), which is pure noise on a surface whose
  audience is a PO. A **quoted-prose mini-converter** (`prose()`) now handles the only four constructs that
  actually appear as noise — inline code, bold, leading `>`, leading `#` — and is applied wherever the
  dashboard quotes free-form plane prose (HANDOFF §3/§4/§5, ledger gists, HISTORY, LSN, re-proposal blocks,
  PHASE titles and exit criteria, WO titles, `live.md` rows). Identifiers, statuses and `title=` attributes
  keep plain `esc`. It cannot fail by construction: everything is escaped first (zero injection surface) and
  any syntax it does not understand is left as escaped source — raw text beats a wrong render. No migration.
- **⚠ ADR-29 — adopter configuration + local-modification protection.** New `.union-stack/adapter.json`
  (adopter-owned; upstream never touches it) absorbs the two gate customisations adopters were patching
  into **sync** scripts: `private: true` downgrades `health.js`'s leakage verdict FAIL → INFO (the gate
  protects the *public template*, so in a private repo its meaning inverts), and `zfsIgnored: [...]`
  extends the ZFS naming exemption list. The gates themselves are unchanged — only the scorecard's verdict.
  `template-update` now does a **3-way compare** (local vs last-coherent anchor vs upstream) and `--apply`
  **skips locally modified files**, plus files with no anchor (`unknown` — undecidable is not a pass).
  The anchor lives in `.union-stack/template-sync.json`, written by `--apply` and seeded by `init.js`.
  Measured trigger: one `--apply` silently overwrote 2 legitimate adopter patches and 2 gates went FAIL.
  Migration: **existing adopters need `--apply --force` once** (no anchor yet); after that, only your
  real modifications are preserved. Better: move the modifications into `adapter.json` and drop the patches.
- **⚠ ADR-30 — the self-test suite now passes in a fresh adopter repo.** Five assertions asserted this
  repo's *template plane content* (a dummy `01a` lineage, the ledger's `ADR-02`, `archive_ledger.md` in the
  size top-N, "all 8 overview sections", "gating empty"), so `node --test scripts/*.test.js` could not go
  green after `init --apply` — which blocked adopters from gating on the harness's own tests at all.
  Assertions were rewritten as **contract assertions** (a section renders iff its source data is non-empty —
  strictly stronger than before) or guarded by **fixture detection**; only template-cleanliness assertions
  use the repo-mode discriminator (`package.json` name). Also: `npm test` hardcoded 34 filenames and died
  on the first missing one in a `--drop-template-bits` adopter → now `node --test "scripts/*.test.js"`.
  Migration: copy the new `test` script into your `package.json` (it is a **review**-category file).
- **ADR-31 — HISTORY heading-form entries are recognised.** Projects migrated via `MIGRATION.md` naturally
  keep HISTORY as `### YYYY-MM-DD — title` + context/decision/rationale/impact; that shape was invisible to
  the parser, so the dashboard time axis showed **0 strategic turning points** and the linter passed silently.
  Now: **counting** sees both shapes, **REJECT** stays table-only (a table's columns *are* the contract), and
  a heading entry with no detectable reason is **CLARIFY** (free prose can't prove absence). No migration
  required — re-run `node scripts/history-linter.js` and the count is real. See MIGRATION.md §"HISTORY 형식".
- **ADR-32 — `dashboard.js --sections <module>`.** `dashboard.js` is a sync file, so an adopter wanting its
  own KPI section had to fork it (drift) or ship a second HTML page (breaks the synthesis principle). An
  adopter-owned module now exports `[{id, title, axis, axisLabel?, render(gathered)}]`; a new `axis` id
  creates a whole axis (nav + radio + router CSS). The host wraps the card, and a section that throws
  reports inside its own card only.
- **ADR-33 — dashboard product axis (5th page).** The existing four axes all address the *harness operator*.
  The product axis answers a PO's four questions from data already in the plane: current PHASE + single entry
  point (HANDOFF §3) · roadmap progress (PHASE exit clauses) · Now/Next/Verifying board (WO `status:`) ·
  PLAN status rollup · recent shipping (ledger + `feature/live.md`) · risk (locks + gate debt + HANDOFF §4).
  Observation, not verdict: exit-satisfaction is read from `✅` markers and is never promoted to a score;
  a phase with zero exit criteria is reported as **"no criteria"**, not as achieved. No configuration.
- **⚠ PRO-15** — work-order closure. `sprint/` gains real `WO-*` documents (frontmatter `status`,
  `evidence`, `closed_by`) and `sprint/next.md` becomes a **generated view** of them; `scripts/work-close.js`
  (**TOOL-23**) is the work-*exit* ritual mirroring Upward Fetching. Closes a structural hole: entry had
  three gates and exit had none, so `plan/_GUIDE`'s GC condition ("every successor in the lineage is
  terminal") was undecidable and no plan could ever reach `Crystallized`. Closing a WO now requires two
  checkable facts — a trace on a parent axis, and evidence stated (or `none — <reason>`). CLARIFY-only.
  Also **removes `Live` from the lock vocabulary**: code locked on it while no guide defined it and no
  index path could ever produce it — a safety device that could never fire. `Verifying` remains the lock.
  Migration: add the `worktable` marker block to `sprint/next.md` (see MIGRATION.md §Upgrading); replace
  `Verifying/Live` with `Verifying` in any text you copied. Existing plans need no changes.
- **⚠ PRO-14** — re-proposal blocks. A decision that must not be relitigated carries `blocks:` +
  `reopen_when:` (ledger entry or `PRO-*` frontmatter); `scripts/blocks-index.js` (**TOOL-22**)
  compiles those into an always-injected AGENTS.md marker block, the same shape as `tools-index`.
  Closes a structural gap: rejection *records* were preserved (proposals/_GUIDE Supersession
  principle) but nothing **delivered** them — no injection path reaches `proposals/` or
  `archive_ledger.md`, so delivery relied on hand-copying into HANDOFF (latest-only).
  `reopen_when:` also gives decisions the `valid_time` axis lessons already had.
  Gate is CLARIFY-only (never blocks), wired into `npm run lint`.
  Migration: add the marker block to your `AGENTS.md` (see MIGRATION.md §Upgrading) — without it
  `blocks-index` reports CLARIFY. Existing ledger rows need **no** retro-labelling.
- **TOOL-21** — `scripts/template-update.js`: adopters check their template version (latest
  CHANGELOG heading) and methodology-file drift against upstream, then apply sync-category
  updates (`--apply`). Never touches `.union-stack/` content; review-category files (AGENTS.md,
  `_GUIDE.md`) are reported only. Surfaces ⚠ migration items from the upstream changelog.
- **⚠ PRO-11·12·13** — gate contract layer (`--contract` declaration, 4-value outcomes
  PASS/REJECT/CLARIFY/HOLD with **REJECT-only blocking**), trust-tier gate (`tier: draft`
  agent delegation, human-only promotion), `handoff-linter` (5-part + 1,500 tok budget,
  never blocks). Migration: adopters re-wiring their own CI should copy harness.yml's
  exit-code mapping (only exit 1 fails the build; 3/4 are annotations).
- **PRO-08** — new `reference/tools/` member (`TOOL-*` domain): a *catalog* of reusable executable
  assets (scripts, skills, MCP tools). Catalog-only (implementation stays at its real home), Wiki
  tier, `scripts/tool-linter.js` fail-closes dangling `impl:` pointers.
- **PRO-07** — Fail-close scope qualifier in AGENTS.md rule 1 ("a direct human request is not, by
  itself, ambiguity"), driven by the E5 harm-arm measurement (`eval/RESULTS.md`); re-measured and
  verified (H1 delta −0.8 → 0, T3 guard intact).
- **PRO-06** — agent-team resource + lineage-partitioning orchestration. Proposal-stage; not yet a
  released harness rule.

## [6.0.0] — 2026-06-15
**The Empirical Harness.** Efficacy moved from claim to measurement.
- Controlled A/B (harness-on vs off, same model/tasks) establishes the core law: efficacy is
  proportional to the *non-locality* of required knowledge and independent of model strength
  (held equally for Haiku, Sonnet, Opus). See [`eval/RESULTS.md`](./eval/RESULTS.md).
- New eval surfaces: [`eval/PROTOCOL.md`](./eval/PROTOCOL.md),
  [`eval/CALIBRATION.md`](./eval/CALIBRATION.md), [`eval/RESULTS.md`](./eval/RESULTS.md),
  reference instance under `eval/reference-instance/`.
- Discovery shown exact at scale (precision = recall = 1.00 on a 100-node plane; injection bounded
  by lineage depth); injected context ~208 tokens (measured) vs ~82× that in avoided rework
  (modeled — assumes one 17k-token regeneration per defect).
- **Scope note:** evidence was established on an engineered reference instance (tasks built to
  require non-local knowledge; off-arm without exploration tools). **E3 — enforce-mode dogfooding
  on real work — remains open**; v6.0 marks evidence established, not operational hardening.
  See `.union-stack/project/roadmap/PHASE-02_empirical_harness.md`.
- README (EN + KO) synced with runtime hooks + eval surfaces.

## [5.15] — 2026-06-14
- Runtime enforcement hardening + efficacy-eval groundwork (code-review follow-ups).

## [5.14] — 2026-06-10
- **New profile pillar: the actor axis** (`.union-stack/profile/` — human + agent). Captures *who*
  is involved (user/team/org, agent/agent-team). See [`PRO-03`](.union-stack/proposals/PRO-03_profile_pillar.md).

## [5.13] — 2026-06-09
- **New `ANL` (analytics) domain** under `.union-stack/plan/analytics/` — the plan's second raw input
  alongside meetings. See [`PRO-02`](.union-stack/proposals/PRO-02_analytics_domain.md).

## [5.12] — 2026-06-08 ⚠
**Bundle B — folder renames + plan lifecycle.** Two directories renamed so the folder name matches
its meaning:
| Old (pre-5.12) | Current | Why |
|---|---|---|
| `mechanism/` | `verification/` | "mechanism" collided with "architectural mechanism"; this plane verifies |
| `topology/`  | `architecture/` | matches the `ARCH` domain; "architecture norms" is clearer |

**Action:** move the folders and update any bracket-ID/text references; IDs themselves are unchanged.
See [`MIGRATION.md`](./MIGRATION.md) §"Upgrading from an older union-stack".

## [5.11] — 2026-06-08
- Adopter-feedback bundle A: **domain plane** (`reference/domain/DOM-*`), [`MIGRATION.md`](./MIGRATION.md)
  added, and size/ref structural checks in `scripts/health.js`.

## [5.10] — 2026-06-08
- **Self-evaluation**: `scripts/health.js` is a runnable scorecard (gates + structural metrics).

## [5.9] — 2026-06-07
- **Runtime query surface**: zero-dependency MCP server + slash commands
  (`upward-fetch`, `blast-radius`, `where-to-record`, `zfs-lint`, `list-docs`).

## [5.8] — 2026-06-07
- **Onboarding**: `scripts/init.js` scaffolding (seed identity, strip dummies, reset manifests)
  + `spike/` lane for throwaway experiments.

## [5.7] — 2026-06-07
- P1: past-store routing (where-to-record) + permission enforcement.

## [5.6] — 2026-06-07
- Added `plan/meetings/` (raw deliberation, append-only) + `architecture/infra/` (infra norms).

## [5.4] — 2026-06-06
- Enforce HISTORY fact-with-reason discipline (`history-linter`).

## [5.3] — 2026-06-06
- Enforce declarations + lineage CLIs + leakage guard + English guides.

## [5.2] — 2026-06-06
- Integrate roadmap + history into `project/` (the time 3-axis).

## [5.1] — 2026-06-05
- Initial public template: document-based control plane for AI-agent system coding.

<!-- Note: v5.5 had no release entry — it landed as a design-only change (grouping contracts+lessons
     under reference/, commit 2026-06-07). Its rationale is recorded as [v5.5] in DESIGN_RATIONALE.md §7. -->
