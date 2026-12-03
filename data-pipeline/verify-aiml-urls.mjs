// Live-verifies EVERY SINGLE URL in src/data/aiml.json:
// - YouTube URLs checked via official oEmbed API (confirms live & embeddable video)
// - All other URLs (arXiv, Anthropic, GitHub, Lilian Weng, Chip Huyen, Deep-ML, HF, Google) checked via HTTP 200
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + '/..';
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

async function checkYouTube(url) {
  const res = await fetch(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`,
    { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10000) }
  );
  if (!res.ok) return { ok: false, status: res.status, detail: 'oEmbed failed' };
  const data = await res.json();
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
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/aiml.json'), 'utf8'));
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
  console.log(`[verify-aiml] Checking ${urls.length} unique URLs...`);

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
    `[verify-aiml] Done: ${urls.length - failures.length}/${urls.length} passed, ${failures.length} failed.`
  );
  if (failures.length > 0) {
    process.exit(1);
  }
}

verifyAll();
