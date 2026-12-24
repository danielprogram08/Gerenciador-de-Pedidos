/**
 * Starts EAS Build with the project directory cased as Git records it.
 *
 * Git Bash on Windows often reports cwd as mobile/gerenciador, while Git
 * stores MOBILE/gerenciador. EAS uploads the Git tree (case-sensitive) and
 * then looks up package.json on Linux using that cwd-relative path.
 */
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const appDir = path.join(__dirname, '..');

function git(command, cwd = appDir) {
  return execSync(command, { cwd, encoding: 'utf8' }).trim();
}

function resolveProjectDir() {
  const gitRoot = git('git rev-parse --show-toplevel');
  const tracked = git('git ls-files --full-name package.json');

  if (tracked) {
    const projectRel = tracked.replace(/\\/g, '/').replace(/\/package\.json$/, '');
    return {
      projectDir: path.resolve(gitRoot, ...projectRel.split('/')),
      projectRel,
    };
  }

  const projectDir = fs.realpathSync.native(appDir);
  const projectRel = path.relative(gitRoot, projectDir).replace(/\\/g, '/');
  return { projectDir, projectRel };
}

const { projectDir, projectRel } = resolveProjectDir();

if (!fs.existsSync(path.join(projectDir, 'package.json'))) {
  console.error(`package.json not found in ${projectDir}`);
  process.exit(1);
}

console.log(`EAS project directory (Git): ${projectRel}`);

const extraArgs = process.argv
  .slice(2)
  .map((arg) => (/[^\w@=./:-]/.test(arg) ? `"${arg}"` : arg))
  .join(' ');

const result = spawnSync(`npx --yes eas-cli@latest build ${extraArgs}`.trim(), {
  cwd: projectDir,
  stdio: 'inherit',
  shell: true,
  env: process.env,
});

process.exit(result.status === null ? 1 : result.status);
