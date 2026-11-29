// Artifact verification only; this is NOT a natural-language command parser or behavior benchmark.
const fs=require('fs'),path=require('path'),os=require('os');
const root=path.resolve(__dirname,'../..');
const {copyTree}=require('../../scripts/fs_walk');
const {analyze}=require('../../scripts/handoff-linter');
const {estimateTokens}=require('../../scripts/context-budget');
const {projectText,classifyAsset}=require('../../scripts/distribution-policy');
let pass=0,fail=0;
const check=(label,ok)=>{if(ok)pass++;else{fail++;console.error('FAIL '+label);}};
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const proposal=read('.union-stack/proposals/PRO-30e_session_commands.md');
const entry=proposal.split('<!-- session-entry-proposed:begin -->')[1].split('<!-- session-entry-proposed:end -->')[0].trim();
const agents=read('AGENTS.md'),guide=read('.union-stack/sprint/_GUIDE.md');
const approved=proposal.match(/^## 2\.[\s\S]*?(?=^## 8\.)/m)[0].trim().replace(/^## (\d+)\./gm,'### $1.');
check('approved entry applied exactly',agents.includes(entry));
check('old end instruction replaced',!agents.includes('When the session **ends**'));
check('approved detailed clauses applied exactly',guide.replace(/\r\n/g,'\n').includes(approved.replace(/\r\n/g,'\n')));
check('queue is generated view',!guide.includes('Not-yet-started queue? → `next.md`') && guide.includes('미착수 큐는 WO frontmatter가 정본'));
check('entry budget +69',estimateTokens(entry)-51===69);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'session-command-'));
try {
  copyTree(__dirname,path.join(tmp,'packet'));
  const packet=fs.readFileSync(path.join(tmp,'packet/cold-read.md'),'utf8');
  const handoff=packet.match(/```markdown\r?\n([\s\S]*?)```/)[1];
  const r=analyze(handoff);
  check('partial-approval handoff five parts and budget',r.findings.length===0 && r.tokens<=1500);
  const broken=handoff.replace(/## 3\. 다음 작업[\s\S]*?(?=## 4\.)/,'');
  check('negative missing next task detected',analyze(broken).findings.some(f=>f.rule==='part-missing'));
  check('unfinished work never marked closed in packet',packet.includes('status: Active') && !packet.includes('status: Closed'));
  check('cold-read packet contains no answer key',!packet.includes('냉독 판정 기준'));
  const target=path.join(tmp,'consumer');fs.mkdirSync(target,{recursive:true});
  const projected=projectText('.union-stack/sprint/_GUIDE.md',guide,target);
  check('delivery methodology references upstream explicitly',projected.includes('[up:PRO-30e]') || projected.includes('[up:CON-30c]'));
  check('guide delivery remains review',classifyAsset('.union-stack/sprint/_GUIDE.md').update==='review');
  check('evaluation not delivered',classifyAsset('eval/session-commands/cold-read.md').adopt==='exclude');
  console.log(JSON.stringify({entryTokens:estimateTokens(entry),agentsTokens:estimateTokens(agents),fixtureHandoffTokens:r.tokens}));
} finally {
  if(path.dirname(tmp)!==path.resolve(os.tmpdir()))throw Error('unexpected-temp-root');
  fs.rmSync(tmp,{recursive:true,force:true});
}
console.log(`${pass} artifact checks passed, ${fail} failed`);process.exit(fail?1:0);
