import { ALL_TRACKS, TRACK_META, TRACK_ORDER } from '../data';
import { isReviewDue } from './spacedRepetition';
import type { Problem, ReviewState, TrackId } from '../types';

export type CheatSheetScope =
  | 'bookmarks_notes'
  | 'due_weak'
  | 'csfund'
  | 'behavioral'
  | 'quant'
  | 'mlcore'
  | 'aiml'
  | 'sysdesign';

export const CHEAT_SHEET_SCOPES: Array<{ id: CheatSheetScope; label: string; desc: string }> = [
  {
    id: 'bookmarks_notes',
    label: 'Bookmarked & Personal Notes',
    desc: 'Every bookmarked Study Guide + all personal notes you wrote',
  },
  {
    id: 'due_weak',
    label: 'Due & Shaky Reviews (SM-2)',
    desc: 'All overdue/due items and cards rated Again or Hard',
  },
  {
    id: 'csfund',
    label: 'CS Fundamentals Mastery',
    desc: 'Complete 101-item OS, DBMS, SQL, CN, OOP, Arch & Security guide',
  },
  {
    id: 'behavioral',
    label: 'Behavioral, HM & Project Deep-Dive',
    desc: 'Complete 56-item STARL, Amazon 16 LPs, Deep-Dive & Negotiation playbook',
  },
  {
    id: 'quant',
    label: 'Probability, Puzzles & Quant / OA',
    desc: 'Complete 64-item Stat 110, Markov, Game Theory, Puzzles & 80-in-8 guide',
  },
  {
    id: 'mlcore',
    label: 'Core ML & LLM Mechanics',
    desc: 'Complete 110-item ML math, Transformer & RLHF study guide',
  },
  {
    id: 'aiml',
    label: 'AI & ML System Design',
    desc: 'Complete 110-item frontier AI/ML systems study guide',
  },
  {
    id: 'sysdesign',
    label: 'System Design Mastery',
    desc: 'Complete 116-item HLD, LLD & DDIA study guide',
  },
];

export interface RevisionSheetItem {
  id: string;
  trackLabel: string;
  groupTitle: string;
  title: string;
  difficulty: string;
  sourceRef?: string;
  studyNote?: string;
  personalNote?: string;
  reviewRating?: string;
  problem: Problem;
}

export interface RevisionStoreSlice {
  bookmarks: Record<string, boolean>;
  notes: Record<string, string>;
  reviews: Record<string, ReviewState>;
}

export function collectRevisionItems(
  scope: CheatSheetScope,
  state: RevisionStoreSlice
): RevisionSheetItem[] {
  const items: RevisionSheetItem[] = [];
  const seen = new Set<string>();

  const studyTrackList: TrackId[] = ['csfund', 'behavioral', 'quant', 'mlcore', 'aiml', 'sysdesign'];
  const targetTracks: TrackId[] =
    studyTrackList.includes(scope as TrackId)
      ? [scope as TrackId]
      : [...studyTrackList, ...TRACK_ORDER.filter((t) => !studyTrackList.includes(t))];

  for (const trackId of targetTracks) {
    const track = ALL_TRACKS[trackId];
    const meta = TRACK_META[trackId];
    if (!track || !meta) continue;

    for (const group of track.groups) {
      for (const p of group.problems) {
        if (seen.has(p.id)) continue;

        const isBookmarked = Boolean(state.bookmarks?.[p.id]);
        const personalNote = state.notes?.[p.id]?.trim() || '';
        const rev = state.reviews?.[p.id];
        const isWeakOrDue =
          Boolean(rev) &&
          (isReviewDue(rev) || rev.rating === 'again' || rev.rating === 'hard');

        let include = false;
        if (scope === 'bookmarks_notes') {
          include = isBookmarked || Boolean(personalNote);
        } else if (scope === 'due_weak') {
          include = isWeakOrDue;
        } else {
          include = true;
        }

        if (!include) continue;
        seen.add(p.id);
        items.push({
          id: p.id,
          trackLabel: meta.label,
          groupTitle: group.title,
          title: p.title,
          difficulty: p.difficulty,
          sourceRef: p.sourceRef || p.ddiaRef,
          studyNote: p.studyNote,
          personalNote: personalNote || undefined,
          reviewRating: rev?.rating,
          problem: p,
        });
      }
    }
  }

  return items;
}

export function buildRevisionMarkdown(
  scope: CheatSheetScope,
  state: RevisionStoreSlice
): { filename: string; markdown: string; count: number } {
  const items = collectRevisionItems(scope, state);
  const scopeMeta = CHEAT_SHEET_SCOPES.find((s) => s.id === scope);
  const dateStr = new Date().toISOString().slice(0, 10);

  const lines: string[] = [
    `# Pace Interview-Eve Revision Sheet — ${scopeMeta?.label || scope}`,
    '',
    `> Generated on ${dateStr} · **${items.length} item${items.length === 1 ? '' : 's'}**`,
    '',
  ];

  if (items.length === 0) {
    lines.push('_No matching items found for this scope yet. Bookmark Study Guides, add personal notes, or pick a full curriculum track._');
  } else {
    let lastGroup = '';
    for (const item of items) {
      const groupHeading = `${item.trackLabel} — ${item.groupTitle}`;
      if (groupHeading !== lastGroup) {
        lines.push(`---`, '', `## ${groupHeading}`, '');
        lastGroup = groupHeading;
      }

      lines.push(`### ${item.title} (${item.difficulty})`);
      if (item.sourceRef) {
        lines.push(`*Source: ${item.sourceRef}*`);
      }
      if (item.reviewRating) {
        lines.push(`*SM-2 Confidence: ${item.reviewRating.toUpperCase()}*`);
      }
      lines.push('');

      if (item.studyNote) {
        lines.push(item.studyNote.trim(), '');
      }
      if (item.personalNote) {
        lines.push(`#### My Personal Notes`, '', item.personalNote, '');
      }

      const links = Object.entries(item.problem.links || {})
        .filter(([, url]) => Boolean(url))
        .map(([k, url]) => `[${k}](${url})`);
      if (links.length > 0) {
        lines.push(`**Links:** ${links.join(' · ')}`, '');
      }
    }
  }

  return {
    filename: `pace-revision-${scope}-${dateStr}.md`,
    markdown: lines.join('\n'),
    count: items.length,
  };
}

export function downloadRevisionMarkdown(scope: CheatSheetScope, state: RevisionStoreSlice): number {
  const { filename, markdown, count } = buildRevisionMarkdown(scope, state);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return count;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatPrintInline(line: string): string {
  return escapeHtml(line)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function markdownToSimplePrintHtml(md: string): string {
  const blocks = md.split(/```[^\n`]*\r?\n([\s\S]*?)```/g);
  const out: string[] = [];

  for (let b = 0; b < blocks.length; b++) {
    if (b % 2 === 1) {
      out.push(`<pre><code>${escapeHtml(blocks[b])}</code></pre>`);
      continue;
    }
    const lines = blocks[b].split(/\r?\n/);
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (
        trimmed.startsWith('|') &&
        trimmed.endsWith('|') &&
        i + 1 < lines.length &&
        /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())
      ) {
        const parseRow = (r: string) =>
          r.trim().slice(1, -1).split('|').map((c) => c.trim());
        const headers = parseRow(line);
        const rows: string[][] = [];
        let j = i + 2;
        while (j < lines.length && lines[j].trim().startsWith('|') && lines[j].trim().endsWith('|')) {
          rows.push(parseRow(lines[j]));
          j++;
        }
        out.push(
          `<table><thead><tr>${headers
            .map((h) => `<th>${formatPrintInline(h)}</th>`)
            .join('')}</tr></thead><tbody>${rows
            .map(
              (r) =>
                `<tr>${r.map((c) => `<td>${formatPrintInline(c)}</td>`).join('')}</tr>`
            )
            .join('')}</tbody></table>`
        );
        i = j;
        continue;
      }

      if (trimmed.startsWith('### ')) {
        out.push(`<h4>${formatPrintInline(trimmed.slice(4))}</h4>`);
      } else if (trimmed.startsWith('## ')) {
        out.push(`<h3>${formatPrintInline(trimmed.slice(3))}</h3>`);
      } else if (trimmed.startsWith('# ')) {
        out.push(`<h2>${formatPrintInline(trimmed.slice(2))}</h2>`);
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        out.push(`<div class="li">• ${formatPrintInline(trimmed.slice(2))}</div>`);
      } else if (/^\d+\.\s+/.test(trimmed)) {
        out.push(`<div class="li">${formatPrintInline(trimmed)}</div>`);
      } else if (trimmed) {
        out.push(`<p>${formatPrintInline(trimmed)}</p>`);
      }
      i++;
    }
  }
  return out.join('\n');
}

export function printRevisionPdf(scope: CheatSheetScope, state: RevisionStoreSlice): number {
  const items = collectRevisionItems(scope, state);
  const scopeMeta = CHEAT_SHEET_SCOPES.find((s) => s.id === scope);
  const dateStr = new Date().toISOString().slice(0, 10);

  const bodyHtml =
    items.length === 0
      ? '<p>No matching items found for this scope yet.</p>'
      : items
          .map(
            (item) => `
      <article class="card">
        <div class="meta">${escapeHtml(item.trackLabel)} · ${escapeHtml(item.groupTitle)} · ${escapeHtml(item.difficulty)}</div>
        <h2>${escapeHtml(item.title)}</h2>
        ${item.sourceRef ? `<div class="ref">${escapeHtml(item.sourceRef)}</div>` : ''}
        ${item.studyNote ? `<div class="noteBody">${markdownToSimplePrintHtml(item.studyNote)}</div>` : ''}
        ${
          item.personalNote
            ? `<div class="personal"><strong>Personal Notes:</strong><p>${escapeHtml(item.personalNote).replace(/\n/g, '<br/>')}</p></div>`
            : ''
        }
      </article>`
          )
          .join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Pace Revision Sheet — ${escapeHtml(scopeMeta?.label || scope)}</title>
  <style>
    @page { margin: 16mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #16171b;
      background: #fff;
      line-height: 1.5;
      font-size: 10.5pt;
      max-width: 820px;
      margin: 0 auto;
      padding: 16px;
    }
    header {
      border-bottom: 2px solid #d9560a;
      padding-bottom: 10px;
      margin-bottom: 18px;
    }
    header h1 { margin: 0 0 4px; font-size: 17pt; }
    header .sub { color: #555; font-size: 9.5pt; }
    .card {
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 14px;
      break-inside: avoid;
    }
    .meta { font-size: 8.5pt; color: #666; text-transform: uppercase; letter-spacing: 0.03em; margin-bottom: 3px; }
    .card h2 { margin: 0 0 6px; font-size: 12.5pt; color: #111; }
    .card h3, .card h4 { margin: 8px 0 4px; font-size: 10.5pt; }
    .ref { display: inline-block; font-size: 8.5pt; background: #f4f2ec; padding: 2px 7px; border-radius: 4px; color: #444; margin-bottom: 8px; }
    p { margin: 4px 0; }
    .li { margin: 3px 0 3px 12px; }
    code { font-family: ui-monospace, Menlo, monospace; font-size: 9pt; background: #f3f3f5; padding: 1px 4px; border-radius: 3px; }
    pre { background: #f6f6f8; border: 1px solid #e2e2e8; border-radius: 6px; padding: 8px 10px; overflow-x: auto; font-size: 8.5pt; }
    pre code { background: none; padding: 0; }
    table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 9pt; }
    th, td { border: 1px solid #d8d8de; padding: 5px 7px; text-align: left; vertical-align: top; }
    th { background: #f4f2ec; font-weight: 600; }
    .personal { margin-top: 8px; padding: 8px 10px; background: #fff7f2; border-left: 3px solid #d9560a; border-radius: 4px; }
    .printBar { display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 12px; }
    .printBar button { padding: 6px 14px; border-radius: 6px; border: none; background: #d9560a; color: #fff; font-weight: 600; cursor: pointer; }
    @media print { .printBar { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="printBar">
    <button onclick="window.print()">Print / Save as PDF</button>
  </div>
  <header>
    <h1>Pace Interview-Eve Revision Sheet</h1>
    <div class="sub">${escapeHtml(scopeMeta?.label || scope)} · Generated ${dateStr} · ${items.length} item${items.length === 1 ? '' : 's'}</div>
  </header>
  ${bodyHtml}
</body>
</html>`;

  const win = window.open('', '_blank', 'width=920,height=760');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      try {
        win.print();
      } catch {
        // ignore if user closed print tab
      }
    }, 350);
  }
  return items.length;
}
