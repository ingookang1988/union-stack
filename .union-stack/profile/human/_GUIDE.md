# profile/human/ — user · team · org profiles (additive nested layers)

> SCIM-style split (RFC 7643): a minimal core **user**, a deliberately minimal **team**
> (displayName + members by *reference*), and an optional **org** layer that is additive — org fields
> never get baked into the user. User is required; team and org are independently optional references ([PRO-30c]).
> Tier: **Wiki** (each profile is owned by the person it describes). Real PII → `*.local.md` (gitignored).

## user schema (fields; all standards-backed)
| field | source precedent | meaning |
|---|---|---|
| `id`, `displayName` | SCIM | stable key · preferred display name |
| `nickName` | SCIM | the *casual* way to address ("Bob" not "Robert") |
| `honorificPrefix` | SCIM/CLDR | dedicated honorific field — never folded into the name |
| `preferredLanguage`, `locale`, `timezone` | SCIM (RFC 5646 / IANA) | language & locale |
| `verbosity` | agent-tools convention | concise / normal / detailed |
| `address` block | CLDR UTS#35 axes | see below — the 존댓말/호칭 model |
| `authority` | CODEOWNERS pattern | advisory only (owner / maintainer / contributor) |

## the `address` block (Korean honorifics — own vocabulary on CLDR axes)
No surveyed standard models 존댓말 natively, so union-stack defines the *values* and borrows the *axes*:
- `formality`: `formal` | `informal` (CLDR axis)
- `koreanSpeechLevel`: `하십시오체` | `해요체` | `반말` (own enum; 반말 covers 해체/해라체 colloquially)
- `usage_addressing`: how the agent *calls* the person (speaking TO — CLDR "addressing"/vocative)
- `usage_referring`: how the agent *mentions* the person (speaking ABOUT — CLDR "referring"/nominative)
- optional `호칭_map`: per-relationship forms of address (e.g. toward juniors vs seniors)

## team schema
`id`, `displayName`, `members[]` (user ids — by reference, never embedded), `overrides{}`
(team-level preference defaults; any user field may appear and is beaten by the user's own value).

## org schema
`id`, `displayName`, `teams[]` (by reference), optional `members[]` for direct user+org selection, `policy{}` (**guardrails — org-wins**, e.g. a language floor),
plus optional additive org-chart fields (`organization`, `division`, `department` — SCIM EnterpriseUser).

## Cascade reminder
Preference scalars: user > team > org. Objects deep-merge per key. `org.policy.*` inverts (org wins).

## Private common registry and data format ([PRO-30c])
`active.local.json` has `schemaVersion:1`, stable `projectId`, `profileRoot` (local Profile directory, relative to the config or absolute), and exact `user` id. Optional `team`, `org`, `agent` select one each; `agent` is local to the consumer. `projectRoots` maps evidence project keys to local repo roots, relative to the configuration. No network lookup. Keep all real paths and IDs out of committed examples. Profile files use frontmatter, with optional `schemaVersion:1`; legacy communication fields remain valid. Agent cards selected by the consumer need an `id`.

The data-only reader accepts JSON objects between `---` lines (JSON is a YAML subset), or simple YAML mappings, indentation lists and flow arrays/objects as in the examples. Duplicate keys, executable tags, aliases and multiline scalar syntax are rejected. Use quoted strings/JSON for complex punctuation. Free-text prose is not automatically interpreted as collaboration rules.

User is required for Profile use, but unconfigured repositories can continue ordinary development. Team/org are independently optional; selected team.members must contain user, selected org.teams must contain team when both are selected, or org.members must contain user when only org is selected. No synthetic memberships or merging all memberships.

New `collaboration` records contain `key`, `behavior`, `scope:{projects:[projectId] or ["*"], tasks:[task] or ["*"]}`, `origin:explicit|inferred`, `state:candidate|confirmed|revoked|superseded`, `evidence[]`, and for confirmed rows `confirmation:{by,at,evidence}`. Each evidence pointer has `projectId,docId,locator,revision`; revision is a commit hash or `YYYY-MM-DD[-uncommitted]`. `docId` resolves a ZFS document, ADR row or `HISTORY`; locator must identify the relevant confirmation/decision text. Commit snapshots and current locator existence are checked, while semantic meaning and changes require the caller's review. `reason` records circumstances, counterexamples or retirement reasons. `candidates` can never contain confirmed items.

Project-local user records must constrain projects to exactly the current projectId. Their confirmed collaboration records override common records with the same key; communication fields in the local card are not an unscoped override channel. A replacement carries `supersedes:{actor,key,scope}` pointing to exactly one loaded superseded record. Missing/partial replacement withholds the involved keys. Save both sides in one atomic record update. Revocation restores any remaining confirmed default only with explicit confirmation of that consequence.

Use `node scripts/profile-resolve.js --task review --json` to inspect eligible records and diagnostics. Review evidence and norms before use (profile guide). Keep records private and check `git ls-files -- .union-stack/profile` before publishing: ignore patterns do not untrack files already in Git.
