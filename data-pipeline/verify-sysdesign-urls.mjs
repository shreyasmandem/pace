// Live-verifies EVERY SINGLE URL in src/data/sysdesign.json:
// - YouTube URLs checked via official oEmbed API (confirms live & embeddable video)
// - LeetCode URLs checked via official LeetCode GraphQL (confirms free & valid slug)
// - All other URLs checked via HTTP GET/HEAD (must return 200)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + '/..';
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

async function checkYouTube(url) {
  const oe = await fetch(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`,
    { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10000) }
  );
  if (!oe.ok) return { ok: false, status: oe.status, detail: 'oEmbed failed' };
  const data = await oe.json();

  // Verify video is NOT members-only / paid / private via YouTube InnerTube player endpoint
  const vidMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (vidMatch) {
    const pr = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
      body: JSON.stringify({
        videoId: vidMatch[1],
        context: { client: { clientName: 'WEB', clientVersion: '2.20240726.00.00', hl: 'en', gl: 'US' } },
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (pr.ok) {
      const pj = await pr.json();
      const ps = pj.playabilityStatus || {};
      const psStr = JSON.stringify(ps);
      if (/members|join this channel|channel's members|purchase|paid/i.test(psStr)) {
        return { ok: false, status: 402, detail: `Members-only / paid video: ${ps.reason || data.title}` };
      }
      if (ps.status === 'ERROR' || ps.status === 'LOGIN_REQUIRED' || !pj.videoDetails?.title) {
        return { ok: false, status: 403, detail: `Unavailable (${ps.status}): ${ps.reason || ''}` };
      }
    }
  }

  return { ok: true, status: 200, detail: data.title };
}

async function checkLeetCode(url) {
  const m = url.match(/leetcode\.com\/problems\/([^/?#]+)/);
  if (!m) return { ok: false, status: 0, detail: 'Bad slug' };
  const slug = m[1];
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': UA },
    body: JSON.stringify({
      query: 'query q($slug: String!) { question(titleSlug: $slug) { title isPaidOnly } }',
      variables: { slug },
    }),
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  const q = data?.data?.question;
  if (!q) return { ok: false, status: 404, detail: `Slug missing: ${slug}` };
  if (q.isPaidOnly) return { ok: false, status: 402, detail: `Paid-only: ${q.title}` };
  return { ok: true, status: 200, detail: q.title };
}

async function checkHttp(url) {
  // Strip fragment for HTTP fetch
  const cleanUrl = url.split('#')[0];
  try {
    let res = await fetch(cleanUrl, {
      method: 'HEAD',
      redirect: 'follow',
      headers: { 'User-Agent': UA, Accept: 'text/html,application/pdf,*/*' },
      signal: AbortSignal.timeout(12000),
    });
    if (res.status === 405 || res.status === 403 || res.status === 400) {
      res = await fetch(cleanUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': UA, Accept: 'text/html,application/pdf,*/*' },
        signal: AbortSignal.timeout(12000),
      });
    }
    return { ok: res.ok, status: res.status, detail: res.ok ? 'OK' : `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, status: 0, detail: err.message };
  }
}

async function verifyAll() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/sysdesign.json'), 'utf8'));
  const urlRefs = new Map(); // url -> [sources]

  for (const g of data.groups) {
    if (g.videoUrl) {
      if (!urlRefs.has(g.videoUrl)) urlRefs.set(g.videoUrl, []);
      urlRefs.get(g.videoUrl).push(`group:${g.id}:videoUrl`);
    }
    for (const p of g.problems) {
      for (const [k, u] of Object.entries(p.links || {})) {
        if (!u) continue;
        if (!urlRefs.has(u)) urlRefs.set(u, []);
        urlRefs.get(u).push(`${p.id}:${k}`);
      }
    }
  }

  const urls = [...urlRefs.keys()];
  console.log(`[verify-sysdesign] Checking ${urls.length} unique URLs...`);

  const failures = [];
  const CONCURRENCY = 8;
  let idx = 0;

  async function worker() {
    while (idx < urls.length) {
      const i = idx++;
      const url = urls[i];
      let result;
      if (url.includes('youtube.com/watch')) {
        result = await checkYouTube(url);
      } else if (url.includes('leetcode.com/problems/')) {
        result = await checkLeetCode(url);
      } else {
        result = await checkHttp(url);
      }
      if (!result.ok) {
        failures.push({ url, status: result.status, detail: result.detail, refs: urlRefs.get(url) });
        console.log(`FAIL [${result.status}] ${url} (${result.detail}) -> ${urlRefs.get(url).join(', ')}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  console.log(
    `[verify-sysdesign] Done: ${urls.length - failures.length}/${urls.length} passed, ${failures.length} failed.`
  );
  if (failures.length > 0) {
    process.exit(1);
  }
}

verifyAll();
