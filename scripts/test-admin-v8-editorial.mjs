import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { feedbackBuckets } from './worker.mjs';

const cases = [
  { id:1, path:'/a', status:'open', hidden:0 },
  { id:2, path:'/a', status:'read', hidden:0 },
  { id:3, path:'/a', status:'resolved', hidden:0 },
  { id:4, path:'/a', status:'archived', hidden:1 },
  { id:5, path:'/b', status:'open', hidden:0 },
  { id:6, path:'/b', status:'archived', hidden:0 },
  { id:7, path:'/b', hidden:0 }
];
const all = feedbackBuckets(cases);
assert.deepEqual(all.active.map(x => x.id), [1,2,5,7]);
assert.deepEqual(all.resolved.map(x => x.id), [3]);
assert.deepEqual(all.archived.map(x => x.id), [4,6]);
const a = feedbackBuckets(cases, '/a');
assert.deepEqual(a.active.map(x => x.id), [1,2]);
assert.deepEqual(a.resolved.map(x => x.id), [3]);
assert.deepEqual(a.archived.map(x => x.id), [4]);
assert.deepEqual(feedbackBuckets([]), {active:[],resolved:[],archived:[]});

const read = p => fs.readFileSync(p, 'utf8');
const admin = read('scripts/worker.mjs');
const gateway = read('scripts/worker-entry-v8.mjs');
const fr = read('assets/wiki-admin-fr.js');
const work = read('assets/wiki-admin-v8-workspace.js');
const css = read('assets/wiki-admin-v8.css');
assert.match(admin, /Resolved comments/);
assert.match(admin, /const buttons=archived\?/);
assert.match(admin, /i\.status==='resolved'/);
assert.match(admin, /feedbackBuckets\(comments,url\.searchParams\.get\('path'\)/);
assert.match(gateway, /wiki-admin-v8-workspace\.js\?v=1/);
assert.match(gateway, /data-v8-user/);
assert.match(fr, /location\.pathname === '\/osadmin' \|\| navBusy/);
assert.match(fr, /if \(location\.pathname === '\/osadmin'\) return/);
assert.match(work, /cr-wiki-admin-workspace-v1:/);
assert.match(work, /function renderNav/);
assert.match(work, /mode: 'simple'/);
assert.match(work, /raccourcis/i);
assert.match(work, /Personnaliser/);
assert.match(work, /page-updates\.json/);
assert.match(work, /edit\/main\//);
assert.match(work, /dataset\.v8Tab/);
assert.match(work, /window\.confirm/);
assert.doesNotMatch(work, /document\.cookie/);
for (const component of ['v8-workspace-context','v8-workspace-dialog','v8-nav-advanced','v8-workspace-actions'])
  assert.ok(css.includes(component), 'Missing editorial CSS for '+component);
for (const asset of [
  'dist/assets/wiki-admin-v8-workspace.js',
  'dist/assets/wiki-admin-v8.css',
  'dist/page-updates.json'
]) assert.ok(fs.existsSync(asset), 'Missing generated asset: '+asset);
const index = JSON.parse(read('dist/page-updates.json'));
assert.ok(index.some(p => p.path && typeof p.source === 'string' && p.source.endsWith('.md')), 'Editor links must use exact source manifest paths');
const publicHtml = read('dist/index.html');
assert.ok(!publicHtml.includes('wiki-admin-v8-workspace.js'), 'Editorial console must not alter player wiki HTML');
console.log('Editorial V8: protected UI, useful feedback buckets, local preferences and source-map shortcuts verified.');

// Exercise the actual personalization initializer with a minimal DOM model.
// Select.add's second argument is an existing insertion reference, not a second option.
class WorkspaceElement {
  constructor(tag, className = '', text = '') {
    Object.assign(this, { tag, className, textContent: text, children: [], listeners: new Map(), value: '', open: false });
  }
  appendChild(node) { this.children.push(node); return node; }
  append(...nodes) { this.children.push(...nodes); }
  prepend(node) { this.children.unshift(node); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(name, value) { this[name] = value; }
  querySelector() { return null; }
  add(option, before) {
    if (before == null) { this.appendChild(option); return; }
    const index = this.children.indexOf(before);
    if (index < 0) throw new DOMException('Insertion reference is not a child of the select', 'NotFoundError');
    this.children.splice(index, 0, option);
  }
  addEventListener(type, handler) { this.listeners.set(type, handler); }
  click() { this.listeners.get('click')?.({ target: this }); }
  showModal() { this.open = true; }
  close() { this.open = false; }
}
const header = new WorkspaceElement('div');
const body = new WorkspaceElement('body');
const definitions = [{ id: 'overview', title: 'Accueil' }, { id: 'feedback', title: 'Retours' }];
const context = {
  document: {
    body,
    querySelector: selector => selector === '.v8-header-actions' ? header : null,
    createElement: tag => new WorkspaceElement(tag)
  },
  el: (tag, cls, text) => new WorkspaceElement(tag, cls, text),
  Option: class { constructor(text, value) { this.text = text; this.value = value; } },
  prefs: { mode: 'simple', home: 'overview', favorites: ['feedback'] },
  available: new Map(definitions.map(item => [item.id, true])),
  byId: new Map(definitions.map(item => [item.id, item])),
  DEFINITIONS: definitions,
  defaults: () => ({ mode: 'simple', home: 'overview', favorites: ['feedback'] }),
  persist: () => { context.saved = JSON.parse(JSON.stringify(context.prefs)); },
  saved: null
};
const initializer = work.slice(work.indexOf('  function setupPersonalization() {'), work.indexOf('  // Public page-updates.json'));
assert.ok(initializer.startsWith('  function setupPersonalization() {'));
vm.runInNewContext(initializer + '\nsetupPersonalization();', context);
const personalize = header.children[0];
const dialog = body.children[0];
assert.equal(personalize.textContent, 'Personnaliser');
assert.ok(dialog, 'Personalization dialog must be attached to the document');
const find = (node, predicate) => predicate(node) ? node : (node.children || []).map(child => find(child, predicate)).find(Boolean);
const mode = find(dialog, node => node.tag === 'select');
assert.deepEqual(mode.children.map(option => option.value), ['simple', 'full']);
personalize.click();
assert.equal(dialog.open, true, 'Personalization button opens the dialog');
mode.value = 'full';
find(dialog, node => node.textContent === 'Enregistrer').click();
assert.equal(dialog.open, false, 'Save closes the dialog');
assert.equal(context.saved.mode, 'full');
personalize.click();
assert.equal(mode.value, 'full', 'Reopening reflects saved preferences');
find(dialog, node => node.textContent === 'Fermer').click();
assert.equal(dialog.open, false, 'Cancel closes the dialog');
console.log('Editorial V8: personalization dialog initialization, mode selection, save and close verified with a DOM model.');
