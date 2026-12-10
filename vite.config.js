import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  // GitHub Pages serves the site from https://ianacov.github.io/ai-exam-preparation/,
  // so production builds need that sub-path; the dev server stays at /.
  base: command === 'build' ? '/ai-exam-preparation/' : '/',
  // The exam PDFs live in docs/. Serving it as Vite's public dir makes each file
  // available at <base><name> in dev and copies it into dist/ on build.
  publicDir: 'docs',
}));
