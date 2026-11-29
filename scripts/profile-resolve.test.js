const fs = require('fs'), os = require('os'), path = require('path');
const {execFileSync} = require('child_process');
const {copyTree} = require('./fs_walk');
const {parseProfile, parseData} = require('./profile-data');
const {resolve, resolveRecords, budgetFor, trackedPrivate, evidenceCheck} = require('./profile-resolve');
const {classifyAsset} = require('./distribution-policy');
let pass=0, fail=0;
function check(label, cond) { if(cond) pass++; else {fail++; console.error('FAIL '+label);} }
function rejects(label, fn) { let caught=false; try {fn();} catch {caught=true;} check(label,caught); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'profile-'));
const shared=path.join(tmp,'source','.union-stack/profile'), a=path.join(tmp,'a'), b=path.join(tmp,'b');
function write(file, txt) {fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,txt);}
function card(root, kind, data, name='main') {write(path.join(root, kind==='agent'?'agent':'human',kind+'_'+name+'.local.md'),'---\n'+JSON.stringify(data,null,2)+'\n---\n');}
const ref = projectId => ({projectId,docId:'MTG-01',locator:'decision-1',revision:'2026-11-03-uncommitted'});
const record = (behavior='summary first', project='*', key='review.order') => ({key,behavior,scope:{projects:[project],tasks:['review']},origin:'explicit',state:'confirmed',evidence:[ref('a')],confirmation:{by:'u',at:'2026-11-03',evidence:ref('a')}});
const user = rows => ({schemaVersion:1,id:'u',preferredLanguage:'ko',verbosity:'concise',collaboration:rows});
const config = (root,id,more={}) => write(path.join(root,'.union-stack/profile/active.local.json'),JSON.stringify({schemaVersion:1,projectId:id,profileRoot:shared,user:'u',projectRoots:{a,b},...more}));
const load = root => resolve(root,{task:'review'});
try {
  check('legacy YAML profile parses without template-only files',parseProfile('<!-- example -->\n---\nid: usr-example\naddress:\n  formality: formal # comment\n---\n').address.formality==='formal');
  check('flow and block records parse',parseData('rows:\n  - key: test\n    scope: {projects: [a], tasks: [review]}').rows[0].scope.projects[0]==='a');
  rejects('aliases rejected',()=>parseData('x: *ref'));
  rejects('unterminated flow rejected',()=>parseData('x: [a'));
  rejects('duplicate keys rejected',()=>parseData('{"id":"a","id":"b"}'));
  rejects('prototype keys rejected',()=>parseData('{"__proto__": {"x":1}}'));
  check('no setting does not select example',resolve(a).diagnostics.includes('not-configured'));
  write(path.join(a,'.union-stack/plan/meetings/MTG-01_example.md'),'---\nid: MTG-01\n---\n# decision-1\nexample approval');
  copyTree(a,b);
  config(a,'a');config(b,'b');card(shared,'user',user([record()]));
  check('two consumers read one source',load(a).applied.length===1 && load(b).applied[0]?.behavior==='summary first');
  check('selected user only',load(a).activeUser==='u');
  card(shared,'user',{...user([record()]),displayName:'Example User'});
  fs.appendFileSync(path.join(shared,'human/user_main.local.md'),'Communication: use polite speech.\n');
  check('legacy identity and communication notes retained',load(a).summary.includes('Example User') && load(a).summary.includes('polite speech'));
  card(shared,'team',{id:'t',members:['u'],overrides:{verbosity:'normal'}});
  card(shared,'org',{id:'o',members:['u'],teams:['t'],policy:{language_floor:'ko'}});
  for(const variant of [{},{team:'t'},{org:'o'},{team:'t',org:'o'}]) {
    config(a,'a',variant);const r=load(a);check('optional relations '+JSON.stringify(variant),r.activeUser==='u' && r.preferences.verbosity==='concise');
  }
  check('org guardrails retained separately',load(a).policy.language_floor==='ko');
  card(shared,'org',{id:'o',teams:'t'});check('org relation must be an array',load(a).diagnostics.includes('membership-mismatch'));
  card(shared,'org',{id:'o',members:['u'],teams:['t'],policy:{language_floor:'ko'}});
  check('semantic review explicit',load(a).applied.every(r=>r.reviewRequired) && load(a).summary.includes('project norms'));
  config(a,'a',{team:'missing'});check('missing selected relation clears partial result',load(a).activeUser===null && !load(a).summary);
  card(shared,'team',{id:'t',members:['someone-else']});config(a,'a',{team:'t'});check('membership mismatch',load(a).diagnostics.includes('membership-mismatch'));
  config(a,'a');
  card(path.join(a,'.union-stack/profile'),'user',user([record('details first','a')]));
  check('project exception A only',load(a).applied[0]?.behavior==='details first' && load(b).applied[0]?.behavior==='summary first');
  card(path.join(a,'.union-stack/profile'),'user',user([{...record('details first','a'),state:'revoked'}]));
  check('revoked override restores common',load(a).applied[0]?.behavior==='summary first');
  card(shared,'user',user([{...record(),state:'revoked'}]));check('source revoke seen without cache',load(b).applied.length===0);
  card(shared,'user',user([{...record(),state:'candidate'}, {...record(),origin:'inferred',state:'candidate'}]));check('both candidate kinds excluded',load(b).applied.length===0);
  card(shared,'user',user([record(),record('opposite')]));check('equal priority conflict excluded',load(b).omitted.some(r=>r.reason==='conflict') && !load(b).applied.length);
  card(shared,'user',user([record()]));check('unknown task does not apply review preference',resolve(b).applied.length===0);
  write(path.join(b,'.union-stack/plan/meetings/MTG-01_example.md'),'# other-location');
  check('same ID different projects never substituted',evidenceCheck(ref('a'),{a,b}) && !evidenceCheck(ref('b'),{a,b}));
  write(path.join(a,'.union-stack/archive_ledger.md'),'- [2026-11-03][ADR-01]: first-only\n- [2026-11-03][ADR-02]: second-only mentions [ADR-01]\n');
  check('ADR evidence locator scoped to actual row',evidenceCheck({...ref('a'),docId:'ADR-01',locator:'first-only'},{a}) && !evidenceCheck({...ref('a'),docId:'ADR-01',locator:'second-only'},{a}));
  const missing={...record(),confirmation:{by:'u',at:'2026-11-03',evidence:ref('b')}};
  card(shared,'user',user([missing]));check('unreadable confirmation excludes record',!load(b).applied.length && load(b).omitted[0]?.reason==='unverified');
  card(shared,'user',user([record()]));
  card(shared,'user',{id:'u'},'duplicate');check('duplicate ID fails closed',load(b).diagnostics.includes('duplicate-actor'));
  fs.unlinkSync(path.join(shared,'human/user_duplicate.local.md'));
  config(b,'b',{user:null});check('missing user not guessed',load(b).diagnostics.includes('invalid-config'));
  config(b,'b');
  const old={...record('old','*','old'),state:'superseded'};
  const replacement={...record('new','*','new'),supersedes:{actor:'u',key:'old',scope:old.scope}};
  card(shared,'user',user([old,replacement]));check('complete replacement applies new only',load(b).applied.length===1 && load(b).applied[0].key==='new');
  card(shared,'user',user([{...old,state:'confirmed'},replacement]));
  check('incomplete replacement suppresses both keys',load(b).applied.length===0);
  card(shared,'user',user([record('x'.repeat(4000))]));check('profile overflow does not truncate',load(b).diagnostics.includes('budget-exceeded') && !load(b).summary);
  check('profile 800 boundary',!budgetFor('a'.repeat(3200)).over && budgetFor('a'.repeat(3201)).over);
  check('total 4000 boundary',!budgetFor('a'.repeat(3200),'a'.repeat(8000),'a'.repeat(4800)).over && budgetFor('a'.repeat(3200),'a'.repeat(8000),'a'.repeat(4801)).over);
  card(shared,'user',user([record()]));
  const moved=path.join(tmp,'moved-profile');copyTree(shared,moved);config(b,'b',{profileRoot:moved});
  check('source relocation only changes link',load(b).applied.length===1);
  config(b,'b',{profileRoot:path.join(tmp,'missing')});check('unavailable source no stale cache',load(b).activeUser===null && !load(b).summary);
  config(b,'b');
  for(const file of ['.union-stack/profile/active.local.json','.union-stack/profile/human/user_main.local.md']) {
    const p=classifyAsset(file);check('private delivery boundary '+file,p.init==='preserve' && p.adopt==='preserve' && p.update==='ignore');
    check('init plan never mutates '+file,!require('./init').planOps({name:'example',slug:'example',files:[file]}).some(o=>o.path===file));
  }
  write(path.join(tmp,'source/.union-stack/profile/active.local.json'),'PRIVATE_SENTINEL');
  check('adopt source list excludes actual private files',!require('./adopt-apply').deliveryList(path.join(tmp,'source')).some(f=>/\.local\.(md|json)$/.test(f)));
  const privateMap={'.union-stack/profile/active.local.json':'private-sha'};
  const update=require('./template-update').buildPlan({},privateMap);
  check('update does not offer private source config',!update.newSync.length && !update.newReview.length);
  execFileSync('git',['init','--quiet'],{cwd:b});
  execFileSync('git',['add','--','.union-stack/profile/active.local.json'],{cwd:b});
  check('tracked private setting detected despite marker content',trackedPrivate(b).length===1 && load(b).diagnostics.includes('tracked-private-files'));
  // Public-template-only guard is intentionally removed by init --drop-template-bits.
  if (fs.existsSync(path.join(__dirname,'leakage-guard.js'))) {
    const guard=require('./leakage-guard');const previousError=console.error;console.error=()=>{};
    try {check('public guard rejects tracked local JSON',guard.run(b)===1);} finally {console.error=previousError;}
    card(path.join(b,'.union-stack/profile'),'user',{id:'unrelated',displayName:'private-data'});
    check('untracked private cards are not public prose',!guard.collectFiles(b).some(f=>f.endsWith('.local.md')));
  } else console.log('(public-template guard intentionally absent in initialized consumer)');
  const budget=require('./context-budget').gather(b);
  check('budget uses selected output only',budget.rows.find(r=>r.name==='profile').tokens===resolve(b).budget.profile);
  check('confirmed preference routing distinct from environment',require('./query').whereToRecord('confirmed-collaboration').match.destination.includes('profile') && require('./query').whereToRecord('environment preference').match.destination.includes('agent-platform'));
  check('fixture summary fits budget',load(b).budget.profile<=800);
  console.log('fixture profile tokens: '+load(b).budget.profile);
} finally {
  // Fixed mkdtemp root, verified before recursive cleanup on Windows.
  if(path.dirname(tmp)!==fs.realpathSync(os.tmpdir()) && path.dirname(tmp)!==path.resolve(os.tmpdir())) throw Error('unsafe-temp-root');
  fs.rmSync(tmp,{recursive:true,force:true});
}
console.log(`${pass} passed, ${fail} failed`);process.exit(fail?1:0);
