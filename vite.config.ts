/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';

// Everything is same-origin: the app, the TeX engine worker, and the TeX Live
// tree. blob: frames display the compiled PDF. Injected only at build time
// because the dev server needs websockets and inline HMR helpers.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'", // CodeMirror injects its style sheet at runtime
  "worker-src 'self'",
  'frame-src blob:',
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

function injectCsp(): Plugin {
  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      );
    },
  };
}

// The TeX engine worker and the TeX Live tree live under public/ and are
// served verbatim; only src/ goes through the bundler. `base` stays relative
// so the built site works from any path (root domain or a project subpath).
export default defineConfig({
  base: './',
  // No SPA history fallback: a missing file (a TeX package the engine probes
  // for, above all) must be a real 404, not index.html with a 200 - the
  // engine would cache the HTML as the requested package.
  appType: 'mpa',
  plugins: [injectCsp()],
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
