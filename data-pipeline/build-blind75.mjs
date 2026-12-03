// Builds src/data/blind75.json directly from the live-scraped NeetCode catalog
// (data-pipeline/sources/neetcode-live.json), preserving stable `blind75-<slug>`
// IDs and attaching LeetCode, NeetCode, solution article, and YouTube links.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slugify } from './lib/text.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + '/..';

function build() {
  const live = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'data-pipeline/sources/neetcode-live.json'), 'utf8')
  ).problems;

  const byCategory = new Map();
  let total = 0;

  for (const p of live) {
    if (!p.blind75) continue;
    total += 1;
    if (!byCategory.has(p.pattern)) byCategory.set(p.pattern, []);
    const lcSlug = p.leetcodeSlug;
    const ncSlug = p.ncSlug;
    byCategory.get(p.pattern).push({
      id: `blind75-${slugify(p.problem)}`,
      title: p.problem,
      difficulty: p.difficulty,
      links: {
        leetcode: lcSlug ? `https://leetcode.com/problems/${lcSlug}/` : null,
        neetcode: ncSlug ? `https://neetcode.io/problems/${ncSlug}?list=blind75` : null,
        article: lcSlug ? `https://neetcode.io/solutions/${lcSlug}` : null,
        youtube: p.video ? `https://www.youtube.com/watch?v=${p.video}` : null,
      },
    });
  }

  const groups = [...byCategory.entries()].map(([topic, problems]) => ({
    id: `blind75-${slugify(topic)}`,
    title: topic,
    problems,
  }));

  const out = { trackId: 'blind75', title: 'Blind 75', groups };
  fs.writeFileSync(path.join(ROOT, 'src/data/blind75.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(`[blind75] ${total} problems across ${groups.length} groups`);
}

build();
