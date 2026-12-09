import { spawnSync } from 'node:child_process';
import path from 'node:path';

const MIN_HEAP_MB = 5120;
const currentOpts = (process.env.NODE_OPTIONS || '').trim();
const match = currentOpts.match(/--max-old-space-size=(\d+)/);

let nextNodeOpts = currentOpts;
if (!match) {
  nextNodeOpts = `${currentOpts} --max-old-space-size=${MIN_HEAP_MB}`.trim();
} else if (Number(match[1]) < MIN_HEAP_MB) {
  nextNodeOpts = currentOpts.replace(/--max-old-space-size=\d+/, `--max-old-space-size=${MIN_HEAP_MB}`);
}

const nextBin = path.resolve(process.cwd(), 'node_modules/next/dist/bin/next');
const result = spawnSync(process.execPath, [nextBin, 'build', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_OPTIONS: nextNodeOpts,
  },
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
