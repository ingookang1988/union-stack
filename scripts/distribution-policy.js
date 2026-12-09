// scripts/distribution-policy.js
// [PRO-30] 파일 역할과 도입 경로의 공통 정책. 스크립트 목록은 ship-manifest에 위임한다.
const SEEDS = new Set([
  '.union-stack/feature/live.md', '.union-stack/sprint/next.md', '.union-stack/sprint/HANDOFF.md',
  '.union-stack/verification/derived/gap.md', '.union-stack/verification/derived/state.md',
  '.union-stack/verification/raw/evidence.md', '.union-stack/verification/raw/receipts.md',
  '.union-stack/project/HISTORY.md', '.union-stack/project/GRANTS.md', '.union-stack/archive_ledger.md',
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
  if (SYNC.has(p)) return rule('template', 'upstream', 'copy', 'copy', 'sync', 'release-asset');
  if (REVIEW.has(p) || /^\.claude\/(commands\/[^/]+\.md|skills\/[^/]+\/SKILL\.md)$/.test(p))
    return rule('template', 'adopter', 'review', 'review', 'review', 'review-asset');
  if (p === 'LICENSE') return rule('template', 'adopter', 'copy', 'review', 'ignore', 'license');
  return unknown();
}

// Only source documents are passed here. Local adopter prose must never be prefixed wholesale.
function projectText(rel, text, targetRoot) {
  // ARCH-00 ships as the same local naming contract in every plane.
  let out = require('./ref-linter').prefixUpstreamRefs(text).replace(/\[up:ARCH-00\]/g, '[ARCH-00]');
  if (rel === 'AGENTS.md') {
    const tools = require('./tools-index'), blocks = require('./blocks-index');
    out = tools.inject(out, tools.buildIndex(tools.gather(targetRoot))) || out;
    out = blocks.inject(out, blocks.buildIndex(blocks.gather(targetRoot))) || out;
  }
  return out;
}
module.exports = { classifyAsset, projectText, SEEDS };
