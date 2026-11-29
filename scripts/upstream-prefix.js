#!/usr/bin/env node
// scripts/upstream-prefix.js
// 배포 접두([PRO-27] ①) — 상류 문서(설문 정본·키트 안내·review 파일)를 어답터로 옮길 때 모든 브래킷 ID 참조에
// `up:` 을 붙인다(`[PRO-27]` → `[up:PRO-27]`). 멱등. 로직은 ref-linter.prefixUpstreamRefs(순수)에 있다.
//
// 왜: 어답터 3곳 모두 상류 ID 와 로컬 ID 가 같은 공간이라, 접두 없는 상류 문서를 그대로 옮기면 어답터의 strict 참조
// 린터가 상류 ID 를 로컬 문서로 오해소하거나 Fail-close 한다(SURVEY-02 실측 — 설문 파일 자체가 걸렸다).
//
// 접두하지 않는 것([WO-29a-13] — 어답터 보고):
//   · **파일 자신의 ID**(파일명 `DOMAIN-ID_slug.md` 에서 읽는다). 옮겨진 사본은 어답터의 로컬 문서라, 자기 제목이
//     `[up:…]` 이 되면 그 문서의 로컬 인용이 0 이 된다. 이미 잘못 접두된 사본에 다시 돌리면 제목이 되돌아온다.
//   · `--keep-local`: 지금 이 레포(현재 디렉터리)의 색인에 있는 ID. 어답터에서 사본을 정리할 때 쓴다.
//
// 실행: node scripts/upstream-prefix.js <file> [--keep-local]   → stdout
//       node scripts/upstream-prefix.js -                       → stdin → stdout (자기 ID 없음)
const fs = require('fs');
const path = require('path');
const { prefixUpstreamRefs } = require('./ref-linter');

/** 파일 경로 → 자기 ID(순수). ZFS 이름이 아니면 null. */
function selfId(file) {
  const m = String(file || '').split(/[\\/]/).pop().match(/^([A-Z]{2,6}-[0-9][0-9a-z-]*)_[^/\\]*\.md$/);
  return m ? m[1] : null;
}

function main(argv = process.argv.slice(2), root = process.cwd()) {
  const file = argv.find(a => !a.startsWith('--'));
  if (!file) { console.error('사용법: node scripts/upstream-prefix.js <file|-> [--keep-local] > out.md'); return 2; }
  const txt = file === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(file, 'utf8');
  const keep = new Set();
  const own = file === '-' ? null : selfId(file);
  if (own) keep.add(own);
  if (argv.includes('--keep-local')) {
    for (const d of require('./zfs_index').buildIndex(path.resolve(root))) keep.add(`${d.domain}-${d.id}`);
  }
  process.stdout.write(prefixUpstreamRefs(txt, { keep }));
  return 0;
}

module.exports = { main, selfId };

if (require.main === module) process.exit(main());
