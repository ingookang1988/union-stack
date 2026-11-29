#!/usr/bin/env node
// [PRO-30c] Read-only Profile consumer. Structural evidence checks are NOT semantic approval.
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { parseProfile } = require('./profile-data');
const { buildIndex } = require('./zfs_index');
const { files: ledgerFiles } = require('./ledger');
const { parseLedger } = require('./blocks-index');
const { estimateTokens, BUDGETS, TOTAL_CAP } = require('./context-budget');
const BASE = '.union-stack/profile';
const PREFS = ['preferredLanguage', 'locale', 'timezone', 'verbosity', 'address'];
const object = x => x && typeof x === 'object' && !Array.isArray(x);
const text = x => typeof x === 'string' && x.trim().length > 0;
const list = x => Array.isArray(x) && x.length > 0 && x.every(text);
function within(root, file) {
  const r = path.relative(fs.realpathSync(root), fs.realpathSync(file));
  if (r.startsWith('..') || path.isAbsolute(r)) throw Error('outside-root');
  return fs.realpathSync(file);
}
function read(root, file) { return fs.readFileSync(within(root, file), 'utf8'); }
function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b || {})) {
    if (['__proto__', 'prototype', 'constructor'].includes(k)) throw Error('unsafe-key');
    out[k] = object(v) && object(out[k]) ? merge(out[k], v) : v;
  }
  return out;
}
function preferences(data) { return Object.fromEntries(PREFS.filter(k => data[k] !== undefined).map(k => [k, data[k]])); }
function registry(root, kind, id, optional = false) {
  const dir = path.join(root, kind === 'agent' ? 'agent' : 'human');
  if (!fs.existsSync(dir)) { if (optional) return null; throw Error('missing-registry'); }
  within(root, dir);
  const matches = [];
  for (const name of fs.readdirSync(dir).filter(n => n.startsWith(kind + '_') && n.endsWith('.local.md'))) {
    const file = path.join(dir, name); const source = read(root, file); const data = parseProfile(source);
    if (data.schemaVersion !== undefined && data.schemaVersion !== 1) throw Error('unsupported-profile-version');
    if (!text(data.id)) throw Error('missing-profile-id');
    const body = source.replace(/^(?:\s|<!--[\s\S]*?-->)*---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/,'').trim();
    if (data.id === id) matches.push({ data, body, file: fs.realpathSync(file) });
  }
  if (matches.length !== 1) { if (!matches.length && optional) return null; throw Error(matches.length ? 'duplicate-actor' : 'missing-actor'); }
  return matches[0];
}
function evidenceCheck(ref, roots) {
  if (!object(ref) || !['projectId', 'docId', 'locator', 'revision'].every(k => text(ref[k]))) return false;
  const root = roots[ref.projectId];
  if (!root) return false;
  try {
    let files;
    const isAdr = /^ADR-\d+$/.test(ref.docId);
    const evidenceText = contents => {
      if (!isAdr) return contents;
      const rows = parseLedger(contents).filter(r => r.id === ref.docId);
      return rows.length === 1 ? rows[0].text : '';
    };
    if (isAdr) files = ledgerFiles(root).filter(f => parseLedger(read(root,path.join(root,f))).some(r => r.id === ref.docId));
    else if (ref.docId === 'HISTORY') files = ['.union-stack/project/HISTORY.md'];
    else files = buildIndex(root).filter(d => d.domain + '-' + d.id === ref.docId).map(d => d.file);
    if (files.length !== 1) return false;
    const current = read(root, path.join(root, files[0]));
    // revision is an audit pointer: commit revisions are inspected, dated uncommitted snapshots use current text.
    if (/^[a-f0-9]{7,40}$/i.test(ref.revision)) {
      const old = execFileSync('git', ['show', ref.revision + ':' + files[0]], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10000 });
      if (!evidenceText(old).includes(ref.locator)) return false;
    } else if (!/^\d{4}-\d{2}-\d{2}(?:-uncommitted)?$/.test(ref.revision)) return false;
    return evidenceText(current).includes(ref.locator);
  } catch { return false; }
}
function validRecord(r) {
  return object(r) && text(r.key) && text(r.behavior) && object(r.scope) &&
    list(r.scope.projects) && list(r.scope.tasks) &&
    (!r.scope.projects.includes('*') || r.scope.projects.length === 1) &&
    (!r.scope.tasks.includes('*') || r.scope.tasks.length === 1) &&
    ['explicit', 'inferred'].includes(r.origin) && ['candidate', 'confirmed', 'revoked', 'superseded'].includes(r.state) &&
    Array.isArray(r.evidence) && r.evidence.length > 0;
}
function inScope(scope, project, task) {
  return (scope.projects.includes('*') || scope.projects.includes(project)) && (scope.tasks.includes('*') || (task && scope.tasks.includes(task)));
}
function resolveRecords(layers, project, task, verify) {
  const groups = new Map(), omitted = [], diagnostics = [], blocked = new Set();
  for (const { actor, data, rank, local } of layers) {
    if (data.candidates && (!Array.isArray(data.candidates) || data.candidates.some(r => r.state === 'confirmed'))) diagnostics.push('invalid-candidates');
    if (data.collaboration !== undefined && !Array.isArray(data.collaboration)) throw Error('invalid-collaboration');
    for (const r of data.collaboration || []) {
      const identity = { actor, key: text(r?.key) ? r.key : '(invalid)' };
      if (!validRecord(r)) { omitted.push({ ...identity, reason: 'invalid-record' }); continue; }
      if (!inScope(r.scope, project, task)) continue;
      if (local && (r.scope.projects.length !== 1 || r.scope.projects[0] !== project)) { omitted.push({ ...identity, reason: 'invalid-local-scope' }); continue; }
      if (r.state !== 'confirmed') { omitted.push({ ...identity, reason: r.state }); continue; }
      const c = r.confirmation;
      if (!object(c) || !text(c.by) || !text(c.at) || !verify(c.evidence) || !r.evidence.every(verify)) {
        omitted.push({ ...identity, reason: 'unverified' }); continue;
      }
      // Replacement must be complete within the same actor's loaded records.
      if (r.supersedes) {
        const prev = layers.filter(l => l.actor === actor).flatMap(l => l.data.collaboration || []).filter(p =>
          p.key === r.supersedes.key && r.supersedes.actor === actor && JSON.stringify(p.scope) === JSON.stringify(r.supersedes.scope));
        if (prev.length !== 1 || prev[0].state !== 'superseded') {
          blocked.add(r.key); blocked.add(r.supersedes.key);
          omitted.push({ ...identity, reason: 'incomplete-replacement' }); continue;
        }
      }
      const priority = rank * 10 + (local ? 2 : r.scope.projects.includes('*') ? 0 : 1);
      const item = { ...identity, behavior: r.behavior, scope: r.scope, evidence: r.evidence, confirmation: c, priority, reviewRequired: true };
      if (!groups.has(r.key)) groups.set(r.key, []);
      groups.get(r.key).push(item);
    }
  }
  const applied = [];
  for (const items of groups.values()) {
    if (blocked.has(items[0].key)) { items.forEach(({actor,key}) => omitted.push({actor,key,reason:'incomplete-replacement'})); continue; }
    const max = Math.max(...items.map(r => r.priority)); const winners = items.filter(r => r.priority === max);
    if (winners.length > 1) { winners.forEach(({actor, key}) => omitted.push({actor, key, reason: 'conflict'})); continue; }
    const { priority, ...winner } = winners[0]; applied.push(winner);
  }
  return { applied, omitted, diagnostics };
}
function trackedPrivate(root) {
  try {
    return execFileSync('git', ['ls-files', '-z', '--', BASE], {cwd: root, encoding: 'utf8', stdio: ['ignore','pipe','ignore'], timeout: 10000})
      .split('\0').filter(f => /\.local\.(md|json)$/.test(f));
  } catch { return null; }
}
function budgetFor(summary, projectText = '', handoffText = '') {
  const profile = estimateTokens(summary), project = estimateTokens(projectText), handoff = estimateTokens(handoffText);
  return { profile, project, handoff, total: profile + project + handoff,
    over: profile > BUDGETS.profile || project > BUDGETS.project || handoff > BUDGETS.handoff || profile + project + handoff > TOTAL_CAP };
}
function resolve(root = process.cwd(), { task = null } = {}) {
  const result = { activeUser: null, applied: [], omitted: [], diagnostics: [], preferences: {}, policy: {}, summary: '', budget: null };
  const configDir = path.join(root, BASE), configPath = path.join(configDir, 'active.local.json');
  if (!fs.existsSync(configPath)) { result.diagnostics.push('not-configured'); return result; }
  try {
    within(root, configDir);
    const cfg = JSON.parse(read(configDir, configPath));
    if (cfg.schemaVersion !== 1 || !['projectId','profileRoot','user'].every(k => text(cfg[k])) ||
        [cfg.team, cfg.org, cfg.agent].some(x => x !== undefined && x !== null && !text(x)) ||
        (cfg.projectRoots !== undefined && !object(cfg.projectRoots))) throw Error('invalid-config');
    const shared = fs.realpathSync(path.resolve(configDir, cfg.profileRoot));
    const user = registry(shared, 'user', cfg.user);
    const team = cfg.team ? registry(shared, 'team', cfg.team) : null;
    const org = cfg.org ? registry(shared, 'org', cfg.org) : null;
    if (team && (!Array.isArray(team.data.members) || !team.data.members.includes(cfg.user))) throw Error('membership-mismatch');
    if (org) {
      const members = team ? org.data.teams : org.data.members;
      if (!Array.isArray(members) || !members.includes(team ? cfg.team : cfg.user)) throw Error('membership-mismatch');
    }
    const local = registry(configDir, 'user', cfg.user, true);
    const roots = Object.create(null);
    for (const [key, value] of Object.entries(cfg.projectRoots || {})) {
      if (!text(value) || /^[a-z]+:\/\//i.test(value)) throw Error('invalid-project-root');
      roots[key] = path.resolve(configDir, value);
    }
    if (roots[cfg.projectId] && fs.realpathSync(roots[cfg.projectId]) !== fs.realpathSync(root)) throw Error('project-root-mismatch');
    roots[cfg.projectId] = fs.realpathSync(root);
    const layers = [];
    if (org) layers.push({actor: cfg.org, data: org.data, rank: 0});
    if (team) layers.push({actor: cfg.team, data: team.data, rank: 1});
    layers.push({actor: cfg.user, data: user.data, rank: 2});
    if (local && local.file !== user.file) layers.push({actor: cfg.user, data: local.data, rank: 2, local: true});
    const records = resolveRecords(layers, cfg.projectId, task, ref => evidenceCheck(ref, roots));
    Object.assign(result, records); result.activeUser = cfg.user;
    // Legacy agent style is optional, explicitly selected; no example/OS identity inference.
    const agent = cfg.agent ? registry(configDir, 'agent', cfg.agent) : null;
    if (agent) result.preferences = merge({}, agent.data.interactionStyle || {});
    for (const layer of layers) {
      if (!layer.local) result.preferences = merge(result.preferences, preferences(layer.data.overrides || layer.data));
    }
    result.policy = org?.data.policy || {};
    if (!object(result.policy)) throw Error('invalid-policy');
    // Policies stay separate: the caller compares their semantics with project norms before use.
    const identity = Object.fromEntries(['displayName','nickName','honorificPrefix'].filter(k=>text(user.data[k])).map(k=>[k,user.data[k]]));
    // Legacy persona prose remains descriptive communication context, never collaboration rules.
    const communicationNotes = [org,team,user,agent].filter(p=>p?.body).map(p=>({actor:p.data.id,text:p.body}));
    const compact = {activeUser: result.activeUser, identity, preferences: result.preferences, policy: result.policy, communicationNotes,
      collaboration: result.applied.map(r => ({actor: r.actor, key: r.key, behavior: r.behavior, scope: r.scope,
        evidence: [...r.evidence, r.confirmation.evidence]})), review: 'Compare evidence and project norms before applying; preferences grant no authority.'};
    result.summary = JSON.stringify(compact);
    let projectText = '';
    const projectDir = path.join(root, '.union-stack/project');
    if (fs.existsSync(projectDir)) for (const n of fs.readdirSync(projectDir).filter(n => /^IDENTITY.*\.md$|^HISTORY\.md$/.test(n))) projectText += read(root, path.join(projectDir,n));
    const handoff = path.join(root,'.union-stack/sprint/HANDOFF.md');
    result.budget = budgetFor(result.summary, projectText, fs.existsSync(handoff) ? read(root,handoff) : '');
    if (result.budget.over) {
      result.applied = []; result.preferences = {}; result.policy = {}; result.summary = ''; result.diagnostics.push('budget-exceeded');
    }
    const tracked = trackedPrivate(root);
    if (tracked === null) result.diagnostics.push('tracking-check-unavailable');
    else if (tracked.length) result.diagnostics.push('tracked-private-files');
  } catch (e) {
    result.activeUser = null; result.applied = []; result.preferences = {}; result.policy = {}; result.summary = '';
    // Never print filesystem error messages: they may disclose private paths or values.
    result.diagnostics.push(['invalid-config','membership-mismatch','project-root-mismatch','duplicate-actor','missing-actor','outside-root','unsupported-profile-version','invalid-policy','invalid-collaboration'].includes(e.message) ? e.message : 'profile-unavailable');
  }
  return result;
}
if (require.main === module) {
  const args = process.argv.slice(2); const value = key => { const i=args.indexOf(key); return i<0 ? null : args[i+1]; };
  const r = resolve(path.resolve(value('--root') || process.cwd()), {task: value('--task')});
  // stdout is private session context; never commit it to public verification/HANDOFF files.
  console.log(args.includes('--json') ? JSON.stringify(r,null,2) : r.summary || 'Profile 미적용');
  if (!args.includes('--json') && r.diagnostics.length) console.error(r.diagnostics.join(', '));
}
module.exports = { resolve, resolveRecords, evidenceCheck, budgetFor, trackedPrivate, merge, registry };
