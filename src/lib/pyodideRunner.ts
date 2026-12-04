// Lazy singleton Pyodide v0.27.5 runner — ZERO upfront impact on Pace's JS bundle!
// Loads WebAssembly Python (+ NumPy on demand) from jsDelivr only when the user clicks "Run Python".

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/';
const PYODIDE_SCRIPT_URL = `${PYODIDE_INDEX_URL}pyodide.js`;

export interface PythonRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  durationMs: number;
  loadedNumpy: boolean;
}

interface PyodideInstance {
  loadPackage: (pkg: string | string[]) => Promise<void>;
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (name: string, value: unknown) => void;
    get: (name: string) => unknown;
    delete: (name: string) => void;
  };
}

declare global {
  interface Window {
    loadPyodide?: (config: { indexURL: string }) => Promise<PyodideInstance>;
  }
}

let pyodidePromise: Promise<PyodideInstance> | null = null;
let numpyLoaded = false;

function injectPyodideScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Pyodide can only run in a browser environment.'));
  }
  if (typeof window.loadPyodide === 'function') {
    return Promise.resolve();
  }
  const existing = document.querySelector<HTMLScriptElement>(
    `script[src="${PYODIDE_SCRIPT_URL}"]`
  );
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Pyodide runtime.')), {
        once: true,
      });
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = PYODIDE_SCRIPT_URL;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('Could not load Python runtime (check internet connection).'));
    document.head.appendChild(script);
  });
}

async function getPyodide(onStatus?: (msg: string) => void): Promise<PyodideInstance> {
  if (!pyodidePromise) {
    onStatus?.('Loading Python 3.12 WebAssembly runtime (one-time)…');
    pyodidePromise = (async () => {
      await injectPyodideScript();
      if (typeof window.loadPyodide !== 'function') {
        throw new Error('Pyodide loader failed to initialize.');
      }
      return window.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
    })().catch((err) => {
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

export function isPyodideReady(): boolean {
  return pyodidePromise !== null;
}

export async function runPythonCode(
  code: string,
  options?: { preloadNumpy?: boolean; onStatus?: (msg: string) => void }
): Promise<PythonRunResult> {
  const needsNumpy =
    Boolean(options?.preloadNumpy) ||
    /\b(import\s+numpy|from\s+numpy)\b/.test(code);

  const pyodide = await getPyodide(options?.onStatus);

  if (needsNumpy && !numpyLoaded) {
    options?.onStatus?.('Loading NumPy package (one-time)…');
    await pyodide.loadPackage('numpy');
    numpyLoaded = true;
  }

  options?.onStatus?.('Executing Python…');

  const wrappedRunner = `
import io, sys, traceback

_pace_stdout = io.StringIO()
_pace_stderr = io.StringIO()
_pace_old_out, _pace_old_err = sys.stdout, sys.stderr
sys.stdout, sys.stderr = _pace_stdout, _pace_stderr
_pace_ok = True
try:
    _pace_ns = {"__name__": "__main__"}
    exec(_pace_user_code, _pace_ns)
except Exception:
    _pace_ok = False
    traceback.print_exc(file=_pace_stderr)
finally:
    sys.stdout, sys.stderr = _pace_old_out, _pace_old_err

(_pace_ok, _pace_stdout.getvalue(), _pace_stderr.getvalue())
`;

  const startedAt = performance.now();
  try {
    pyodide.globals.set('_pace_user_code', code);
    const pyRes = (await pyodide.runPythonAsync(wrappedRunner)) as { toJs?: () => [boolean, string, string] };
    const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
    const tuple = typeof pyRes?.toJs === 'function' ? pyRes.toJs() : [true, '', ''];
    const ok = Boolean(tuple[0]);
    const stdout = String(tuple[1] ?? '');
    const stderr = String(tuple[2] ?? '');
    return {
      ok,
      stdout,
      stderr,
      durationMs,
      loadedNumpy: numpyLoaded,
    };
  } catch (err) {
    const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
    return {
      ok: false,
      stdout: '',
      stderr: err instanceof Error ? err.message : String(err),
      durationMs,
      loadedNumpy: numpyLoaded,
    };
  } finally {
    try {
      pyodide.globals.delete('_pace_user_code');
    } catch {
      // ignore
    }
  }
}
