// Builds src/data/sysdesign.json from the modular placement curriculum sources
// and enforces strict schema, ID uniqueness, and non-empty study notes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SYSDESIGN_PART1 } from './sources/sysdesign-part1.mjs';
import { SYSDESIGN_PART2 } from './sources/sysdesign-part2.mjs';
import { SYSDESIGN_PART3 } from './sources/sysdesign-part3.mjs';
import { SYSDESIGN_PART4 } from './sources/sysdesign-part4.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + '/..';
const VALID_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard', 'Practice']);

function build() {
  const groups = [
    ...SYSDESIGN_PART1,
    ...SYSDESIGN_PART2,
    ...SYSDESIGN_PART3,
    ...SYSDESIGN_PART4,
  ];

  const seenGroupIds = new Set();
  const seenProblemIds = new Set();
  let totalProblems = 0;

  for (const g of groups) {
    if (!g.id || !g.title || !Array.isArray(g.problems) || g.problems.length === 0) {
      throw new Error(`[sysdesign] Invalid group definition: ${JSON.stringify(g.id)}`);
    }
    if (seenGroupIds.has(g.id)) {
      throw new Error(`[sysdesign] Duplicate group id: ${g.id}`);
    }
    seenGroupIds.add(g.id);

    for (const p of g.problems) {
      if (!p.id || !p.title || !VALID_DIFFICULTIES.has(p.difficulty)) {
        throw new Error(`[sysdesign] Invalid problem ${p.id}: difficulty=${p.difficulty}`);
      }
      if (seenProblemIds.has(p.id)) {
        throw new Error(`[sysdesign] Duplicate problem id: ${p.id}`);
      }
      seenProblemIds.add(p.id);

      const linkCount = Object.values(p.links || {}).filter(Boolean).length;
      if (linkCount === 0) {
        throw new Error(`[sysdesign] Problem ${p.id} has zero links`);
      }
      if (!p.studyNote || p.studyNote.trim().length < 120) {
        throw new Error(`[sysdesign] Problem ${p.id} is missing a detailed studyNote`);
      }
      totalProblems++;
    }
  }

  const out = {
    trackId: 'sysdesign',
    title: 'System Design Mastery',
    groups,
  };

  fs.writeFileSync(
    path.join(ROOT, 'src/data/sysdesign.json'),
    JSON.stringify(out, null, 2) + '\n'
  );
  console.log(`[sysdesign] built ${groups.length} modules, ${totalProblems} topics & drills`);
}

build();
