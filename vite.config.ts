import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Optimize sql.js
  optimizeDeps: {
    exclude: ['sql.js'],
  },
  // Handle sql.js WebAssembly
  assetsInclude: ['**/*.wasm'],
  server: {
    headers: {
      // Enable SharedArrayBuffer for sql.js
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
});
