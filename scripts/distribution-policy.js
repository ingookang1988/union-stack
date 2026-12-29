// scripts/distribution-policy.js
// [PRO-30] 파일 역할과 도입 경로의 공통 정책. 스크립트 목록은 ship-manifest에 위임한다.
const SEEDS = new Set([
  '.union-stack/feature/live.md', '.union-stack/sprint/next.md', '.union-stack/sprint/HANDOFF.md',
  '.union-stack/verification/derived/gap.md', '.union-stack/verification/derived/state.md',
  '.union-stack/verification/raw/evidence.md', '.union-stack/verification/raw/receipts.md',
  '.union-stack/project/HISTORY.md', '.union-stack/project/GRANTS.md', '.union-stack/archive_ledger.md',
]);
// 공동 연구 기록은 상류에서만 보존한다. research/의 다른 파일은 계속 개별 검토한다.
const UPSTREAM_RESEARCH = new Set([
  'research/notes/union-stack_parallel_step01.md',
  'research/notes/union-stack_parallel_step02.md',
  'research/notes/union-stack_parallel_step03.md',
  'research/notes/union-stack_parallel_step04.md',
  'research/notes/union-stack_parallel_step05.md',
  'research/notes/union-stack_parallel_step06.md',
  'research/responses/union-stack_mcp_preflight_reply.md',
  'research/responses/union-stack_parallel_research_reply.md',
]);
const SYNC = new Set(['CHANGELOG.md', 'MIGRATION.md', 'DESIGN_RATIONALE.md',
  'ci/Dockerfile', 'docker-compose.harness.yml', '.github/workflows/harness.yml']);
const REVIEW = new Set(['README.md', 'README.ko.md', 'package.json', '.gitignore', '.gitattributes',
  '.mcp.json', 'CLAUDE.md', 'scripts/HOOKS.md', '.github/workflows/template-guard.yml']);
function rule(role, owner, init, adopt, update, source, reason = source) {
  return { role, owner, init, adopt, update, source, reason };
}
function classifyAsset(rel, context = {}) {
  const p = String(rel).replace(/\\/g, '/');
  const unknown = () => rule('unknown', 'adopter', 'review', 'review', 'ignore', 'unclassified');
  if (p.startsWith('/') || /^[A-Za-z]:/.test(p) || p.split('/').some(x => !x || x === '..' || x === '.')) return unknown();
  if (/\.local\.(md|json)$/.test(p) || p.startsWith('eval/private/') || p === '.union-stack/template-sync.json')
    return rule('shared-use', 'user', 'preserve', 'preserve', 'ignore', 'private');
  const m = context.manifest;
  if (/^scripts\/[^/]+\.(js|json)$/.test(p)) {
    if (m && (m.upstreamOnly || []).includes(p)) return rule('upstream', 'upstream', 'exclude', 'exclude', 'ignore', 'ship-manifest');
    if (m && Array.isArray(m.shipped) && m.shipped.includes(p)) return rule('template', 'upstream', 'copy', 'copy', 'sync', 'ship-manifest');
    // Legacy pure API compatibility only; filesystem callers provide a manifest context.
    if (context.legacyScripts && (!m || !Array.isArray(m.shipped))) return rule('template', 'upstream', 'copy', 'copy', 'sync', 'legacy-script-rule');
    return unknown();
  }
  if (SEEDS.has(p) || p === '.union-stack/adapter.json' || p === '.union-stack/project/IDENTITY_example.md')
    return rule('template', 'adopter', 'seed', 'seed', 'ignore', p.endsWith('adapter.json') ? 'adapter' : 'init-seed');
  if (p === 'AGENTS.md' || (p.startsWith('.union-stack/') && (p.endsWith('/_GUIDE.md') || p === '.union-stack/architecture/ARCH-00_zfs_naming.md')))
    return rule('template', 'upstream', 'project', 'project', 'review', 'methodology');
  if (/^\.union-stack\/reference\/tools\/TOOL-.*\.md$/.test(p)) {
    if (/example/i.test(p)) return rule('template', 'upstream', 'exclude', 'exclude', 'ignore', 'example');
    const impl = context.impl || (m && m.toolImpl && m.toolImpl[p]);
    if (impl && m && (m.upstreamOnly || []).includes(impl)) return rule('upstream', 'upstream', 'exclude', 'exclude', 'ignore', 'tool-impl');
    if (impl && m && (m.shipped || []).includes(impl)) return rule('template', 'upstream', 'project', 'project', 'review', 'tool-impl');
    return rule('template', 'upstream', 'review', 'review', 'review', 'tool-review');
  }
  if (p.startsWith('.union-stack/')) return rule('upstream', 'upstream', 'exclude', 'exclude', 'ignore', 'upstream-plane');
  if (p.startsWith('eval/')) return rule('upstream', 'upstream', 'exclude', 'exclude', 'ignore', 'upstream-eval');
  if (UPSTREAM_RESEARCH.has(p)) return rule('upstream', 'upstream', 'exclude', 'exclude', 'ignore', 'upstream-research');
  if (SYNC.has(p)) return rule('template', 'upstream', 'copy', 'copy', 'sync', 'release-asset');
  if (REVIEW.has(p) || /^\.claude\/(commands\/[^/]+\.md|skills\/[^/]+\/SKILL\.md)$/.test(p))
    return rule('template', 'adopter', 'review', 'review', 'review', 'review-asset');
  if (p === 'LICENSE') return rule('template', 'adopter', 'copy', 'review', 'ignore', 'license');
  return unknown();
}

// Only source documents are passed here. Local adopter prose must never be prefixed wholesale.
/**
 * IDs that are **local documents in the adopter** after delivery, so they must not become `up:` references:
 * ARCH-00 (the shared naming contract) and every TOOL card whose implementation ships. Derived from the ship
 * manifest, so it follows the delivery list instead of a hand-kept one. (Adopter report, [WO-29a-13].)
 */
function shippedDocIds(manifest) {
  const ids = new Set(['ARCH-00']);
  const shipped = new Set((manifest && manifest.shipped) || []);
  for (const [card, impl] of Object.entries((manifest && manifest.toolImpl) || {})) {
    const m = card.match(/(?:^|\/)(TOOL-[0-9][0-9a-z-]*)_[^/]*\.md$/);
    if (m && shipped.has(impl)) ids.add(m[1]);
  }
  return ids;
}

function projectText(rel, text, targetRoot) {
  // A delivered copy keeps its own ID (a card's title is not an upstream reference) and the IDs of documents that ship with it.
  let manifest = null;
  try { manifest = require('./ship-manifest').readManifest(require('path').resolve(__dirname, '..')); } catch { /* manifest 없음 = ARCH-00 과 자기 ID 만 */ }
  const keep = shippedDocIds(manifest);
  const self = String(rel).replace(/\\/g, '/').split('/').pop().match(/^([A-Z]{2,6}-[0-9][0-9a-z-]*)_/);
  if (self) keep.add(self[1]);
  let out = require('./ref-linter').prefixUpstreamRefs(text, { keep });
  if (rel === 'AGENTS.md') {
    const tools = require('./tools-index'), blocks = require('./blocks-index');
    out = tools.inject(out, tools.buildIndex(tools.gather(targetRoot))) || out;
    out = blocks.inject(out, blocks.buildIndex(blocks.gather(targetRoot))) || out;
  }
  return out;
}
module.exports = { classifyAsset, projectText, shippedDocIds, SEEDS };
