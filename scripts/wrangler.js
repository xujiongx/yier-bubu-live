import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';

// Older terminals can still point to Node 16. Switch only for Wrangler and its build.
const minimum = readFileSync('.nvmrc', 'utf8').trim();
let node = process.execPath;
if (process.versions.node.localeCompare(minimum, 'en', { numeric: true }) < 0) {
  const nvm = process.env.NVM_DIR || join(homedir(), '.nvm');
  node = join(nvm, 'versions', 'node', 'v' + minimum, 'bin', 'node');
  if (!existsSync(node)) {
    console.error(`Wrangler 需要 Node.js >= ${minimum}，请先在项目目录运行 nvm install 和 nvm use。`);
    process.exit(1);
  }
  process.env.PATH = dirname(node) + delimiter + process.env.PATH;
}

const cli = 'node_modules/wrangler/bin/wrangler.js';
if (!existsSync(cli)) {
  console.error('缺少本地 Wrangler，请先在项目目录运行 npm ci。');
  process.exit(1);
}
const result = spawnSync(node, [cli, ...process.argv.slice(2)], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
