/**
 * Fetch version-pinned packages from the TeX Live 2020 historic archive.
 *
 * The engine's format file is LaTeX2e 2020-02-02, and a handful of packages
 * from a current TeX installation call kernel features that did not exist
 * yet (hooks, sockets, xparse-in-kernel). Those packages must come from the
 * TeX Live release contemporaneous with the format. This script downloads
 * them once into .cache/tl2020/ - politely: sequentially, with a pause
 * between requests, skipping anything already cached - where the harvest
 * mirror overlays them ahead of the local TeX tree.
 */
import { execFile } from 'node:child_process';
import { mkdir, access, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, '.cache', 'tl2020');

const ARCHIVE =
  'https://ftp.math.utah.edu/pub/tex/historic/systems/texlive/2020/tlnet-final/archive';

// Packages whose current versions need a newer LaTeX kernel than the
// engine's 2020 format provides.
export const PINNED_PACKAGES = [
  'tools', // array, longtable, tabularx, multicol, calc
  'xcolor',
  'colortbl',
  'fancyhdr',
  'hyperref',
  'booktabs',
  'multirow',
  'atveryend', // the current version is a stub over kernel hooks the format lacks
  'atbegshi', // same family, same risk
  'l3packages', // xparse must match the format's preloaded expl3 kernel
  'siunitx', // v3 needs a newer kernel; TL2020 ships the v2 series
];

const sleep = promisify(setTimeout);

export async function fetchPinned() {
  await mkdir(cacheDir, { recursive: true });
  for (const pkg of PINNED_PACKAGES) {
    const marker = path.join(cacheDir, `.${pkg}.done`);
    try {
      await access(marker);
      continue; // already fetched and extracted
    } catch {
      // Not cached yet; download below.
    }
    const url = `${ARCHIVE}/${pkg}.tar.xz`;
    console.log(`  fetching ${url}`);
    const res = await fetch(url, { headers: { 'User-Agent': 'latex-preview-harvest' } });
    if (!res.ok) throw new Error(`${url}: HTTP ${String(res.status)}`);
    const tarball = path.join(cacheDir, `${pkg}.tar.xz`);
    await writeFile(tarball, Buffer.from(await res.arrayBuffer()));
    await execFileP('tar', ['-xJf', tarball, '-C', cacheDir]);
    await writeFile(marker, '');
    await sleep(500); // pause between requests; this is someone else's mirror
  }
  return cacheDir;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await fetchPinned();
  console.log(`TL2020 pinned packages ready under ${cacheDir}`);
}
