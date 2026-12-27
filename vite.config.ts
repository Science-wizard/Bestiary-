import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative base so the built site works from the GitHub Pages
  // project path (https://science-wizard.github.io/Bestiary-/)
  // as well as locally.
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': new URL('./src', import.meta.url).pathname },
  },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
