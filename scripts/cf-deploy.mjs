import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const wranglerBin = path.resolve(
  process.cwd(),
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'wrangler.cmd' : 'wrangler'
);

function runWrangler(args, extraEnv = {}) {
  const result = spawnSync(wranglerBin, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      ...extraEnv,
    },
  });
  if (result.error) {
    console.error('[cf-deploy] Failed to invoke wrangler:', result.error);
    process.exit(1);
  }
  if ((result.status ?? 1) !== 0) {
    process.exit(result.status ?? 1);
  }
}

function collectCacheFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectCacheFiles(fullPath, out);
    } else if (entry.isFile()) {
      out.push(fullPath);
    }
  }
  return out;
}

function computeKvCacheKey(key, { prefix = 'incremental-cache', buildId = 'no-build-id', cacheType = 'cache' }) {
  const hash = createHash('sha256').update(key).digest('hex');
  return `${prefix}/${buildId}/${hash}.${cacheType}`.replace(/\/+/g, '/');
}

function populateKvCache() {
  const baseCacheDir = path.resolve(process.cwd(), '.open-next', 'cache');
  const files = collectCacheFiles(baseCacheDir);
  if (files.length === 0) {
    console.log('[cf-deploy] No .open-next/cache entries found; skipping KV population.');
    return;
  }

  const entries = [];
  for (const fullPath of files) {
    const rel = path.relative(baseCacheDir, fullPath).split(path.sep).join('/');
    if (rel.startsWith('__fetch/')) {
      continue;
    }
    if (rel.endsWith('.cache')) {
      const [buildId, ...keyParts] = rel.slice(0, -'.cache'.length).split('/');
      if (!buildId || keyParts.length === 0) continue;
      const cacheKey = `/${keyParts.join('/')}`;
      if (cacheKey.includes('/datasheets/')) continue;
      entries.push({
        key: computeKvCacheKey(cacheKey, {
          prefix: process.env.NEXT_INC_CACHE_KV_PREFIX || 'incremental-cache',
          buildId,
          cacheType: 'cache',
        }),
        value: fs.readFileSync(fullPath, 'utf8'),
      });
    }
  }

  if (entries.length === 0) {
    console.log('[cf-deploy] No valid cache entries to upload to KV.');
    return;
  }

  const chunkSize = 25;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'open-next-kv-'));
  console.log(`[cf-deploy] Uploading ${entries.length} prerendered cache entries to NEXT_INC_CACHE_KV...`);
  try {
    for (let i = 0; i < entries.length; i += chunkSize) {
      const chunkFile = path.join(tempDir, `chunk-${i / chunkSize}.json`);
      fs.writeFileSync(chunkFile, JSON.stringify(entries.slice(i, i + chunkSize)), 'utf8');
      runWrangler([
        'kv',
        'bulk',
        'put',
        chunkFile,
        '--binding',
        'NEXT_INC_CACHE_KV',
        '--preview',
        'false',
        '--remote',
      ]);
      fs.rmSync(chunkFile, { force: true });
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

if (process.env.POPULATE_KV_CACHE === 'true') {
  populateKvCache();
} else {
  console.log('[cf-deploy] Skipping bulk KV cache upload (Cloudflare Cache API + on-demand KV warm active).');
}
runWrangler(['deploy', ...process.argv.slice(2)], { OPEN_NEXT_DEPLOY: 'true' });
