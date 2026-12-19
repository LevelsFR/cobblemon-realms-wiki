import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createCommunityStatsHandler } from './community-stats.mjs';

const originalFetch = globalThis.fetch;
const originalWarn = console.warn;
const warnings = [];
const ids = { inviteCode: 'testInvite', projectId: '1175360' };
const request = method => new Request('https://wiki.example/api/discord', { method: method || 'GET' });
const reply = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers });

try {
  console.warn = message => warnings.push(JSON.parse(message));
  let calls = 0;
  const handle = createCommunityStatsHandler();
  globalThis.fetch = async () => {
    calls++;
    return reply({ guild: { name: 'Test' }, approximate_presence_count: 0, approximate_member_count: 12 });
  };
  const results = await Promise.all([handle(request(), 'discord', ids), handle(request(), 'discord', ids)]);
  assert.equal(calls, 1, 'Concurrent requests should share an upstream call');
  assert.deepEqual(await results[0].json(), {
    name: 'Test', online: 0, members: 12, inviteUrl: 'https://discord.gg/testInvite'
  });
  assert.equal(results[1].status, 200);
  assert.equal((await handle(request('HEAD'), 'discord', ids)).status, 200);
  assert.equal(calls, 1);
  assert.equal((await handle(request('POST'), 'discord', ids)).status, 405);

  globalThis.fetch = async () => {
    calls++;
    return reply({ message: 'rate limited' }, 429, { 'retry-after': '45' });
  };
  const limited = await handle(request(), 'curseforge', ids);
  assert.equal(limited.status, 503);
  assert.equal(limited.headers.get('cache-control'), 'no-store');
  assert.equal(limited.headers.get('retry-after'), '45');
  assert.equal((await handle(request(), 'curseforge', ids)).status, 503);
  assert.equal(calls, 2, 'Failures should back off');
  assert.deepEqual(warnings.at(-1), { event: 'community_stats_unavailable', provider: 'curseforge', reason: 'http_429' });

  for (const [provider, response, reason] of [
    ['discord', reply({ message: 'Unknown Invite' }), 'invalid_payload'],
    ['curseforge', reply({ message: 'invalid' }), 'invalid_payload'],
    ['curseforge', new Response('not json'), 'invalid_json']
  ]) {
    globalThis.fetch = async () => response;
    const result = await createCommunityStatsHandler()(request(), provider, ids);
    assert.equal(result.status, 503);
    assert.equal(warnings.at(-1).reason, reason);
  }
  globalThis.fetch = async () => { throw new DOMException('Timed out', 'TimeoutError'); };
  assert.equal((await createCommunityStatsHandler()(request(), 'discord', ids)).status, 503);
  assert.equal(warnings.at(-1).reason, 'timeout');
  globalThis.fetch = async () => reply({ message: '173k' });
  assert.equal((await (await createCommunityStatsHandler()(request(), 'curseforge', ids)).json()).downloads, '173k');
} finally {
  globalThis.fetch = originalFetch;
  console.warn = originalWarn;
}

// Verify that a failed badge can recover on its next refresh without rebuilding
// or losing the elements used to render the counts.
const elements = new Map();
const timers = [];
const language = { parentNode: { insertBefore() {} } };
function element() {
  const classes = new Set();
  return {
    classList: { add: (...xs) => xs.forEach(x => classes.add(x)), remove: (...xs) => xs.forEach(x => classes.delete(x)), contains: x => classes.has(x) },
    setAttribute() {},
    set innerHTML(markup) {
      for (const match of markup.matchAll(/id="([^"]+)"/g)) elements.set(match[1], { textContent: '' });
    }
  };
}
const document = {
  documentElement: { lang: 'en' }, hidden: false,
  getElementById: id => elements.get(id) || null,
  querySelector: selector => selector === '.language' ? language : selector === 'link[data-community-badges]' ? {} : null,
  createElement: element, addEventListener() {}
};
const storage = new Map();
const window = {
  setInterval: (fn, delay) => timers.push({ fn, delay }), setTimeout, clearTimeout, addEventListener() {},
  localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) }
};
let recovered = false;
async function fakeFetch(url) {
  if (url === '/search-index.json') return reply([]);
  if (url === '/api/server') return reply({ online: true, players: { online: 1, max: 10 } });
  if (!recovered) return reply({ error: 'unavailable' }, 503);
  if (url === '/api/discord') return reply({ online: 23, members: 42 });
  if (url === '/api/curseforge') return reply({ downloads: '173k' });
  throw new Error('Unexpected request');
}
const startedAt = Date.now();
let elapsed = 0;
class TestDate extends Date {
  static now() { return startedAt + elapsed; }
}
const context = { document, window, fetch: fakeFetch, AbortController, Intl, Date: TestDate, console: { debug() {}, error() {} } };
vm.runInNewContext(fs.readFileSync('assets/wiki.js', 'utf8'), context);
const flush = () => new Promise(resolve => setImmediate(resolve));
await flush();
assert.equal(elements.get('discord-online').textContent, 'N/A');
assert.equal(elements.get('curseforge-downloads').textContent, 'N/A');
recovered = true;
elapsed = 121000;
for (const timer of timers) timer.fn();
await flush();
assert.equal(elements.get('discord-online').textContent, '23');
assert.equal(elements.get('discord-members').textContent, '42');
assert.equal(elements.get('curseforge-downloads').textContent, '173k');
console.log('Community statistics validation, backoff and badge recovery passed.');
