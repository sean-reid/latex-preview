/**
 * Harvest (or verify) the self-hosted TeX Live subset.
 *
 *   node scripts/harvest-texlive.mjs            # extend public/texlive from the local TeX tree
 *   node scripts/harvest-texlive.mjs --verify   # prove the checked-in subset is complete
 *
 * The script builds the site, serves it statically, and drives the real wasm
 * engine (headless Chromium) through every probe document in probes.mjs, with
 * the engine's package requests pointed at a local mirror. In harvest mode
 * the mirror falls back to kpsewhich and every newly resolved file is copied
 * into public/texlive; in verify mode the mirror serves only the checked-in
 * subset, so a passing run means production will compile the same documents.
 */
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { chromium } from '@playwright/test';
import { createMirror } from './texlive-mirror.mjs';
import { fetchPinned } from './fetch-tl2020.mjs';
import { PROBES } from './probes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const texliveDir = path.join(root, 'public', 'texlive');
const verifyMode = process.argv.includes('--verify');
// Debug helpers: --only=<probe-name> runs one probe, --log dumps its log.
const only = process.argv.find((a) => a.startsWith('--only='))?.slice('--only='.length);
const dumpLog = process.argv.includes('--log');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.map': 'application/json',
};

function serveDist(dir) {
  const server = createServer((req, res) => {
    void (async () => {
      const url = new URL(req.url ?? '/', 'http://localhost');
      let file = path.normalize(path.join(dir, decodeURIComponent(url.pathname)));
      if (!file.startsWith(dir)) {
        res.writeHead(403).end();
        return;
      }
      if (url.pathname === '/' || url.pathname === '') file = path.join(dir, 'index.html');
      try {
        const body = await readFile(file);
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream',
        });
        res.end(body);
      } catch {
        res.writeHead(404).end();
      }
    })();
  });
  return new Promise((done) => {
    server.listen(0, '127.0.0.1', () => {
      done({ url: `http://127.0.0.1:${server.address().port}/`, server });
    });
  });
}

console.log(`${verifyMode ? 'Verifying' : 'Harvesting'} the TeX Live subset…`);
// Build into a private dir so a dev server or test run on dist/ is untouched.
const buildDir = path.join(root, 'dist-harvest');
await promisify(execFile)('pnpm', ['exec', 'vite', 'build', '--outDir', 'dist-harvest'], {
  cwd: root,
});

const overlayDir = verifyMode ? undefined : await fetchPinned();
const mirror = await createMirror({ texliveDir, overlayDir, localOnly: verifyMode });
const mirrorUrl = await mirror.listen();
const site = await serveDist(buildDir);

const browser = await chromium.launch();

const failures = [];
const selected = only ? PROBES.filter((p) => only.split(',').includes(p.name)) : PROBES;
for (const probe of selected) {
  // Fresh page (and so fresh engine worker) per probe: compiles leave aux
  // files and a package cache behind, and one probe must not lean on - or
  // trip over - what another downloaded or wrote.
  const page = await browser.newPage();
  await page.addInitScript(`globalThis.__TEXLIVE_ENDPOINT__ = ${JSON.stringify(mirrorUrl)};`);
  await page.goto(site.url);
  await page.waitForFunction(() => typeof window.compileTexForTest === 'function');
  const result = await page.evaluate((tex) => window.compileTexForTest(tex), probe.tex);
  await page.close();
  const ok = result.status === 0 && result.pdfBytes > 0;
  console.log(`  ${ok ? 'pass' : 'FAIL'}  ${probe.name}`);
  if (dumpLog && !ok) console.log(result.log);
  if (!ok) {
    const firstError = result.log.split('\n').find((l) => l.startsWith('!')) ?? 'no error line';
    failures.push({ name: probe.name, firstError });
  }
}

await browser.close();
await site.server.close();
await mirror.close();

if (!verifyMode && mirror.harvested.size > 0) {
  const manifestPath = path.join(texliveDir, 'manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  for (const { format, name, source } of mirror.harvested.values()) {
    const destDir = path.join(texliveDir, 'pdftex', String(format));
    await mkdir(destDir, { recursive: true });
    await copyFile(source, path.join(destDir, name));
    manifest[`pdftex/${format}/${name}`] = path.basename(source);
  }
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => (a < b ? -1 : 1)));
  await writeFile(manifestPath, JSON.stringify(sorted, null, 0).replaceAll('","', '",\n"') + '\n');
  console.log(`Snapshotted ${mirror.harvested.size} new files into public/texlive.`);
}

if (mirror.unresolved.size > 0) {
  console.log(`Probed but unavailable (served as 404): ${mirror.unresolved.size} names.`);
}

if (failures.length > 0) {
  console.error(`\n${failures.length} probe(s) failed:`);
  for (const f of failures) console.error(`  ${f.name}: ${f.firstError}`);
  process.exit(1);
}
console.log('All probes compiled.');
