import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import MermaidDiagram from './MermaidDiagram';
import styles from './AITutorDrawer.module.css';

export interface MarkdownViewProps {
  content: string;
  idPrefix?: string;
  isStreaming?: boolean;
}

function renderKatexHtml(tex: string, displayMode: boolean): string | null {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return null;
  }
}

/** Prevents currency sentences like "$100 per month ... $200" from falsely matching inline math while allowing $0$, $1$, $x_i$, etc. */
function looksLikeMath(expr: string): boolean {
  const t = expr.trim();
  if (!t) return false;
  // Block obvious multi-word prose starting with a currency amount like "100 per month and "
  if (/^\d[\d,.]*\s+[a-zA-Z]{2,}/.test(t)) return false;
  return true;
}

export default function MarkdownView({
  content,
  idPrefix = 'md',
  isStreaming = false,
}: MarkdownViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!content || typeof content !== 'string') return null;

  const handleCopyCode = async (code: string, key: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // ignore
    }
  };

  const formatBoldAndCode = (str: string): React.ReactNode => {
    // Split on inline code, \(...\), $...$, **bold**, *italic*
    const segments = str.split(
      /(`[^`]+`|\\\([^\n]+?\\\)|\$(?!\s)(?:\\\$|[^$\n])+?(?<!\s)\$|\*\*[^*]+\*\*|\*[^*\n]+\*)/g
    );
    return segments.map((seg, i) => {
      if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
        return <code key={i} className={styles.inlineCode}>{seg.slice(1, -1)}</code>;
      }
      if (seg.startsWith('\\(') && seg.endsWith('\\)') && seg.length > 4) {
        const expr = seg.slice(2, -2);
        const html = renderKatexHtml(expr, false);
        if (html) {
          return (
            <span
              key={i}
              className={styles.inlineMath}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return seg;
      }
      if (seg.startsWith('$') && seg.endsWith('$') && seg.length > 2 && !seg.startsWith('$$')) {
        const expr = seg.slice(1, -1);
        if (looksLikeMath(expr)) {
          const html = renderKatexHtml(expr, false);
          if (html) {
            return (
              <span
                key={i}
                className={styles.inlineMath}
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          }
        }
        return seg;
      }
      if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
        const inner = seg.slice(2, -2);
        return (
          <strong key={i} className={styles.bold}>
            {inner.includes('`') || inner.includes('$') || inner.includes('\\(')
              ? formatBoldAndCode(inner)
              : inner}
          </strong>
        );
      }
      if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2) {
        const inner = seg.slice(1, -1);
        return (
          <em key={i}>
            {inner.includes('`') || inner.includes('$') || inner.includes('\\(')
              ? formatBoldAndCode(inner)
              : inner}
          </em>
        );
      }
      return seg;
    });
  };

  const renderLines = (text: string, keyPrefix: string) => {
    const lines = text.split(/\r?\n/);
    const nodes: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmedLine = line.trim();

      // Markdown table: | h1 | h2 | followed by | --- | --- |
      if (
        trimmedLine.startsWith('|') &&
        trimmedLine.endsWith('|') &&
        i + 1 < lines.length &&
        /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())
      ) {
        const parseRow = (r: string) =>
          r
            .trim()
            .slice(1, -1)
            .split('|')
            .map((cell) => cell.trim());

        const headers = parseRow(line);
        const rows: string[][] = [];
        let j = i + 2;
        while (j < lines.length && lines[j].trim().startsWith('|') && lines[j].trim().endsWith('|')) {
          rows.push(parseRow(lines[j]));
          j++;
        }

        nodes.push(
          <div key={`${keyPrefix}-tbl-${i}`} className={styles.tableWrap}>
            <table className={styles.mdTable}>
              <thead>
                <tr>
                  {headers.map((h, hIdx) => (
                    <th key={hIdx}>{formatBoldAndCode(h)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, rIdx) => (
                  <tr key={rIdx}>
                    {r.map((cell, cIdx) => (
                      <td key={cIdx}>{formatBoldAndCode(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        i = j;
        continue;
      }

      if (line.startsWith('### ')) {
        nodes.push(<h4 key={`${keyPrefix}-${i}`} className={styles.h4}>{formatBoldAndCode(line.slice(4))}</h4>);
      } else if (line.startsWith('## ')) {
        nodes.push(<h3 key={`${keyPrefix}-${i}`} className={styles.h3}>{formatBoldAndCode(line.slice(3))}</h3>);
      } else if (line.startsWith('# ')) {
        nodes.push(<h2 key={`${keyPrefix}-${i}`} className={styles.h2}>{formatBoldAndCode(line.slice(2))}</h2>);
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        nodes.push(
          <div key={`${keyPrefix}-${i}`} className={styles.listItem}>
            <span aria-hidden="true">• </span>
            {formatBoldAndCode(line.slice(2))}
          </div>
        );
      } else if (/^\s+-\s+/.test(line)) {
        const trimmed = line.replace(/^\s+-\s+/, '');
        nodes.push(
          <div key={`${keyPrefix}-${i}`} className={styles.nestedListItem}>
            <span aria-hidden="true">◦ </span>
            {formatBoldAndCode(trimmed)}
          </div>
        );
      } else {
        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          nodes.push(
            <div key={`${keyPrefix}-${i}`} className={styles.numberedItem}>
              <span className={styles.bold}>{numMatch[1]} </span>
              {formatBoldAndCode(numMatch[2])}
            </div>
          );
        } else if (!trimmedLine) {
          nodes.push(<div key={`${keyPrefix}-${i}`} className={styles.spacer} />);
        } else {
          nodes.push(<p key={`${keyPrefix}-${i}`} className={styles.paragraph}>{formatBoldAndCode(line)}</p>);
        }
      }
      i++;
    }

    return nodes;
  };

  // Pre-pass: split any single-line or multi-line $$ ... $$ or \[ ... \] display math cleanly
  const renderInlineMarkdown = (text: string, segPrefix: string) => {
    const displayMathRegex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])/g;
    const chunks = text.split(displayMathRegex);
    const out: React.ReactNode[] = [];

    chunks.forEach((chunk, idx) => {
      if (!chunk) return;
      if (
        (chunk.startsWith('$$') && chunk.endsWith('$$') && chunk.length > 4) ||
        (chunk.startsWith('\\[') && chunk.endsWith('\\]') && chunk.length > 4)
      ) {
        const expr = chunk.slice(2, -2);
        const html = renderKatexHtml(expr, true);
        if (html) {
          out.push(
            <div
              key={`${segPrefix}-dmath-${idx}`}
              className={styles.mathBlock}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
          return;
        }
      }
      out.push(...renderLines(chunk, `${segPrefix}-l${idx}`));
    });

    return out;
  };

  try {
    // Gracefully close an in-progress fenced block while streaming so live UI never flickers raw ```
    let normalizedContent = content;
    if (isStreaming && (normalizedContent.match(/```/g) || []).length % 2 === 1) {
      normalizedContent += '\n```';
    }

    const codeBlockRegex = /```([^\n`]*)\r?\n([\s\S]*?)```/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let blockCounter = 0;

    while ((match = codeBlockRegex.exec(normalizedContent)) !== null) {
      if (match.index > lastIndex) {
        const textSegment = normalizedContent.slice(lastIndex, match.index);
        parts.push(
          <div key={`text-${lastIndex}`} className={styles.textBlock}>
            {renderInlineMarkdown(textSegment, `s${lastIndex}`)}
          </div>
        );
      }

      const lang = (match[1].trim() || 'code').toLowerCase();
      const code = match[2];
      const codeIndex = blockCounter++;
      const blockCopyKey = `${idPrefix}-${codeIndex}`;

      if (lang === 'mermaid') {
        parts.push(
          <MermaidDiagram
            key={`mmd-${codeIndex}`}
            code={code}
            isStreaming={isStreaming}
          />
        );
      } else {
        parts.push(
          <div key={`code-${codeIndex}`} className={styles.codeBlockWrapper}>
            <div className={styles.codeBlockHeader}>
              <span className={styles.codeBlockLang}>{lang}</span>
              <button
                type="button"
                className={styles.copyBtn}
                onClick={() => handleCopyCode(code, blockCopyKey)}
                title="Copy code"
              >
                {copiedKey === blockCopyKey ? (
                  <>
                    <Check size={12} className={styles.copyCheck} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className={styles.codePre}>
              <code>{code}</code>
            </pre>
          </div>
        );
      }

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < normalizedContent.length) {
      parts.push(
        <div key="text-end" className={styles.textBlock}>
          {renderInlineMarkdown(normalizedContent.slice(lastIndex), 'send')}
        </div>
      );
    }

    return <>{parts}</>;
  } catch {
    return (
      <div className={styles.textBlock}>
        <p className={styles.paragraph}>{content}</p>
      </div>
    );
  }
}
