const FAILURE_BACKOFF_SECONDS = 120;
const UPSTREAM_TIMEOUT_MS = 6000;

function jsonResponse(body, status, cache, retryAfter) {
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': cache,
    'x-content-type-options': 'nosniff'
  };
  if (retryAfter) headers['retry-after'] = String(retryAfter);
  return new Response(JSON.stringify(body), { status, headers });
}

function providerConfig(provider, { inviteCode, projectId }) {
  if (provider === 'discord') return {
    url: 'https://discord.com/api/v10/invites/' + encodeURIComponent(inviteCode) + '?with_counts=true&with_expiration=true',
    ttl: 60,
    parse(data) {
      const online = data?.approximate_presence_count;
      const members = data?.approximate_member_count;
      if (!Number.isSafeInteger(online) || online < 0 || !Number.isSafeInteger(members) || members < 0) return null;
      return {
        name: typeof data.guild?.name === 'string' ? data.guild.name : 'Cobblemon Realms',
        online, members, inviteUrl: 'https://discord.gg/' + inviteCode
      };
    }
  };
  if (provider === 'curseforge') return {
    url: 'https://img.shields.io/curseforge/dt/' + encodeURIComponent(projectId) + '.json',
    ttl: 120,
    parse(data) {
      const downloads = typeof data?.message === 'string' ? data.message.trim() : '';
      if (data?.isError || !/^\d+(?:[.,]\d+)?[kmbt]?\+?$/i.test(downloads)) return null;
      return {
        downloads, projectId: Number(projectId),
        projectUrl: 'https://www.curseforge.com/minecraft/modpacks/cobblemon-realms'
      };
    }
  };
  return null;
}

// Each isolate shares its last result and in-flight request. Successful upstream
// responses can also be cached at the Cloudflare edge.
export function createCommunityStatsHandler() {
  const snapshots = new Map();
  const pending = new Map();
  async function fetchStats(provider, config) {
    let reason = 'network';
    let retryAfter = FAILURE_BACKOFF_SECONDS;
    try {
      const response = await fetch(config.url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': config.ttl, '400-599': 0 } }
      });
      if (!response.ok) {
        reason = 'http_' + response.status;
        const seconds = Number(response.headers.get('retry-after'));
        if (response.status === 429 && Number.isFinite(seconds) && seconds > 0) {
          retryAfter = Math.max(30, Math.min(300, Math.ceil(seconds)));
        }
      } else {
        reason = 'invalid_json';
        const data = await response.json();
        reason = 'invalid_payload';
        const body = config.parse(data);
        if (body) return { body, status: 200, ttl: config.ttl };
      }
    } catch (error) {
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError') reason = 'timeout';
    }
    console.warn(JSON.stringify({ event: 'community_stats_unavailable', provider, reason }));
    return { body: { error: 'Community statistics temporarily unavailable' }, status: 503, ttl: retryAfter };
  }
  return async function handle(request, provider, ids) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    const config = providerConfig(provider, ids);
    if (!config) return jsonResponse({ error: 'Unknown provider' }, 404, 'no-store');
    const key = provider + ':' + config.url;
    let entry = snapshots.get(key);
    if (!entry || entry.expiresAt <= Date.now()) {
      let work = pending.get(key);
      if (!work) {
        work = fetchStats(provider, config).then(result => {
          const next = { ...result, expiresAt: Date.now() + result.ttl * 1000 };
          snapshots.set(key, next);
          return next;
        }).finally(() => pending.delete(key));
        pending.set(key, work);
      }
      entry = await work;
    }
    const retry = Math.max(1, Math.ceil((entry.expiresAt - Date.now()) / 1000));
    const result = entry.status === 200
      ? jsonResponse(entry.body, 200, 'public, max-age=' + retry)
      : jsonResponse(entry.body, 503, 'no-store', retry);
    return request.method === 'HEAD' ? new Response(null, { status: result.status, headers: result.headers }) : result;
  };
}

export const handleCommunityStats = createCommunityStatsHandler();
