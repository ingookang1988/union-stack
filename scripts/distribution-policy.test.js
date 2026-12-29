const { classifyAsset, projectText } = require('./distribution-policy');
let pass = 0, fail = 0;
function check(label, cond) { if (cond) pass++; else { fail++; console.error(`FAIL ${label}`); } }
const manifest = { shipped: ['scripts/a.js', 'scripts/a.test.js'], upstreamOnly: ['scripts/eval.js'] };
const c = (p, more = {}) => classifyAsset(p, { manifest, ...more });
check('shipped uses manifest', c('scripts/a.js').update === 'sync');
check('upstream script excluded', c('scripts/eval.js').init === 'exclude');
// 연구 폴더에는 도입 프로젝트의 문서도 있을 수 있다. 지정한 이전 공동 연구만 제외한다.
{
  const notes = ['01', '02', '03', '04', '05', '06'].map(n => 'research/notes/union-stack_parallel_step' + n + '.md');
  const records = [...notes, 'research/responses/union-stack_mcp_preflight_reply.md',
    'research/responses/union-stack_parallel_research_reply.md'];
  const local = ['research/notes/union-stack_parallel_step07.md', 'research/responses/other.md',
    'research/notes/local.md', 'other/' + notes[0], notes[0] + '.bak'];
  for (const file of records) {
    const policy = c(file);
    check(file + ' upstream only', policy.role === 'upstream' && policy.owner === 'upstream' &&
      policy.init === 'exclude' && policy.adopt === 'exclude' && policy.update === 'ignore');
  }
  const ops = require('./init').planOps({ files: [...records, ...local], manifest });
  check('initialization excludes exactly the eight upstream records',
    JSON.stringify(ops.filter(o => o.op === 'delete' && o.upstreamOnly).map(o => o.path).sort()) ===
      JSON.stringify([...records].sort()));
  check('unlisted research files still stop initialization', local.every(file =>
    c(file).role === 'unknown' && ops.some(o => o.path === file && o.op === 'hold') &&
    !ops.some(o => o.path === file && o.op === 'delete')));
}
check('unknown script not shipped', c('scripts/local.js').role === 'unknown');
check('absent manifest not implicit shipment', classifyAsset('scripts/a.js').update === 'ignore');
check('actual upstream records excluded in every route', ['.union-stack/proposals/PRO-30_boundary.md', '.union-stack/sprint/WO-30a-1_contract.md', 'eval/PROTOCOL.md'].every(p => c(p).init === 'exclude' && c(p).adopt === 'exclude' && c(p).update === 'ignore'));
check('private wins over example and plane rules', ['.union-stack/profile/human/user_example.local.md', 'eval/private/census.json'].every(p => c(p).role === 'shared-use' && c(p).init === 'preserve' && c(p).update === 'ignore'));
check('seed not updated', c('.union-stack/sprint/HANDOFF.md').init === 'seed' && c('.union-stack/sprint/HANDOFF.md').update === 'ignore');
check('guide projected, never sync', c('.union-stack/plan/_GUIDE.md').adopt === 'project' && c('.union-stack/plan/_GUIDE.md').update === 'review');
check('upstream card follows impl', c('.union-stack/reference/tools/TOOL-99_eval.md', { impl: 'scripts/eval.js' }).init === 'exclude');
check('shipped card projected', c('.union-stack/reference/tools/TOOL-99_asset.md', { impl: 'scripts/a.js' }).init === 'project');
check('template guard opt-in review', c('.github/workflows/template-guard.yml').update === 'review');
check('project references only once', projectText('guide', '[PRO-30] [up:PRO-30]', '.') === '[up:PRO-30] [up:PRO-30]');
check('shared naming contract stays local', projectText('guide', '[ARCH-00] [PRO-30]', '.') === '[ARCH-00] [up:PRO-30]');
// 어답터 보고([WO-29a-13]): 배송되는 카드는 어답터의 **로컬 문서**다 — 자기 ID 제목과, 함께 배송되는 다른 카드의 ID 는 상류 참조가 아니다.
{
  const card = projectText('.union-stack/reference/tools/TOOL-25_dashboard.md', '# [TOOL-25] dashboard\n[TOOL-04] [TOOL-26] [PRO-17]', '.');
  check('projected card keeps its own ID', card.startsWith('# [TOOL-25] dashboard'));
  check('projected card keeps IDs of other shipped cards', card.includes('[TOOL-04]') && !card.includes('[up:TOOL-04]'));
  check('projected card prefixes upstream-only cards and proposals', card.includes('[up:TOOL-26]') && card.includes('[up:PRO-17]'));
  check('naming contract projection keeps its own heading', projectText('.union-stack/architecture/ARCH-00_zfs_naming.md', '# [ARCH-00] ZFS\n[PRO-30]', '.') === '# [ARCH-00] ZFS\n[up:PRO-30]');
}
check('unsafe path unclassified', c('../scripts/a.js').role === 'unknown');
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
