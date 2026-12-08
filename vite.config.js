import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths keep the same build working at the root
  // (local server, Windows app, .deb) and under a GitHub Pages subpath.
  base: './',
});
