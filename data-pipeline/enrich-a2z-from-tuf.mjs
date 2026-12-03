// Enriches src/data/a2z.json with live data scraped from
// https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet
// (data-pipeline/sources/tuf-live-extract.json):
//   1. Matches existing problems (preserving their stable IDs so user progress
//      is never lost) and upgrades article, YouTube, LeetCode, and practice links.
//   2. Appends genuinely new Striver A2Z problems & lessons added on TUF live
//      into their corresponding Steps/SubSteps using stable `a2z-tuf-<slug>` IDs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { containmentScore, normalize } from './lib/text.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + '/..';

function extractLcSlug(url) {
  if (!url) return null;
  const m = String(url).match(/leetcode\.com\/problems\/([^/?#]+)/i);
  return m ? m[1].toLowerCase() : null;
}

function canon(s) {
  return normalize(s)
    .replace(/\bll\b/g, 'linked list')
    .replace(/\bdll\b/g, 'doubly linked list')
    .replace(/\bbt\b/g, 'binary tree')
    .replace(/\bbst\b/g, 'binary search tree')
    .replace(/\bmst\b/g, 'minimum spanning tree')
    .replace(/\bsorting\b/g, 'sort')
    .replace(/\bii\b/g, '2')
    .replace(/\biii\b/g, '3')
    .replace(/\bi\b/g, '1')
    .replace(/\b0s 1s and 2s\b/g, '0 1 2')
    .replace(/\b0 s 1 s and 2 s\b/g, '0 1 2');
}

// Explicit verified aliases: live TUF slug -> existing a2z problem id
// Ensures phrased-differently problems enrich the existing row instead of duplicating it.
const SLUG_TO_EXISTING_ID = {
  'theory-with-examples': 'a2z-1-1-8',
  'stl': 'a2z-1-3-0',
  'java-collections': 'a2z-1-3-1',
  'gcd-of-two-numbers': 'a2z-1-4-3',
  'factorial-of-a-given-number-i': 'a2z-1-5-4',
  'factorial-of-a-given-number-ii': 'a2z-1-5-4',
  'basic-hashing': 'a2z-1-6-0',
  'left-rotate-array': 'a2z-3-1-5',
  'union-of-two-sorted-arrays': 'a2z-3-1-8',
  'split-array---largest-sum': 'a2z-4-2-9',
  'introduction-to-singly-linkedlist': 'a2z-6-1-0',
  'find-the-length-of-the-linked-list': 'a2z-6-1-3',
  'search-in-linked-list': 'a2z-6-1-4',
  'introduction-to-doubly-ll': 'a2z-6-2-0',
  'reverse-a-doubly-linked-list': 'a2z-6-2-3',
  'sort-a-ll-of-0\'s-1\'s-and-2\'s': 'a2z-6-3-11',
  'subsets-i': 'a2z-7-2-8',
  'power-set-bit-manipulation': 'a2z-8-2-2',
  'xor-of-numbers-in-a-given-range': 'a2z-8-2-3',
  'single-number---iii': 'a2z-8-2-4',
  'print-all-primes-till-n': 'a2z-8-3-2',
  'infix-to-prefix-conversion': 'a2z-9-2-5',
  'number-of-greater-elements-to-the-right': 'a2z-9-3-3',
  'heaps-theory': 'a2z-11-1-0',
  'merge-k-sorted-lists': 'a2z-11-2-3',
  'replace-elements-by-their-rank': 'a2z-11-2-4',
  'minimum-cost-to-connect-sticks': 'a2z-11-3-1',
  'introduction-': 'a2z-13-1-0',
  'pre,-post,-inorder-in-one-traversal': 'a2z-13-1-12',
  'minimum-and-maximum-in-bst': 'a2z-14-1-2',
  'number-of-distinct-islands': 'a2z-15-2-11',
  'course-schedule-i': 'a2z-15-3-3',
  "dijkstra's-algorithm": 'a2z-15-4-2',
  'floyd-warshall-algorithm': 'a2z-15-4-11',
  'find-the-mst-weight': 'a2z-15-5-1',
  'frog-jump': 'a2z-16-2-1',
  'frog-jump-with-k-distances': 'a2z-16-2-2',
  'cherry-pickup-ii': 'a2z-16-3-6',
  'partition-a-set-into-two-subsets-with-minimum-absolute-sum-difference': 'a2z-16-4-2',
  'coin-change-ii': 'a2z-16-4-8',
  'trie-implementation-and-advanced-operations': 'a2z-17-2-0',
  'z-function': 'a2z-18-1-4',
  'count-palindromic-subsequences': 'a2z-18-1-8',
};

// Pure umbrella/wrapper theory items on TUF that duplicate an entire existing subStep
// or have no standalone problem content (already covered by individual problems in that subStep).
const SKIP_NEW_SLUGS = new Set([
  'easy-and-medium',
  'hard',
  'basic-maths',
  'basic-arrays-hashing-and-strings',
  'basic-string',
  'recursion-theory',
  'recursion-concepts-with-parameters',
  'deletion-in-linked-list',
  'insertion-in-linked-list',
  'deletion-in-doubly-ll',
  'insertion-in-dll',
  'introduction-to-bits-and-tricks',
  'implementation-using-different-ds',
  'traversal-techniques',
  'mst-theory',
  'check-if-string-is-palindrome-or-not-', // already a2z-1-5-6
  'reverse-an-array-ii', // already a2z-1-5-5
  'learn-cpp',
  'learn-java',
  'learn-python',
  'python-libraries-part-1',
  'python-libraries-part-2',
]);

// Maps a live TUF (stepSlug, category) pair to the target subStep id in a2z.json
function resolveTargetSubStep(tuf) {
  const cat = tuf.category || '';
  const step = tuf.stepSlug || '';

  if (cat === 'fundamentals-of-programming') return 'a2z-1-0';
  if (cat === 'basic-maths') return 'a2z-1-4';
  if (cat === 'basic-arrays') return 'a2z-3-1';
  if (cat === 'basic-hashing') return 'a2z-1-6';
  if (cat === 'basic-strings') return 'a2z-5-1';
  if (cat === 'basic-recursion') return 'a2z-1-5';
  if (step === 'sorting') return 'a2z-2-2';
  if (step === 'arrays') {
    if (tuf.subLabel?.includes('Hard')) return 'a2z-3-3';
    if (tuf.subLabel?.includes('Medium')) return 'a2z-3-2';
    return 'a2z-3-1';
  }
  if (step === 'hashing') return 'a2z-1-6';
  if (step === 'binary-search') return 'a2z-4-2';
  if (step === 'strings-basic-and-medium') return 'a2z-5-2';
  if (step === 'recursion') return 'a2z-7-2';
  if (step === 'linked-list') {
    if (cat.includes('doubly') || tuf.subLabel?.includes('Doubly')) return 'a2z-6-2';
    if (cat.includes('single') || tuf.subLabel?.includes('Single')) return 'a2z-6-1';
    if (tuf.subLabel?.includes('Hard')) return 'a2z-6-5';
    return 'a2z-6-3';
  }
  if (step === 'bit-manipulation') return 'a2z-8-2';
  if (step === 'greedy-algorithms') return 'a2z-12-2';
  if (step === 'sliding-window-and-2-pointer') return 'a2z-10-1';
  if (step === 'stack-and-queues') return 'a2z-9-3';
  if (step === 'binary-trees') return 'a2z-13-2';
  if (step === 'binary-search-trees') return 'a2z-14-2';
  if (step === 'heaps') return 'a2z-11-1';
  if (step === 'graph') {
    if (tuf.subLabel?.includes('Shortest')) return 'a2z-15-4';
    if (tuf.subLabel?.includes('Spanning')) return 'a2z-15-5';
    return 'a2z-15-2';
  }
  if (step === 'dynamic-programming') {
    if (tuf.subLabel?.includes('subsequences')) return 'a2z-16-4';
    if (tuf.subLabel?.includes('strings')) return 'a2z-16-5';
    if (tuf.subLabel?.includes('grids')) return 'a2z-16-3';
    if (tuf.subLabel?.includes('1D')) return 'a2z-16-2';
    return 'a2z-16-4';
  }
  if (step === 'tries') return 'a2z-17-2';
  if (step === 'strings--advanced-algo') return 'a2z-18-1';
  if (step === 'maths') return 'a2z-8-3';
  return null;
}

function safeSlugId(slug) {
  return String(slug || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function applyEnrichment(p, tuf, stats) {
  if (tuf.article) {
    const canonicalArticle = tuf.article.startsWith('http')
      ? tuf.article
      : `https://takeuforward.org${tuf.article}`;
    if (p.links.article !== canonicalArticle) {
      p.links.article = canonicalArticle;
      stats.updatedArticles += 1;
    }
  }

  if (tuf.youtube) {
    p.links.youtube = tuf.youtube;
    stats.upgradedVideos += 1;
  }

  if (tuf.leetcode && !p.links.leetcode && tuf.leetcode.includes('leetcode.com/problems/')) {
    p.links.leetcode = tuf.leetcode;
    stats.addedLeetcode += 1;
  } else if (tuf.leetcode) {
    stats.confirmedLeetcode += 1;
  }

  // Pattern problems use TUF's own free practice pages instead of Code360
  if (tuf.category === 'patterns' && tuf.slug) {
    p.links.practice = `https://takeuforward.org/practice/dsa/${tuf.slug}`;
    p.links.codestudio = null;
    stats.patternsSwapped += 1;
  } else if (
    tuf.slug &&
    !tuf.isPremium &&
    tuf.type === 'practice' &&
    !p.links.leetcode &&
    !p.links.gfg &&
    !p.links.codestudio &&
    !p.links.practice
  ) {
    p.links.practice = `https://takeuforward.org/practice/dsa/${tuf.slug}`;
  }
}

function build() {
  const a2z = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/a2z.json'), 'utf8'));
  const tufItems = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'data-pipeline/sources/tuf-live-extract.json'), 'utf8')
  );

  // Index existing problems
  const allProblems = [];
  const byId = new Map();
  const subStepById = new Map();
  for (const step of a2z.steps) {
    for (const sub of step.subSteps) {
      subStepById.set(sub.id, sub);
      for (const p of sub.problems) {
        allProblems.push(p);
        byId.set(p.id, p);
      }
    }
  }

  const usedTuf = new Set();
  const matchedProbIds = new Set();
  const stats = {
    updatedArticles: 0,
    upgradedVideos: 0,
    addedLeetcode: 0,
    confirmedLeetcode: 0,
    patternsSwapped: 0,
    addedProblems: 0,
  };

  // Pass 0: explicit verified slug aliases
  for (let i = 0; i < tufItems.length; i++) {
    const tuf = tufItems[i];
    const targetId = SLUG_TO_EXISTING_ID[tuf.slug];
    if (targetId && byId.has(targetId)) {
      usedTuf.add(i);
      matchedProbIds.add(targetId);
      applyEnrichment(byId.get(targetId), tuf, stats);
    }
  }

  // Pass 1: exact LeetCode slug match
  for (const p of allProblems) {
    if (matchedProbIds.has(p.id)) continue;
    const pSlug = extractLcSlug(p.links.leetcode);
    if (!pSlug) continue;
    const idx = tufItems.findIndex(
      (t, i) => !usedTuf.has(i) && extractLcSlug(t.leetcode) === pSlug
    );
    if (idx !== -1) {
      usedTuf.add(idx);
      matchedProbIds.add(p.id);
      applyEnrichment(p, tufItems[idx], stats);
    }
  }

  // Pass 2: exact canonical title match
  for (const p of allProblems) {
    if (matchedProbIds.has(p.id)) continue;
    const pc = canon(p.title);
    const idx = tufItems.findIndex((t, i) => !usedTuf.has(i) && canon(t.title) === pc);
    if (idx !== -1) {
      usedTuf.add(idx);
      matchedProbIds.add(p.id);
      applyEnrichment(p, tufItems[idx], stats);
    }
  }

  // Pass 3: high-confidence containment match
  for (const p of allProblems) {
    if (matchedProbIds.has(p.id)) continue;
    const pc = canon(p.title);
    const qSize = pc.split(' ').filter(Boolean).length;
    const threshold = qSize <= 2 ? 1 : qSize === 3 ? 0.85 : 0.75;
    let best = -1;
    let bestScore = 0;
    for (let i = 0; i < tufItems.length; i++) {
      if (usedTuf.has(i)) continue;
      const tc = canon(tufItems[i].title);
      const score = Math.max(containmentScore(pc, tc), containmentScore(tc, pc));
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    if (best !== -1 && bestScore >= threshold) {
      usedTuf.add(best);
      matchedProbIds.add(p.id);
      applyEnrichment(p, tufItems[best], stats);
    }
  }

  // Pass 4: Add genuinely new items from live TUF into our A2Z sheet
  // Create Step 1's new "Fundamentals of Programming" subStep if needed
  const fundamentalsItems = tufItems.filter(
    (t, i) => !usedTuf.has(i) && t.category === 'fundamentals-of-programming'
  );
  if (fundamentalsItems.length > 0 && !subStepById.has('a2z-1-0')) {
    const fundamentalsSub = {
      id: 'a2z-1-0',
      title: 'Fundamentals of Programming',
      videoUrl: fundamentalsItems[0].youtube || null,
      problems: [],
    };
    a2z.steps[0].subSteps.unshift(fundamentalsSub);
    subStepById.set('a2z-1-0', fundamentalsSub);
  }

  const seenNewIds = new Set();
  for (let i = 0; i < tufItems.length; i++) {
    if (usedTuf.has(i)) continue;
    const tuf = tufItems[i];
    if (SKIP_NEW_SLUGS.has(tuf.slug)) continue;

    const targetSubId = resolveTargetSubStep(tuf);
    const targetSub = targetSubId ? subStepById.get(targetSubId) : null;
    if (!targetSub) continue;

    // Build verified links
    const links = {
      leetcode:
        tuf.leetcode && tuf.leetcode.includes('leetcode.com/problems/') ? tuf.leetcode : null,
      gfg: null,
      codestudio: null,
      youtube: tuf.youtube || null,
      article: tuf.article
        ? tuf.article.startsWith('http')
          ? tuf.article
          : `https://takeuforward.org${tuf.article}`
        : null,
    };

    if (tuf.slug && !tuf.isPremium) {
      if (tuf.type === 'practice' && !links.leetcode) {
        links.practice = `https://takeuforward.org/practice/dsa/${tuf.slug}`;
      } else if (tuf.type === 'learning' && !links.article && !links.youtube) {
        links.practice = `https://takeuforward.org/learning/dsa/${tuf.slug}`;
      }
    }

    // Only add items that have at least one real, free, resolvable link
    const hasAnyLink = Boolean(
      links.leetcode || links.article || links.youtube || links.practice
    );
    if (!hasAnyLink) continue;

    const newId = `a2z-tuf-${safeSlugId(tuf.slug || tuf.title)}`;
    if (seenNewIds.has(newId) || byId.has(newId)) continue;
    seenNewIds.add(newId);

    targetSub.problems.push({
      id: newId,
      title: tuf.title,
      difficulty: tuf.difficulty || 'Practice',
      links,
    });
    stats.addedProblems += 1;
  }

  const finalTotal = a2z.steps.reduce(
    (sum, s) => sum + s.subSteps.reduce((ss, sub) => ss + sub.problems.length, 0),
    0
  );

  fs.writeFileSync(path.join(ROOT, 'src/data/a2z.json'), JSON.stringify(a2z, null, 2) + '\n');
  console.log(
    `[enrich-a2z] matched ${usedTuf.size}/${tufItems.length} TUF items against ${allProblems.length} existing problems`
  );
  console.log(
    `[enrich-a2z] ${stats.updatedArticles} article links updated, ${stats.upgradedVideos} precise video links, ` +
      `+${stats.addedLeetcode} new LeetCode links (${stats.confirmedLeetcode} cross-checked)`
  );
  console.log(
    `[enrich-a2z] +${stats.addedProblems} new Striver A2Z items added -> ${finalTotal} total problems`
  );
  console.log(
    `[enrich-a2z] ${stats.patternsSwapped} pattern problems switched from Code360 to takeUforward's own practice page`
  );
}

build();
