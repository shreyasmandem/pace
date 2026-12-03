// Compiles the original topic-notes source into src/data/topic-notes.json,
// and validates every A2Z key actually exists in the generated a2z.json so a
// typo'd id doesn't silently vanish.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { a2zNotes, neetcodeNotes, sysdesignNotes, aimlNotes, mlcoreNotes } from './topic-notes-source.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + '/..';

function build() {
  const a2z = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/a2z.json'), 'utf8'));
  const validIds = new Set(a2z.steps.flatMap((s) => s.subSteps.map((sub) => sub.id)));

  const badKeys = Object.keys(a2zNotes).filter((id) => !validIds.has(id));
  if (badKeys.length) {
    throw new Error(`[topic-notes] a2z note keys not found in a2z.json: ${badKeys.join(', ')}`);
  }
  const missing = [...validIds].filter((id) => !(id in a2zNotes));
  if (missing.length) {
    console.warn(`[topic-notes] a2z subSteps with no note yet: ${missing.join(', ')}`);
  }

  const sysdesign = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/sysdesign.json'), 'utf8'));
  const validSdIds = new Set(sysdesign.groups.map((g) => g.id));
  const badSdKeys = Object.keys(sysdesignNotes).filter((id) => !validSdIds.has(id));
  if (badSdKeys.length) {
    throw new Error(`[topic-notes] sysdesign note keys not found in sysdesign.json: ${badSdKeys.join(', ')}`);
  }
  const missingSd = [...validSdIds].filter((id) => !(id in sysdesignNotes));
  if (missingSd.length) {
    throw new Error(`[topic-notes] sysdesign groups missing notes: ${missingSd.join(', ')}`);
  }

  const aiml = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/aiml.json'), 'utf8'));
  const validAiIds = new Set(aiml.groups.map((g) => g.id));
  const badAiKeys = Object.keys(aimlNotes).filter((id) => !validAiIds.has(id));
  if (badAiKeys.length) {
    throw new Error(`[topic-notes] aiml note keys not found in aiml.json: ${badAiKeys.join(', ')}`);
  }
  const missingAi = [...validAiIds].filter((id) => !(id in aimlNotes));
  if (missingAi.length) {
    throw new Error(`[topic-notes] aiml groups missing notes: ${missingAi.join(', ')}`);
  }

  const mlcore = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/mlcore.json'), 'utf8'));
  const validMlIds = new Set(mlcore.groups.map((g) => g.id));
  const badMlKeys = Object.keys(mlcoreNotes).filter((id) => !validMlIds.has(id));
  if (badMlKeys.length) {
    throw new Error(`[topic-notes] mlcore note keys not found in mlcore.json: ${badMlKeys.join(', ')}`);
  }
  const missingMl = [...validMlIds].filter((id) => !(id in mlcoreNotes));
  if (missingMl.length) {
    throw new Error(`[topic-notes] mlcore groups missing notes: ${missingMl.join(', ')}`);
  }

  const out = {
    a2z: a2zNotes,
    neetcode: neetcodeNotes,
    sysdesign: sysdesignNotes,
    aiml: aimlNotes,
    mlcore: mlcoreNotes,
  };
  fs.writeFileSync(path.join(ROOT, 'src/data/topic-notes.json'), JSON.stringify(out, null, 2) + '\n');
  console.log(
    `[topic-notes] ${Object.keys(a2zNotes).length} a2z notes, ${Object.keys(neetcodeNotes).length} neetcode notes, ${Object.keys(sysdesignNotes).length} sysdesign notes, ${Object.keys(aimlNotes).length} aiml notes, ${Object.keys(mlcoreNotes).length} mlcore notes`
  );
}

build();
