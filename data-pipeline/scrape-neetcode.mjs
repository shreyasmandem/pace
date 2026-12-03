// Scrapes the latest live NeetCode problem catalog (Blind 75, NeetCode 150,
// NeetCode 250) directly from https://neetcode.io's live Angular bundle
// and writes normalized source snapshots to data-pipeline/sources/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + '/..';
const NC_PAGE_URL = 'https://neetcode.io/practice/practice/neetcode250';
const UA = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
};

async function scrapeNeetcode() {
  console.log(`[scrape-neetcode] Fetching ${NC_PAGE_URL}...`);
  const htmlRes = await fetch(NC_PAGE_URL, { headers: UA, redirect: 'follow' });
  if (!htmlRes.ok) {
    throw new Error(`[scrape-neetcode] HTTP ${htmlRes.status} fetching ${NC_PAGE_URL}`);
  }
  const html = await htmlRes.text();

  const mainScriptMatch = html.match(/<script[^>]+src="(main\.[^"]+\.js)"/);
  if (!mainScriptMatch) {
    throw new Error('[scrape-neetcode] Could not locate main.*.js bundle in HTML');
  }
  const bundleUrl = `https://neetcode.io/${mainScriptMatch[1]}`;
  console.log(`[scrape-neetcode] Fetching bundle ${bundleUrl}...`);
  const jsRes = await fetch(bundleUrl, { headers: UA, redirect: 'follow' });
  if (!jsRes.ok) {
    throw new Error(`[scrape-neetcode] HTTP ${jsRes.status} fetching ${bundleUrl}`);
  }
  const js = await jsRes.text();

  // Locate the problem catalog array anchored on Contains Duplicate / Concatenation of Array
  const anchor = js.indexOf('code:"0217-contains-duplicate"');
  if (anchor === -1) {
    throw new Error('[scrape-neetcode] Could not locate problem catalog array in bundle');
  }
  const arrStart = js.lastIndexOf('[{problem:', anchor);
  if (arrStart === -1) {
    throw new Error('[scrape-neetcode] Could not find start of problem array');
  }

  let depth = 0;
  let arrEnd = -1;
  let inStr = false;
  let quote = '';
  let esc = false;
  for (let i = arrStart; i < js.length; i++) {
    const ch = js[i];
    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === '\\') {
        esc = true;
        continue;
      }
      if (ch === quote) inStr = false;
    } else {
      if (ch === '"' || ch === "'") {
        inStr = true;
        quote = ch;
      } else if (ch === '[') {
        depth++;
      } else if (ch === ']') {
        depth--;
        if (depth === 0) {
          arrEnd = i + 1;
          break;
        }
      }
    }
  }
  if (arrEnd === -1) {
    throw new Error('[scrape-neetcode] Could not find end of problem array');
  }

  const rawProblems = new Function('return ' + js.slice(arrStart, arrEnd))();
  const fetchedAt = new Date().toISOString().slice(0, 10);

  const normalized = rawProblems.map((p) => {
    const lcSlug = String(p.link || '').replace(/^\/+|\/+$/g, '');
    const ncSlug = String(p.ncLink || '').replace(/^\/+|\/+$/g, '');
    return {
      problem: String(p.problem || '').trim(),
      pattern: String(p.pattern || '').trim(),
      difficulty: String(p.difficulty || 'Medium').trim(),
      leetcodeSlug: lcSlug || null,
      ncSlug: ncSlug || null,
      video: p.video || null,
      code: p.code || null,
      blind75: Boolean(p.blind75),
      neetcode150: Boolean(p.neetcode150),
      neetcode250: Boolean(p.neetcode250),
      pro: Boolean(p.pro),
    };
  });

  const liveOut = {
    source: NC_PAGE_URL,
    bundle: mainScriptMatch[1],
    fetchedAt,
    counts: {
      total: normalized.length,
      blind75: normalized.filter((p) => p.blind75).length,
      neetcode150: normalized.filter((p) => p.neetcode150).length,
      neetcode250: normalized.filter((p) => p.neetcode250).length,
    },
    problems: normalized,
  };

  const livePath = path.join(ROOT, 'data-pipeline/sources/neetcode-live.json');
  fs.writeFileSync(livePath, JSON.stringify(liveOut, null, 2) + '\n');

  // Also refresh blind75-raw.json in the exact expected category shape
  const b75ByCat = new Map();
  for (const p of normalized) {
    if (!p.blind75) continue;
    if (!b75ByCat.has(p.pattern)) b75ByCat.set(p.pattern, []);
    b75ByCat.get(p.pattern).push({ title: p.problem, difficulty: p.difficulty });
  }
  const b75Out = {
    source: 'https://neetcode.io/practice/practice/blind75',
    fetchedAt,
    categories: [...b75ByCat.entries()].map(([title, problems]) => ({ title, problems })),
  };
  const b75Path = path.join(ROOT, 'data-pipeline/sources/blind75-raw.json');
  fs.writeFileSync(b75Path, JSON.stringify(b75Out, null, 2) + '\n');

  console.log(
    `[scrape-neetcode] Saved ${liveOut.counts.total} problems ` +
      `(Blind75=${liveOut.counts.blind75}, NC150=${liveOut.counts.neetcode150}, NC250=${liveOut.counts.neetcode250})`
  );
}

await scrapeNeetcode();
