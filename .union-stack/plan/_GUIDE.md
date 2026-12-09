# plan/ — contract × action (tactical planning) guide
> **Grid:** contract (agreed) × action. **Permission:** Schema (human-owned, planning isolated). *(New docs here may be authored by the agent as `tier: draft` with no approval — zero normative force until a human promotes them. [PRO-12])*
> **Change velocity:** frequently created/destroyed — hence split from immutable norms (entropy isolation).

## Goes in: "what we agreed to do." Feature-level requirements & intent.
## Stays out: immutable norms (→ .union-stack/architecture), work tracking (→ .union-stack/sprint).
## Lifecycle (status field is the SINGLE source of truth): Draft → (Reserved →) Active → Verifying → Crystallized.
##   The frontmatter `status:` is canonical — tooling reads it (e.g. blast-radius locks on Verifying).
##   Do NOT encode lifecycle in directories too (that would duplicate the fact → drift).
##   Crystallized is not immediate deletion. Only after every successor in the lineage is terminal and a
##   grace period passes does GC crystallize the decision into archive_ledger and remove the plan (GC guard).
##   Superseded ([PRO-31]): a plan a later decision invalidates ends as `status: Superseded` + `superseded_by: <decision ID>`
##   instead — also terminal (it satisfies the GC condition for its parent), body untouched, still loaded as context with a
##   warning. Set it only as the judged outcome of a retroactive review (`project/_GUIDE.md`), never by inference.
##   `meetings/` and `analytics/` are append-only, so they are superseded from the decision's side (ledger meta row
##   `supersedes:`), not by editing the record.
##   Reserved ([PRO-32]): the plan's content is **agreed** but its start waits on a condition (a client request, a
##   prerequisite, capacity). It is neither active nor terminal — a third, *waiting* state. Write
##   `status: Reserved` + `start_when: "<what must be true to start>"` (always — a reservation with no condition is
##   indistinguishable from neglect) and optionally `review_by: <YYYY-MM-DD>` (when to re-check it, not a start date).
##   Draft = still deciding the content; Reserved = decided, not started. Do not use Draft plus "(on hold)" in the title.
##   Reserving and starting (Reserved → Active) are **human decisions**: tools only ask. `health` lists reservations,
##   overdue reviews and "ready to judge" plans whose `start_when` cites only finished documents; `work-close --table`
##   asks about a missing condition or work already started under a reserved plan; Upward Fetching flags a reserved
##   ancestor. A reservation whose condition will never come ends as Superseded. Plans only — not work orders yet.
##   Keep real client or contract details out of the committed plane; say "client contract signed", not who.
## Scaling (optional): when active plans pile up, move Crystallized/terminal plans into `archived/`
##   (a one-way, inert store — no status drift since archived = removed from the active set). The active
##   plan/ root stays lean; archived plans keep their ZFS ID and remain indexed. See `archived/_GUIDE.md`.
## Files: PLAN-* (ZFS). Layer planning via parent-child relations.

## Subfolders — the two raw inputs that precede a plan (both append-only, not Schema)
- `meetings/` holds `MTG-*`: pre-planning *deliberation* (who-argued-what), lineage-shared with the PLAN.
- `analytics/` holds `ANL-*`: evidence-based *analysis* (what the data/root-cause says) that backs the PLAN.
- meeting ∥ analytics : plan = raw : derived. Deliberation and analysis are **parallel** raw inputs, not
  nested — analysis often backs a plan with no meeting. See `meetings/_GUIDE.md`, `analytics/_GUIDE.md`.
