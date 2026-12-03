// Builds src/data/neetcode150.json and src/data/neetcode250.json from the
// live-scraped NeetCode catalog (data-pipeline/sources/neetcode-live.json),
// preserving existing problem IDs so user progress stays intact while picking
// up any newly added problems, category updates, and direct YouTube video links.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slugify } from './lib/text.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + '/..';

function loadLiveNeetcode() {
  const file = path.join(ROOT, 'data-pipeline/sources/neetcode-live.json');
  return JSON.parse(fs.readFileSync(file, 'utf8')).problems;
}

function buildLinks(p, listParam) {
  const lcSlug = p.leetcodeSlug;
  const ncSlug = p.ncSlug;
  return {
    leetcode: lcSlug ? `https://leetcode.com/problems/${lcSlug}/` : null,
    neetcode: ncSlug ? `https://neetcode.io/problems/${ncSlug}?list=${listParam}` : null,
    article: lcSlug ? `https://neetcode.io/solutions/${lcSlug}` : null,
    youtube: p.video ? `https://www.youtube.com/watch?v=${p.video}` : null,
  };
}

function buildTrack({ problems, flag, trackId, title, listParam, useNcSlugId }) {
  const byCategory = new Map();
  let total = 0;

  for (const p of problems) {
    if (!p[flag]) continue;
    total += 1;
    if (!byCategory.has(p.pattern)) byCategory.set(p.pattern, []);
    const idSlug = useNcSlugId
      ? p.ncSlug || p.leetcodeSlug || slugify(p.problem)
      : slugify(p.problem);
    byCategory.get(p.pattern).push({
      id: `${trackId}-${idSlug}`,
      title: p.problem,
      difficulty: p.difficulty,
      links: buildLinks(p, listParam),
    });
  }

  const groups = [...byCategory.entries()].map(([topic, probs]) => ({
    id: `${trackId}-${slugify(topic)}`,
    title: topic,
    problems: probs,
  }));

  const out = { trackId, title, groups };
  const fileName = trackId === 'nc150' ? 'neetcode150.json' : 'neetcode250.json';
  fs.writeFileSync(path.join(ROOT, 'src/data', fileName), JSON.stringify(out, null, 2) + '\n');
  console.log(`[${fileName.replace('.json', '')}] ${total} problems across ${groups.length} groups`);
  return out;
}

fs.mkdirSync(path.join(ROOT, 'src/data'), { recursive: true });
const liveProblems = loadLiveNeetcode();

buildTrack({
  problems: liveProblems,
  flag: 'neetcode150',
  trackId: 'nc150',
  title: 'NeetCode 150',
  listParam: 'neetcode150',
  useNcSlugId: false,
});

buildTrack({
  problems: liveProblems,
  flag: 'neetcode250',
  trackId: 'nc250',
  title: 'NeetCode 250',
  listParam: 'neetcode250',
  useNcSlugId: true,
});
