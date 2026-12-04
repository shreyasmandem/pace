import { useEffect, useId, useState } from 'react';
import { Check, Code2, Copy, Eye } from 'lucide-react';
import { usePaceStore } from '../state/store';
import styles from './AITutorDrawer.module.css';

interface MermaidDiagramProps {
  code: string;
  isStreaming?: boolean;
}

let mermaidModulePromise: Promise<typeof import('mermaid')> | null = null;
let renderCounter = 0;

function getMermaid() {
  if (!mermaidModulePromise) {
    mermaidModulePromise = import('mermaid');
  }
  return mermaidModulePromise;
}

function resolveIsLightTheme(pref: 'light' | 'dark' | 'system'): boolean {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light') return true;
    if (attr === 'dark') return false;
  }
  if (pref === 'light') return true;
  if (pref === 'dark') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches;
  }
  return false;
}

export default function MermaidDiagram({ code, isStreaming }: MermaidDiagramProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const themePref = usePaceStore((s) => s.theme);
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);

  const isLight = resolveIsLightTheme(themePref);

  useEffect(() => {
    if (isStreaming || showCode) return;
    let cancelled = false;

    async function renderDiagram() {
      try {
        const mod = await getMermaid();
        const mermaid = mod.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: isLight ? 'default' : 'dark',
          themeVariables: isLight
            ? {
                fontFamily: 'IBM Plex Sans, system-ui, sans-serif',
                primaryColor: '#fff4ec',
                primaryTextColor: '#16171b',
                primaryBorderColor: '#d9560a',
                lineColor: '#55565f',
                secondaryColor: '#f1eee7',
                tertiaryColor: '#ffffff',
                background: '#ffffff',
              }
            : {
                fontFamily: 'IBM Plex Sans, system-ui, sans-serif',
                primaryColor: '#1d1f2a',
                primaryTextColor: '#f2f1ed',
                primaryBorderColor: '#ff7a29',
                lineColor: '#9c9da8',
                secondaryColor: '#171822',
                tertiaryColor: '#121319',
                background: '#0e0f13',
              },
        });
        const uniqueId = `pace_mmd_${reactId}_${++renderCounter}`;
        const { svg: renderedSvg } = await mermaid.render(uniqueId, code.trim());
        if (!cancelled) {
          setSvg(renderedSvg);
          setFailed(false);
        }
      } catch {
        if (!cancelled) {
          setFailed(true);
          setSvg(null);
        }
      }
    }

    renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [code, isLight, isStreaming, showCode, reactId]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className={styles.mermaidWrapper}>
      <div className={styles.codeBlockHeader}>
        <span className={styles.codeBlockLang}>DIAGRAM · MERMAID</span>
        <div className={styles.mermaidHeaderBtns}>
          {!isStreaming && !failed && (
            <button
              type="button"
              className={styles.copyBtn}
              onClick={() => setShowCode((v) => !v)}
              title={showCode ? 'Show rendered diagram' : 'Inspect Mermaid source'}
            >
              {showCode ? <Eye size={12} /> : <Code2 size={12} />}
              <span>{showCode ? 'Diagram' : 'Code'}</span>
            </button>
          )}
          <button type="button" className={styles.copyBtn} onClick={handleCopy} title="Copy Mermaid code">
            {copied ? <Check size={12} className={styles.copyCheck} /> : <Copy size={12} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {isStreaming ? (
        <div className={styles.mermaidLoading}>Streaming diagram…</div>
      ) : showCode || failed ? (
        <pre className={styles.codePre}>
          <code>{code}</code>
        </pre>
      ) : svg ? (
        <div
          className={styles.mermaidCanvas}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className={styles.mermaidLoading}>Rendering diagram…</div>
      )}
    </div>
  );
}
