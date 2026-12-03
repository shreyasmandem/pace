// Builds src/data/mlcore.json from the modular Core ML & LLM Mechanics sources
// and enforces strict schema, ID uniqueness, and rich study notes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MLCORE_PART1 } from './sources/mlcore-part1.mjs';
import { MLCORE_PART2 } from './sources/mlcore-part2.mjs';
import { MLCORE_PART3 } from './sources/mlcore-part3.mjs';
import { MLCORE_PART4 } from './sources/mlcore-part4.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + '/..';
const VALID_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard', 'Practice']);

function build() {
  const groups = [...MLCORE_PART1, ...MLCORE_PART2, ...MLCORE_PART3, ...MLCORE_PART4];

  const seenGroupIds = new Set();
  const seenProblemIds = new Set();
  let totalProblems = 0;

  for (const g of groups) {
    if (!g.id || !g.title || !Array.isArray(g.problems) || g.problems.length === 0) {
      throw new Error(`[mlcore] Invalid group definition: ${JSON.stringify(g.id)}`);
    }
    if (seenGroupIds.has(g.id)) {
      throw new Error(`[mlcore] Duplicate group id: ${g.id}`);
    }
    seenGroupIds.add(g.id);

    for (const p of g.problems) {
      if (!p.id || !p.title || !VALID_DIFFICULTIES.has(p.difficulty)) {
        throw new Error(`[mlcore] Invalid problem ${p.id}: difficulty=${p.difficulty}`);
      }
      if (seenProblemIds.has(p.id)) {
        throw new Error(`[mlcore] Duplicate problem id: ${p.id}`);
      }
      seenProblemIds.add(p.id);

      const linkCount = Object.values(p.links || {}).filter(Boolean).length;
      if (linkCount === 0) {
        throw new Error(`[mlcore] Problem ${p.id} has zero links`);
      }
      if (!p.studyNote || p.studyNote.trim().length < 120) {
        throw new Error(`[mlcore] Problem ${p.id} is missing a detailed studyNote`);
      }
      totalProblems++;
    }
  }

  const out = {
    trackId: 'mlcore',
    title: 'Core ML & LLM Mechanics',
    groups,
  };

  fs.writeFileSync(path.join(ROOT, 'src/data/mlcore.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(`[mlcore] built ${groups.length} modules, ${totalProblems} topics & drills`);
}

build();
