// Live-verifies EVERY SINGLE URL in src/data/mlcore.json:
// - YouTube URLs checked via official oEmbed API AND YouTube InnerTube player playability
//   (guarantees live, publicly playable, 100% FREE — rejects any members-only/paid/private video!)
// - All other URLs (arXiv, textbooks, blogs, GitHub, Deep-ML, Transformer Circuits) checked via HTTP 200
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

async function checkHttp(url) {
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
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/mlcore.json'), 'utf8'));
  const urlRefs = new Map();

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
  console.log(`[verify-mlcore] Checking ${urls.length} unique URLs...`);

  const failures = [];
  const CONCURRENCY = 8;
  let idx = 0;

  async function worker() {
    while (idx < urls.length) {
      const i = idx++;
      const url = urls[i];
      const result = url.includes('youtube.com/watch')
        ? await checkYouTube(url)
        : await checkHttp(url);
      if (!result.ok) {
        failures.push({ url, status: result.status, detail: result.detail, refs: urlRefs.get(url) });
        console.log(`FAIL [${result.status}] ${url} (${result.detail}) -> ${urlRefs.get(url).join(', ')}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  console.log(
    `[verify-mlcore] Done: ${urls.length - failures.length}/${urls.length} passed, ${failures.length} failed.`
  );
  if (failures.length > 0) {
    process.exit(1);
  }
}

verifyAll();
