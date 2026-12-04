import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { usePaceStore } from '../state/store';
import { runPythonCode, type PythonRunResult } from '../lib/pyodideRunner';
import { getStarterCode } from '../lib/codeTemplates';
import styles from './PythonScratchpad.module.css';

export interface PythonScratchpadProps {
  draftKey: string;
  problemId?: string;
  title: string;
  mode: 'dsa' | 'sysdesign' | 'aiml' | 'mlcore' | 'csfund' | 'behavioral' | 'quant';
  onAskPacerReview: (code: string, result: PythonRunResult | null) => void;
}

export default function PythonScratchpad({
  draftKey,
  problemId,
  title,
  mode,
  onAskPacerReview,
}: PythonScratchpadProps) {
  const savedDraft = usePaceStore((s) => s.codeDrafts?.[draftKey]);
  const setCodeDraft = usePaceStore((s) => s.setCodeDraft);
  const clearCodeDraft = usePaceStore((s) => s.clearCodeDraft);

  const starter = getStarterCode(problemId, title, mode);
  const [code, setCode] = useState<string>(() => savedDraft || starter);
  const [running, setRunning] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [result, setResult] = useState<PythonRunResult | null>(null);
  const [copied, setCopied] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  // Sync editor when switching between items
  useEffect(() => {
    const existing = usePaceStore.getState().codeDrafts?.[draftKey];
    setCode(existing || getStarterCode(problemId, title, mode));
    setResult(null);
    setStatusMsg(null);
  }, [draftKey, problemId, title, mode]);

  const handleChange = (next: string) => {
    setCode(next);
    setCodeDraft(draftKey, next);
  };

  const handleRun = async () => {
    if (running) return;
    setRunning(true);
    setStatusMsg('Starting Python runtime…');
    try {
      const res = await runPythonCode(code, {
        preloadNumpy: mode === 'mlcore' || mode === 'aiml',
        onStatus: (msg) => setStatusMsg(msg),
      });
      setResult(res);
    } finally {
      setRunning(false);
      setStatusMsg(null);
    }
  };

  const handleReset = () => {
    clearCodeDraft(draftKey);
    setCode(starter);
    setResult(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = code.slice(0, start) + '    ' + code.slice(end);
      handleChange(next);
      requestAnimationFrame(() => {
        if (editorRef.current) {
          editorRef.current.selectionStart = editorRef.current.selectionEnd = start + 4;
        }
      });
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <div className={styles.meta}>
          <Terminal size={13} />
          <span className={styles.langBadge}>
            {mode === 'mlcore' || mode === 'aiml' ? 'Python 3 · NumPy (Pyodide)' : 'Python 3 (Pyodide)'}
          </span>
        </div>
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.toolBtn}
            onClick={handleCopy}
            title="Copy code"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            className={styles.toolBtn}
            onClick={handleReset}
            title="Reset to starter template"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            className={styles.runBtn}
            onClick={handleRun}
            disabled={running}
            title="Run Python (Ctrl/Cmd + Enter)"
          >
            {running ? <Loader2 size={13} className={styles.spin} /> : <Play size={12} fill="currentColor" />}
            <span>{running ? 'Running…' : 'Run Python'}</span>
          </button>
        </div>
      </div>

      <div className={styles.editorWrap}>
        <textarea
          ref={editorRef}
          className={styles.editor}
          value={code}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Python code editor"
        />
      </div>

      <div className={styles.console}>
        <div className={styles.consoleHeader}>
          <div className={styles.consoleStatus}>
            {running ? (
              <>
                <Loader2 size={12} className={styles.spin} />
                <span>{statusMsg || 'Running…'}</span>
              </>
            ) : result ? (
              result.ok ? (
                <>
                  <CheckCircle2 size={12} className={styles.okIcon} />
                  <span>
                    Passed · <span className="mono">{result.durationMs}ms</span>
                    {result.loadedNumpy ? ' · NumPy ready' : ''}
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle size={12} className={styles.errIcon} />
                  <span>
                    Error · <span className="mono">{result.durationMs}ms</span>
                  </span>
                </>
              )
            ) : (
              <span>Output · Press ⌘/Ctrl+Enter or click Run Python</span>
            )}
          </div>

          <button
            type="button"
            className={styles.reviewBtn}
            onClick={() => onAskPacerReview(code, result)}
            disabled={!code.trim()}
          >
            <Sparkles size={12} />
            <span>Review with Pacer</span>
          </button>
        </div>

        <pre className={styles.consoleBody}>
          {result ? (
            <>
              {result.stdout && <span className={styles.stdout}>{result.stdout}</span>}
              {result.stderr && <span className={styles.stderr}>{result.stderr}</span>}
              {!result.stdout && !result.stderr && (
                <span className={styles.muted}>(No stdout produced)</span>
              )}
            </>
          ) : (
            <span className={styles.muted}>
              Runs 100% locally in your browser via WebAssembly (Pyodide + NumPy). Drafts auto-save per item.
            </span>
          )}
        </pre>
      </div>
    </div>
  );
}
