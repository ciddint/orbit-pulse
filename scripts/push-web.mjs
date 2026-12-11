import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(__dirname, '..');
const GH_BIN =
  'C:\\Users\\cem\\AppData\\Local\\Microsoft\\WinGet\\Packages\\GitHub.cli_Microsoft.Winget.Source_8wekyb3d8bbwe\\bin\\gh.exe';
const OWNER = 'ciddint';
const REPO = 'orbit-pulse';

const SKIP_DIRS = new Set(['node_modules', '.git', '.gradle', 'build', 'builds', 'android', 'music-previews']);
const SKIP_FILES = new Set(['.DS_Store', 'local.properties']);

function collectFiles(dir, base = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) && base === '') continue;
      const rel = base ? `${base}/${entry.name}` : entry.name;
      out.push(...collectFiles(path.join(dir, entry.name), rel));
    } else if (entry.isFile()) {
      if (SKIP_FILES.has(entry.name)) continue;
      if (entry.name.endsWith('.jks') || entry.name.endsWith('.keystore')) continue;
      const rel = base ? `${base}/${entry.name}` : entry.name;
      out.push({ abs: path.join(dir, entry.name), rel });
    }
  }
  return out;
}

async function main() {
  const commitMessage = process.argv[2] || 'Update Orbit Pulse web release';
  const explicitPaths = process.argv.slice(3);

  const token = execFileSync(GH_BIN, ['auth', 'token'], { encoding: 'utf8' }).trim();
  if (!token) throw new Error('Failed to read GitHub auth token from gh CLI');

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json'
  };

  async function ghApi(ep, method = 'GET', body = null) {
    const res = await fetch(`https://api.github.com${ep}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`${method} ${ep} (${res.status}): ${JSON.stringify(data)}`);
    return data;
  }

  const files =
    explicitPaths.length > 0
      ? explicitPaths.map((rel) => ({
          abs: path.join(PROJECT_DIR, rel),
          rel: rel.replace(/\\/g, '/')
        }))
      : collectFiles(PROJECT_DIR);

  console.log(`Uploading ${files.length} files to ${OWNER}/${REPO} (main)...`);

  const ref = await ghApi(`/repos/${OWNER}/${REPO}/git/ref/heads/main`);
  const parentSha = ref.object.sha;
  const parentCommit = await ghApi(`/repos/${OWNER}/${REPO}/git/commits/${parentSha}`);

  const treeItems = [];
  const BATCH = 10;
  for (let i = 0; i < files.length; i += BATCH) {
    const slice = files.slice(i, i + BATCH);
    const items = await Promise.all(
      slice.map(async (f) => {
        const b64 = fs.readFileSync(f.abs).toString('base64');
        const blob = await ghApi(`/repos/${OWNER}/${REPO}/git/blobs`, 'POST', {
          content: b64,
          encoding: 'base64'
        });
        return { path: f.rel, mode: '100644', type: 'blob', sha: blob.sha };
      })
    );
    treeItems.push(...items);
  }

  const tree = await ghApi(`/repos/${OWNER}/${REPO}/git/trees`, 'POST', {
    base_tree: parentCommit.tree.sha,
    tree: treeItems
  });

  const commit = await ghApi(`/repos/${OWNER}/${REPO}/git/commits`, 'POST', {
    message: commitMessage,
    tree: tree.sha,
    parents: [parentSha]
  });

  await ghApi(`/repos/${OWNER}/${REPO}/git/refs/heads/main`, 'PATCH', {
    sha: commit.sha
  });

  console.log(`PUSHED_COMMIT=${commit.sha}`);
  console.log(`WEB_URL=https://${OWNER}.github.io/${REPO}/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
