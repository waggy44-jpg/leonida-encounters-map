import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve('.');
const DIST = path.join(ROOT, 'dist');
const REMOTE_URL = 'https://github.com/waggy44-jpg/leonida-encounters-map.git';
const GIT_CANDIDATES = [
  'C:\\Users\\Chris\\tools\\git\\cmd\\git.exe',
  'git',
];

async function findGit() {
  for (const cand of GIT_CANDIDATES) {
    if (cand === 'git') return cand;
    try {
      await fs.access(cand);
      return cand;
    } catch {
      // try next
    }
  }
  return 'git';
}

const gitExe = await findGit();
const commitMsg = process.argv.slice(2).join(' ').trim() || 'Update Leonida encounters dataset';

function run(exe, args, cwd = ROOT) {
  console.log(`> ${path.basename(exe)} ${args.join(' ')}`);
  execFileSync(exe, args, { cwd, stdio: 'inherit' });
}

function runCapture(exe, args, cwd = ROOT) {
  return execFileSync(exe, args, { cwd, encoding: 'utf8' }).trim();
}

// 1. Type-check and build production bundle via Node directly (no .cmd shell needed)
run(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), '--noEmit'], ROOT);
run(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'build'], ROOT);

// 2. Commit and push source changes to main if any exist
const status = runCapture(gitExe, ['status', '--porcelain'], ROOT);
if (status.length > 0) {
  run(gitExe, ['add', '-A'], ROOT);
  run(gitExe, ['commit', '-m', commitMsg], ROOT);
  run(gitExe, ['push', 'origin', 'main'], ROOT);
} else {
  console.log('Working tree clean on main; skipping main commit.');
}

// 3. Deploy dist/ cleanly to gh-pages branch
const distGit = path.join(DIST, '.git');
await fs.rm(distGit, { recursive: true, force: true });

try {
  run(gitExe, ['init', '-b', 'gh-pages'], DIST);
  run(gitExe, ['config', 'user.name', 'waggy44-jpg'], DIST);
  run(gitExe, ['config', 'user.email', 'waggy44-jpg@users.noreply.github.com'], DIST);
  run(gitExe, ['add', '-A'], DIST);
  run(gitExe, ['commit', '-m', `Deploy: ${commitMsg}`], DIST);
  run(gitExe, ['push', '-f', REMOTE_URL, 'gh-pages'], DIST);
} finally {
  await fs.rm(distGit, { recursive: true, force: true });
}

console.log('Successfully deployed to https://waggy44-jpg.github.io/leonida-encounters-map/');
