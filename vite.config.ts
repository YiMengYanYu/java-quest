import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// HashRouter + relative base keeps the static build portable on GitHub Pages.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      // Some Windows editors create short-lived temp folders beside the target file.
      ignored: ['**/*.tmpdir/**', '**/*.tmp'],
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          mantine: ['@mantine/core', '@mantine/hooks', '@mantine/notifications'],
          highlight: ['prismjs', 'prism-react-renderer'],
        },
      },
    },
  },
});
