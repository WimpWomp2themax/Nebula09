import js from '@eslint/js';
import globals from 'globals';

const filledInByVite = { __APP_VERSION__: 'readonly', __APP_REPO__: 'readonly' };

export default [
  { ignores: ['dist/', 'release/', 'build/', '.tmp-*/', 'desktop/assets.cjs', 'desktop/version.cjs'] },
  js.configs.recommended,
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  {
    files: ['src/**/*.js'],
    languageOptions: { globals: { ...globals.browser, ...filledInByVite } },
  },
  {
    files: ['*.js', 'desktop/**/*.{mjs,cjs}', 'tests/**/*.js', 'tools/**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs' },
  },
];
