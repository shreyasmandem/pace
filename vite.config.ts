import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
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
});
