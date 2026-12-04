import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import styles from './AITutorDrawer.module.css';

export interface MarkdownViewProps {
  content: string;
  idPrefix?: string;
}

export default function MarkdownView({ content, idPrefix = 'md' }: MarkdownViewProps) {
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
    const segments = str.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
    return segments.map((seg, i) => {
      if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
        return <code key={i} className={styles.inlineCode}>{seg.slice(1, -1)}</code>;
      }
      if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
        const inner = seg.slice(2, -2);
        return (
          <strong key={i} className={styles.bold}>
            {inner.includes('`') ? formatBoldAndCode(inner) : inner}
          </strong>
        );
      }
      if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2) {
        const inner = seg.slice(1, -1);
        return <em key={i}>{inner.includes('`') ? formatBoldAndCode(inner) : inner}</em>;
      }
      return seg;
    });
  };

  const renderInlineMarkdown = (text: string) => {
    const lines = text.split(/\r?\n/);
    const nodes: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Markdown table: | h1 | h2 | followed by | --- | --- |
      if (
        line.trim().startsWith('|') &&
        line.trim().endsWith('|') &&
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
          <div key={`tbl-${i}`} className={styles.tableWrap}>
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
        nodes.push(<h4 key={i} className={styles.h4}>{formatBoldAndCode(line.slice(4))}</h4>);
      } else if (line.startsWith('## ')) {
        nodes.push(<h3 key={i} className={styles.h3}>{formatBoldAndCode(line.slice(3))}</h3>);
      } else if (line.startsWith('# ')) {
        nodes.push(<h2 key={i} className={styles.h2}>{formatBoldAndCode(line.slice(2))}</h2>);
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        nodes.push(
          <div key={i} className={styles.listItem}>
            <span aria-hidden="true">• </span>
            {formatBoldAndCode(line.slice(2))}
          </div>
        );
      } else if (/^\s+-\s+/.test(line)) {
        const trimmed = line.replace(/^\s+-\s+/, '');
        nodes.push(
          <div key={i} className={styles.nestedListItem}>
            <span aria-hidden="true">◦ </span>
            {formatBoldAndCode(trimmed)}
          </div>
        );
      } else {
        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          nodes.push(
            <div key={i} className={styles.numberedItem}>
              <span className={styles.bold}>{numMatch[1]} </span>
              {formatBoldAndCode(numMatch[2])}
            </div>
          );
        } else if (!line.trim()) {
          nodes.push(<div key={i} className={styles.spacer} />);
        } else {
          nodes.push(<p key={i} className={styles.paragraph}>{formatBoldAndCode(line)}</p>);
        }
      }
      i++;
    }

    return nodes;
  };

  try {
    const codeBlockRegex = /```([^\n`]*)\r?\n([\s\S]*?)```/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let blockCounter = 0;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        const textSegment = content.slice(lastIndex, match.index);
        parts.push(
          <div key={`text-${lastIndex}`} className={styles.textBlock}>
            {renderInlineMarkdown(textSegment)}
          </div>
        );
      }

      const lang = match[1].trim() || 'code';
      const code = match[2];
      const codeIndex = blockCounter++;
      const blockCopyKey = `${idPrefix}-${codeIndex}`;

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

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      parts.push(
        <div key="text-end" className={styles.textBlock}>
          {renderInlineMarkdown(content.slice(lastIndex))}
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
