// Unit test for the optional instant-sync trigger. GitHub is replaced by a
// fake fetch, so this never touches the network. Run with: npm test

import { triggerSync } from '../src/sync-trigger.js';

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.error(`  ✗ ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

const cfg = { owner: 'someone', repo: 'blog_blob', branch: 'main' };
const BASE = 'https://api.github.com/repos/someone/blog_blob/actions/workflows/sync-content.yml';

let calls = [];
function fakeGitHub(...statuses) {
  calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, method: init.method, headers: init.headers, body: init.body });
    const next = statuses.shift();
    if (next instanceof Error) throw next;
    return new Response(null, { status: next });
  };
}

const realError = console.error;
console.error = () => {}; // the trigger logs failures; keep the test output clean

console.log('sync trigger');

delete process.env.GITHUB_SYNC_TOKEN;
fakeGitHub(204);
check('no token: does nothing', (await triggerSync(cfg)) === false && calls.length === 0);

process.env.GITHUB_SYNC_TOKEN = 'test-token';

fakeGitHub(204);
let ok = await triggerSync(cfg);
check('dispatch accepted: returns true', ok === true);
check('dispatches the sync workflow', calls[0]?.method === 'POST' && calls[0]?.url === `${BASE}/dispatches`);
check('dispatches on the configured branch', calls[0]?.body === JSON.stringify({ ref: 'main' }));
check('sends the token as a bearer header', calls[0]?.headers?.Authorization === 'Bearer test-token');

fakeGitHub(422, 204, 204);
ok = await triggerSync(cfg);
check(
  'disabled workflow: re-enables, then dispatches again',
  ok === true &&
    calls.length === 3 &&
    calls[1].method === 'PUT' &&
    calls[1].url === `${BASE}/enable` &&
    calls[2].url === `${BASE}/dispatches`
);

fakeGitHub(401, 401);
check('rejected token: returns false', (await triggerSync(cfg)) === false && calls.length === 2);

fakeGitHub(new Error('network down'));
check('network error: returns false instead of throwing', (await triggerSync(cfg)) === false);

console.error = realError;
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
