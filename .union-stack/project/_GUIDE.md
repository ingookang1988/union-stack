# project/ — Frame (boundary) + unified time-3-axis layer guide

> **Layer:** Frame (Boundary). Not a cell of the grid, but the boundary that defines "what this project is."
> **Permission:** Schema (human edits only, agent read-only) *(New docs here may be authored by the agent as `tier: draft` with no approval — zero normative force until a human promotes them. [PRO-12])*
> **Change velocity:** identity is near-immutable; the children (roadmap·history) each move at their own pace.

## Three time axes in one folder (core design)
Skimming the single `project/` folder gives you the project's past, present, and future.
But as three files in one *folder*, not one *file* — they move at different velocities, so they are split.

- **Present** → `IDENTITY_example.md` (identity: what it is, the boundary, domain vocabulary)
- **Future** → `roadmap/` (where it's heading: milestones & gates. a child of project)
- **Past** → `HISTORY.md` (where it came from, and where not to return: major turning points)

## What goes in (IDENTITY = present)
- Identity: the problem solved, reason to exist, core concept (tech-whitepaper) → the agent's boundary discriminator
- Boundary: in/out of scope / Domain vocabulary: the project's own terms → the agent's vocabulary dictionary

## What stays out
- Implementation detail, work status, changing figures → other pillars.

## roadmap/ (future) — a child of project
- Milestones (PHASE-*) · transition gates (GATE-*). The macro direction.
- roadmap is not an independent pillar but "the future extension of identity," so it lives under project.

## HISTORY.md (past) — the ledger of major turning points
- **Goes in:** project-level strategic turning points — pivots, dependency adopt/drop, architecture overhauls.
- **Difference from archive_ledger:** archive_ledger is the *tactical past* (task-level ADRs, bound to ZFS IDs).
  HISTORY is the *strategic past* (the evolution of the project's direction). HISTORY is the higher layer that
  further compresses and promotes the ledger.
- **Use:** ① read the past to understand the present project·roadmap ② anti-regression (block returning to an abandoned direction).

### HISTORY listing discipline (so anti-regression doesn't degrade into anti-progress)
1. **Fact + reason are a pair. A fact without a reason cannot be listed.**
   "Dropped A" (poison) ✗  →  "Dropped A — not for performance but a licensing issue" (context) ✓
   With the reason, the agent can judge "the license is free now, so re-evaluation is possible."
2. **A warning, not a ban.** Not "don't do this" but "this is how it went before, so *consider it*." Final call is in the present context.
3. **Limited authorship.** Major turning points only. Distinct from day-to-day work decisions (→ archive_ledger).
   Listed by a human directly, or via proposals/ (no auto-accretion — like lessons, dumping anything in is poison).

> Rule 1 is **enforced**, not just declared: `node scripts/history-linter.js` Fail-closes (exit 1) on any
> turning point whose reason cell is empty. (No-op when HISTORY.md is absent — history accretes over time.)

### After a turning point — the retroactive review ([PRO-31])
Listing a decision changes nothing by itself: earlier documents keep reading as current, and Upward Fetching keeps
injecting them. So a decision that **invalidates earlier documents** (a pivot here, or any ADR/PRO) is followed by one review:
1. **Declare** what it touches on the decision record — a ledger meta row `  - [ADR-N] affects: "PLAN-01a, ARCH-02"`
   (same grammar as `blocks:`) or proposal frontmatter `affects: [...]`. A HISTORY row cites its ADR; the declaration lives on the ADR.
   Most tactical decisions declare nothing.
2. **Collect** candidates: `node scripts/decision-sweep.js <decision ID>` ([TOOL-38], read-only) — declared documents, their
   blast radius, and documents citing them. The agent may preview with `--affects` before the declaration is written.
3. **A human fills the disposition column**: keep / edit / supersede / archive. An empty cell is *pending*, not "keep".
   A citation is a mention, not proof of dependency — the table lists candidates, it does not judge.
4. **Apply only what was judged**, under the usual permission tiers:
   - editable document superseded → its frontmatter `status: Superseded` + `superseded_by: <decision ID>`; the body stays.
   - append-only record (meeting, analysis) superseded → never edit it; add a ledger meta row
     `  - [ADR-N] supersedes: "MTG-01a, ANL-02"` and the index derives the status.
   - archive = supersede, then move to that domain's `archived/`. Nothing is deleted — the reason it was dropped is the anti-regression evidence.
5. **Keep the filled table** as an `ANL-*` record (append-only) sharing the lineage of the main affected plan.
6. Regenerate views (`work-close --table --write`) and carry the count of pending rows in HANDOFF.

A superseded document is still loaded as context, flagged `⚠ superseded by [ID]` — a warning, not a ban (rule 2 above).
No automatic rewrite, ever: which documents a decision really invalidates is a judgement ([ADR-12]).

## Direction interview — filling identity and roadmap from what already exists ([PRO-35] ⓪)
A project adopted onto this harness often has plans and work orders but an identity file still full of TODOs and no
active phase. Then nothing can say what a batch of work is *for*. `node scripts/direction-check.js` reports the facts
(example markers left in identity, active phases and their exit gates, plans connected to no phase) and never judges.
When it reports gaps, a human and the agent fill them **in the adopting project** — the template repository itself
keeps its example identity and does not run this.

1. **One question at a time, never a blank one.** The agent first drafts an answer from existing plans, HANDOFF and
   recent decisions, marks it as an inference, and asks the human to confirm or correct it.
2. **Order**: one-line definition and in/out of scope → next milestone and its exit gate → for each candidate plan,
   which phase it serves (unconnected plans: exclude, hold, or open a new phase) → what the project will *not* do.
3. **Answers are written as `tier: draft` documents only** ([PRO-12]). Promotion to Schema is the human's.
4. **Deferring is allowed.** The bundle then carries `direction: "unconfirmed — <reason>"` and the round record shows it.

Two entry points: right after `init`, and before proposing a run bundle (`sprint/_GUIDE` → WF).

## How to use
- Inject IDENTITY once at session start. Reference roadmap·HISTORY when direction judgment / anti-regression is needed.

## GRANTS.md — standing Schema-edit stamps ([PRO-09])
- **Goes in:** rows granting an agent *ongoing* edit rights to a narrow Schema scope, so it can keep editing
  without re-asking each time (it cites `Approved-by: GRANT-id` and `permission-guard --strict` checks coverage).
- **Human-owned** (it is itself Schema — an agent adding its own grant would be self-authorization, blocked).
  Keep scopes minimal, record rationale, delete the row to revoke. Not a lifecycle store — just the grant list.

## Files
- `IDENTITY_example.md` — dummy (present). Replace with your real project after cloning.
- `roadmap/` — future direction (child folder).
- `HISTORY.md` — the ledger of past turning points.
- `GRANTS.md` — standing Schema-edit stamps (human-owned; empty/example in the template).
