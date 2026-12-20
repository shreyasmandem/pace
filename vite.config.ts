import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Serves api/pacer.ts during `vite dev`, so local dev matches the deployed Vercel function. */
function devPacerApi(env: Record<string, string>): Plugin {
  return {
    name: 'dev-pacer-api',
    apply: 'serve',
    configureServer(server) {
      // Assigning undefined to process.env would store the text "undefined".
      if (env.GROQ_API_KEY) process.env.GROQ_API_KEY ??= env.GROQ_API_KEY;
      process.env.VITE_FIREBASE_PROJECT_ID ??= env.VITE_FIREBASE_PROJECT_ID;

      server.middlewares.use('/api/pacer', async (req, res) => {
        try {
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.end();
            return;
          }
          const { POST } = await server.ssrLoadModule('/api/pacer.ts');
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const response: Response = await POST(
            new Request('http://localhost/api/pacer', {
              method: 'POST',
              headers: req.headers as Record<string, string>,
              body: Buffer.concat(chunks),
            })
          );
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          const reader = response.body?.getReader();
          res.on('close', () => reader?.cancel().catch(() => {}));
          while (reader) {
            const { done, value } = await reader.read();
            if (done) break;
            res.write(value);
          }
          res.end();
        } catch (err) {
          console.error(err);
          if (!res.headersSent) res.statusCode = 500;
          res.end();
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), devPacerApi(loadEnv(mode, process.cwd(), ''))],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('mermaid') || id.includes('cytoscape') || id.includes('dagre') || id.includes('elkjs') || id.includes('/d3')) {
              return 'vendor-mermaid';
            }
            if (id.includes('katex')) {
              return 'vendor-katex';
            }
            if (id.includes('firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/')) {
              return 'vendor-react';
            }
            if (id.includes('lucide-react') || id.includes('react-icons')) {
              return 'vendor-icons';
            }
          }
          if (id.includes('/src/data/sysdesign.json')) return 'data-sysdesign';
          if (id.includes('/src/data/aiml.json')) return 'data-aiml';
          if (id.includes('/src/data/mlcore.json')) return 'data-mlcore';
          if (id.includes('/src/data/csfund.json')) return 'data-csfund';
          if (id.includes('/src/data/behavioral.json')) return 'data-behavioral';
          if (id.includes('/src/data/quant.json')) return 'data-quant';
          if (
            id.includes('/src/data/a2z.json') ||
            id.includes('/src/data/neetcode150.json') ||
            id.includes('/src/data/neetcode250.json') ||
            id.includes('/src/data/blind75.json') ||
            id.includes('/src/data/companies.json')
          ) {
            return 'data-dsa';
          }
          return undefined;
        },
      },
    },
  },
}));
