/**
 * Local TeX Live mirror for harvesting.
 *
 * Serves the same URL shape the SwiftLaTeX engine requests in production,
 * `/pdftex/<format>/<name>`, resolving each name in two steps:
 *
 *   1. the checked-in subset under public/texlive (these files are known to
 *      work with the engine, so they always win), then
 *   2. the local TeX installation via kpsewhich.
 *
 * Every kpsewhich hit is recorded so the harvest script can snapshot exactly
 * the files a corpus of compiles needs. Anything unresolvable is a plain 404,
 * which the engine treats as a missing file - the same behavior as the
 * deployed static host.
 */
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);

const KPSEWHICH = process.env.KPSEWHICH ?? '/Library/TeX/texbin/kpsewhich';

// kpathsea file-format ids the engine uses on the wire -> kpsewhich --format
// values. Anything else is refused (and logged) rather than guessed.
const KPSE_FORMATS = {
  1: 'pk',
  3: 'tfm',
  10: 'fmt',
  11: 'map',
  26: 'tex',
  30: 'tex ps header',
  32: 'type1 fonts',
  33: 'vf',
  36: 'truetype fonts',
  41: 'opentype fonts',
  44: 'enc files',
};

// Request names come off the network; keep them boring before they reach the
// filesystem or a subprocess.
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** Map of basename -> absolute path for every file under a directory tree. */
async function indexTree(dir) {
  const index = new Map();
  let entries;
  try {
    entries = await readdir(dir, { recursive: true, withFileTypes: true });
  } catch {
    return index;
  }
  for (const entry of entries) {
    if (entry.isFile()) index.set(entry.name, path.join(entry.parentPath, entry.name));
  }
  return index;
}

export async function createMirror({ texliveDir, overlayDir, localOnly = false }) {
  /** @type {Map<string, {format: number, name: string, source: string}>} */
  const harvested = new Map();
  const unresolved = new Set();
  // Version-pinned files (TeX Live 2020) take precedence over the local TeX
  // tree: their current counterparts need a newer kernel than the engine's
  // format provides.
  const overlay = overlayDir && !localOnly ? await indexTree(overlayDir) : new Map();

  async function resolve(format, name) {
    const local = path.join(texliveDir, 'pdftex', String(format), name);
    try {
      return { body: await readFile(local), source: null };
    } catch {
      // Not part of the subset yet; fall through to the pinned overlay,
      // then the local TeX tree.
    }

    if (localOnly) return null;

    const pinned = overlay.get(name) ?? (format === 3 ? overlay.get(`${name}.tfm`) : undefined);
    if (pinned) return { body: await readFile(pinned), source: pinned };

    const kpseFormat = KPSE_FORMATS[format];
    if (!kpseFormat || format === 10) return null; // never serve a foreign format file
    try {
      const { stdout } = await execFileP(KPSEWHICH, [`--format=${kpseFormat}`, name]);
      const file = stdout.trim();
      if (!file) return null;
      return { body: await readFile(file), source: file };
    } catch {
      return null;
    }
  }

  const server = createServer((req, res) => {
    const respond = (status, body) => {
      res.writeHead(status, {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/octet-stream',
      });
      res.end(body);
    };

    void (async () => {
      const match = /^\/pdftex\/(\d+)\/([^/]+)$/.exec(req.url ?? '');
      if (!match || !SAFE_NAME.test(match[2])) {
        respond(404);
        return;
      }
      const format = Number(match[1]);
      const name = match[2];
      const hit = await resolve(format, name);
      if (!hit) {
        unresolved.add(`${format}/${name}`);
        respond(404);
        return;
      }
      if (hit.source) harvested.set(`${format}/${name}`, { format, name, source: hit.source });
      respond(200, hit.body);
    })().catch(() => {
      respond(500);
    });
  });

  return {
    server,
    harvested,
    unresolved,
    listen: () =>
      new Promise((done) => {
        server.listen(0, '127.0.0.1', () => {
          done(`http://127.0.0.1:${server.address().port}/`);
        });
      }),
    close: () => new Promise((done) => server.close(done)),
  };
}
