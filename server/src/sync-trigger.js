// Starts the sync-content workflow right after a publish or unpublish, so the
// change reaches the repo in about a minute instead of on the next 30-minute
// tick.
//
// Optional. It needs GITHUB_SYNC_TOKEN: a fine-grained GitHub token scoped to
// this one repo, with only the "Actions: read and write" permission. That
// permission can start (and re-enable) workflows. It cannot read or change the
// repo's contents, so commits still come only from the workflow's own
// ephemeral token. Unset → this is a no-op and the schedule works as before.

const WORKFLOW = 'sync-content.yml';
const TIMEOUT_MS = 10_000;

export function syncTriggerEnabled() {
  return !!process.env.GITHUB_SYNC_TOKEN;
}

function github(method, path, body) {
  return fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_SYNC_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'blog-blob-cms',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

/**
 * Asks GitHub to run the sync workflow now. Resolves true when GitHub accepted
 * the run, false otherwise. Never throws: a failed trigger must not fail the
 * publish, because the scheduled sync still picks the change up.
 */
export async function triggerSync({ owner, repo, branch }) {
  if (!syncTriggerEnabled()) return false;
  const base = `/repos/${owner}/${repo}/actions/workflows/${WORKFLOW}`;
  try {
    let res = await github('POST', `${base}/dispatches`, { ref: branch });
    if (res.status !== 204) {
      // GitHub disables scheduled workflows after 60 days without repo
      // activity, and a disabled workflow refuses dispatches. Re-enable, retry once.
      const enabled = await github('PUT', `${base}/enable`);
      if (enabled.status === 204) res = await github('POST', `${base}/dispatches`, { ref: branch });
    }
    if (res.status === 204) return true;
    console.error(`sync trigger: GitHub answered HTTP ${res.status}`);
    return false;
  } catch (err) {
    console.error(`sync trigger failed: ${err?.message ?? err}`);
    return false;
  }
}
