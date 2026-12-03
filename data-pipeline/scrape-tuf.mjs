// Scrapes the latest live Striver's A2Z DSA Sheet directly from
// https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet (Next.js RSC payload)
// and writes a normalized array to data-pipeline/sources/tuf-live-extract.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + '/..';
const TUF_URL = 'https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet';
const UA = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
};

function mapDifficulty(diff, layoutType) {
  if (layoutType === 'learning' && !diff) return 'Practice';
  if (diff === 'basic') return 'Easy';
  if (diff === 'core') return 'Medium';
  if (diff === 'pro') return 'Hard';
  return 'Practice';
}

async function scrapeTuf() {
  console.log(`[scrape-tuf] Fetching ${TUF_URL}...`);
  const res = await fetch(TUF_URL, { headers: UA, redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`[scrape-tuf] HTTP ${res.status} fetching ${TUF_URL}`);
  }
  const html = await res.text();

  const nextChunks = [
    ...html.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)<\/script>/g),
  ].map((m) => {
    try {
      return JSON.parse('"' + m[1] + '"');
    } catch {
      return m[1];
    }
  });
  const rsc = nextChunks.join('\n');

  // Find the RSC chunk containing sheet_syllabus
  const line = rsc
    .split('\n')
    .find((l) => l.includes('"sheet_syllabus"') && l.includes('"strivers-a2z-dsa-sheet"'));
  if (!line) {
    throw new Error('[scrape-tuf] Could not locate sheet_syllabus in RSC payload');
  }

  // Locate the JSON array payload containing "sheet_syllabus" (e.g., 2e:["$","$L70",null,{"data":{...}}])
  const markerMatch = line.match(/([0-9a-f]+):(\["\$","\$L\w+",null,\{"data":\{[\s\S]*)$/);
  if (!markerMatch) {
    throw new Error('[scrape-tuf] Could not parse RSC JSON chunk boundary');
  }

  const parsed = JSON.parse(markerMatch[2]);
  const syllabus = parsed?.[3]?.data?.sheet?.sheet_syllabus;
  if (!syllabus?.fields || !syllabus?.rows || !syllabus?.roots) {
    throw new Error('[scrape-tuf] Invalid sheet_syllabus structure');
  }

  const { fields, rows, roots } = syllabus;
  const decoded = rows.map((row, idx) => {
    const schema = fields[row[0]];
    const obj = { _idx: idx };
    for (let i = 0; i < schema.length; i++) {
      obj[schema[i]] = row[i + 1];
    }
    return obj;
  });

  const items = [];
  for (let r = 0; r < roots.length; r++) {
    const root = decoded[roots[r]];
    function walk(node, pathArr) {
      if (node.type === 'item') {
        const cleanTitle = String(node.label || '').trim().replace(/\s+/g, ' ');
        const cleanSlug = String(node.slug || '').trim();
        items.push({
          stepNo: r + 1,
          stepLabel: String(root.label || '').trim(),
          stepSlug: String(root.slug || '').trim(),
          subLabel: pathArr.slice(1).join(' · ') || String(root.label || '').trim(),
          category: node.redirectTo?.category || '',
          title: cleanTitle,
          type: node.layoutType || 'practice',
          slug: cleanSlug,
          difficulty: mapDifficulty(node.difficulty, node.layoutType),
          rawDifficulty: node.difficulty || null,
          isPremium: Boolean(node.isPremium),
          youtube: node.yt_video || null,
          article: node.free_blog_link || null,
          leetcode: node.leetcode_link || null,
          gfg: null,
          code360: null,
        });
      } else if (Array.isArray(node.children)) {
        for (const c of node.children) {
          if (decoded[c]) walk(decoded[c], [...pathArr, String(node.label || '').trim()]);
        }
      }
    }
    walk(root, []);
  }

  const outPath = path.join(ROOT, 'data-pipeline/sources/tuf-live-extract.json');
  fs.writeFileSync(outPath, JSON.stringify(items, null, 2) + '\n');
  console.log(
    `[scrape-tuf] Extracted ${items.length} items across ${roots.length} steps -> ${path.relative(ROOT, outPath)}`
  );
  console.log(
    `[scrape-tuf] Links: ${items.filter((i) => i.article).length} articles, ` +
      `${items.filter((i) => i.youtube).length} YouTube, ${items.filter((i) => i.leetcode).length} LeetCode`
  );
}

await scrapeTuf();
