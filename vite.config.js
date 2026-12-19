/**
 * Vite 项目配置文件
 */

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

import { cpSync, readFileSync } from 'node:fs'
import path from 'node:path'

const pdfVersion = JSON.parse(readFileSync(new URL('./node_modules/pdfjs-dist/package.json', import.meta.url), 'utf8')).version;

// PDF.js fetches fonts and image decoders on demand, including for CJK PDFs.
const pdfAssets = {
  name: 'pdf-assets',
  apply: 'build',
  writeBundle({ dir }) {
    for (const folder of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
      const source = new URL('./node_modules/pdfjs-dist/' + folder, import.meta.url);
      cpSync(source, path.join(dir, 'pdfjs', pdfVersion, folder), { recursive: true });
    }
  },
};

export default defineConfig({
  plugins: [react(), pdfAssets],
  base: '/',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom', 'zustand'],
          'ui-vendor': ['lucide-react', 'framer-motion', 'clsx', 'tailwind-merge'],
          'markdown-vendor': ['react-markdown', 'rehype-katex', 'rehype-raw', 'remark-gfm', 'remark-math', 'katex', 'highlight.js'],
          'pdf-vendor': ['pdfjs-dist/legacy/build/pdf.mjs'],
          'office-vendor': ['mammoth', 'xlsx', 'jszip'],
          'mermaid-vendor': ['mermaid'],
          'db-vendor': ['dexie', 'dexie-react-hooks']
        }
      }
    }
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      }
    }
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: [],
  },
})