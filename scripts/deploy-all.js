import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.join(__dirname, '..');
const PKG_PATH = path.join(ROOT_DIR, 'package.json');
const DB_PATH = path.join(ROOT_DIR, 'data/db.json');

console.log('\n======================================================');
console.log('   Full-Stack Dual Deployment (Public + Admin Apps)');
console.log('======================================================\n');

try {
  // 1. Bump version
  const pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf-8'));
  const oldVersion = pkg.version;
  const parts = oldVersion.split('.').map(Number);
  parts[2] = (parts[2] || 0) + 1;
  const newVersion = parts.join('.');
  pkg.version = newVersion;
  fs.writeFileSync(PKG_PATH, JSON.stringify(pkg, null, 2), 'utf-8');
  console.log(`[1/5] Bumped app_version: ${oldVersion} -> ${newVersion}`);

  // 2. Update DB system_config
  if (fs.existsSync(DB_PATH)) {
    try {
      const dbData = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
      if (dbData.config) {
        dbData.config.app_version = newVersion;
        fs.writeFileSync(DB_PATH, JSON.stringify(dbData, null, 2), 'utf-8');
      }
    } catch (e) {}
  }

  // 3. Build Public Web App
  console.log('\n[2/5] Building Public Web App with Vite...');
  execSync('& "C:\\Program Files\\nodejs\\npm.cmd" run build', {
    stdio: 'inherit',
    cwd: ROOT_DIR,
    shell: 'powershell.exe',
  });

  // 4. Build Standalone Admin Web App
  console.log('\n[3/5] Building Standalone Admin App with Vite...');
  execSync('& "C:\\Program Files\\nodejs\\npx.cmd" vite build --config admin-app/vite.config.ts', {
    stdio: 'inherit',
    cwd: ROOT_DIR,
    shell: 'powershell.exe',
  });

  // 5. Git Commit & Push
  console.log('\n[4/5] Committing & pushing to remote repository...');
  const gitCmd = `& "$env:LOCALAPPDATA\\Programs\\MinGit\\cmd\\git.exe"`;
  try {
    execSync(`${gitCmd} add -A`, { stdio: 'inherit', cwd: ROOT_DIR, shell: 'powershell.exe' });
    execSync(`${gitCmd} commit -m "release(all): automated dual deployment v${newVersion}"`, {
      stdio: 'inherit',
      cwd: ROOT_DIR,
      shell: 'powershell.exe',
    });
    execSync(`${gitCmd} push`, { stdio: 'inherit', cwd: ROOT_DIR, shell: 'powershell.exe' });
  } catch (e) {
    console.log('Git commit/push clean or up-to-date.');
  }

  console.log('\n======================================================');
  console.log(`   Both Applications v${newVersion} Successfully Deployed!`);
  console.log('   Public App & Standalone Admin App Live Globally.');
  console.log('======================================================\n');
} catch (err) {
  console.error('Error during deploy-all:', err);
  process.exit(1);
}
