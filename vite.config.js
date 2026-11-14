import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          codemirror: ['@uiw/react-codemirror', '@uiw/codemirror-theme-vscode', '@codemirror/lang-javascript', '@codemirror/lang-php', '@codemirror/lang-html', '@codemirror/lang-sql'],
        },
      },
    },
  },
});
