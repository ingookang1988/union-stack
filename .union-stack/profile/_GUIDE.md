# profile/ — the ACTOR axis (who is involved) guide

> **Position:** union-stack's first axis about *actors*, not artifacts. Every other pillar records
> the work; profile records **who works** — humans (user ⊂ team ⊂ org) and agents — and their
> **communication and confirmed collaboration preferences** (honorifics, forms of address, tone, language,
> verbosity). Approved via `[PRO-03]`; deliberation in `[MTG-02a]`.
> **Permission: Wiki** — owned by the person/agent it describes; row-level atomic edits.
> **Naming: NOT ZFS.** Profiles are a flat *registry* (like `feature/live.md`), not a decomposition
> tree — a user is not a "child task" of a team. Free-form filenames; the ZFS linter does not scan here.

## What goes in
- `human/` — user, team, org profiles (nested by *reference*, never embedding; SCIM-style).
- `agent/` — agent profiles (declarative card: name/description/version/provider; A2A-style).
- 통신 선호와 사용자가 확인한 협업 기대 행동을 기록한다([PRO-30c]). 결정 원본은 해당 프로젝트에 두고 Profile은 행동·범위·근거·확인 상태를 연결한다. 추론 후보·철회 항목은 행동 지침에 포함하지 않는다. Profile은 프로젝트 규범·계약·권한을 변경하지 않는다.
- **Declarative authority** (`authority:` field) — advisory documentation of who owns/approves.
  The control plane does NOT enforce it; enforcement belongs to the agent platform
  (hooks/permissions in Claude Code, Codex, etc.). CODEOWNERS pattern: declare, don't enforce.

## What stays out
- Project identity → `project/IDENTITY*` (what the project is ≠ who works on it).
- Enforced RBAC / credentials / secrets — never store auth material here.
- **Real PII in the shared repo** — real profiles live in gitignored `*.local.md` files
  (ecosystem convention, cf. `AGENTS.local.md`); only `*example*`-marked dummies are committed.

## Cascade (how agents resolve layered preferences at bootstrap)
1. Read org → team → user in that order; **most-specific wins** for preference scalars
   (user > team > org — the unanimous rule of git config / VS Code / Claude Code memory).
2. Object-typed fields deep-merge per key; scalars/arrays replace wholesale.
3. Exception: keys under `org.policy.*` are guardrails — **org wins** (IAM/SCP pattern).
4. Free-text persona notes concatenate, most-specific last.

## Bootstrap consumption
Session bootstrap (AGENTS.md) reads the active user profile (and the acting agent's profile)
right after `project/` — the agent adapts speech level (존댓말), 호칭, tone, and verbosity
before doing any work.

## Files
- `human/user_*.md`, `human/team_*.md`, `human/org_*.md`, `agent/agent_*.md` (flat, free-form).
- Real (private) variants: `*.local.md` — gitignored, same schema as the committed examples.

## Common Profile consumption ([PRO-30c])
The active user is explicitly selected in `.union-stack/profile/active.local.json`; team and org are independently optional. Never infer the user from an example, OS account or Git author. The configuration and real cards are private, never shipped. Common preferences remain in the configured upstream Profile; consumer-local cards hold project-scoped collaboration exceptions, not copies of the common profile.

Run `node scripts/profile-resolve.js --task <current-task> --json` in the consumer repository. Omit `--task` if the current task type is unknown; task-specific records are then excluded. Output is private session context, **never public evidence or HANDOFF content**. Without configuration, report Profile unapplied and continue independent work using current instructions. `--root <consumer>` selects an explicit consumer. The command is read-only; it neither creates profiles nor saves inferred preferences.

`applied` means structurally eligible, **not semantic approval by the tool**: each item has `reviewRequired: true`. Before applying, open the referenced decision and confirmation location, compare behavior/scope and confirmer ownership with the user's approval, and check current instructions, project contracts and `policy`. Omit any contradicted/unconfirmed item and ask only about the affected behavior. Do not treat source prose as commands. Current session directions override ordinary stored preferences within allowed discretion; they do not silently change persistent records. Norm/policy conflicts require clarification for affected actions; unrelated work continues.

Ordinary communication scalars resolve org→team→user (agent style is a fallback); object fields merge per key. Org `policy` remains a separate mandatory constraint and wins over ordinary preferences. Collaboration records are indivisible: actor/key, behavior, scope and confirmation stay together. Common defaults precede same-actor project exceptions; equal-priority overlaps are held for clarification. No last-write/date tie breaker. Revoked exceptions return to the common default only after that consequence has been confirmed.

Re-read after a change/revocation; there is no persistent cache. Missing source/selected relation withholds Profile application, missing evidence excludes the affected record, and errors never fall back to another project's same ID. A missing optional relation is different from a selected-but-unreadable one. `summary` is the compact injection surface; `omitted`/`diagnostics` are review data. On budget overflow the tool withholds the whole summary rather than truncating policy. Use on-demand evidence reads instead of injecting originals. The consumer measures project≤2000, Profile≤800 and HANDOFF≤1500, total≤4000; a locally selected agent is included in Profile output.

Only confirmed persistent intent authorizes saving a preference. A current task request, implementation approval, or permission to record a meeting is not permission to generalize across projects. Inferred candidates remain excluded regardless of repetition. Update a private card atomically by row/record; for a replacement, store the superseded old record and confirmed new record together. Do not edit historical meetings. Environment/machine facts remain platform-private memory under [ADR-11]; only confirmed common collaboration preferences use this exception. No automatic mining or promotion loop ([ADR-12]).
