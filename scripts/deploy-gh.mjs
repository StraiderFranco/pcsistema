import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
if (!fs.existsSync(distDir)) {
  throw new Error('dist/ no existe. Ejecuta "npm run build:gh" primero.');
}

const remoteUrl = execSync('git remote get-url origin', { encoding: 'utf8' }).trim();
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcsistema-ghpages-'));

try {
  fs.cpSync(distDir, tempDir, { recursive: true });
  fs.writeFileSync(path.join(tempDir, '.nojekyll'), '');

  const run = (cmd) => execSync(cmd, { cwd: tempDir, stdio: 'inherit' });
  run('git init -b gh-pages');
  run('git add -A');
  run('git commit -m "Deploy PC Sistema to GitHub Pages"');
  run(`git push -f "${remoteUrl}" gh-pages:gh-pages`);
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
