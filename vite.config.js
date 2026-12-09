import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  // Relative asset paths keep the same build working at the root
  // (local server, Windows app, .deb) and under a GitHub Pages subpath.
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_REPO__: JSON.stringify('WimpWomp2themax/Nebula09'),
  },
});
