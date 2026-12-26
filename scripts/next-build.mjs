import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

/**
 * Guard against Next.js 15.5.x `@next/font/google` loader crash when Google Fonts
 * returns an extensionless font URL (e.g. `/l/font?kit=...`):
 * `TypeError: Cannot read properties of null (reading '1')` at `google/loader.js:122:78`.
 */
function ensureSafeGoogleFontLoader() {
  let loaderPath = path.resolve(
    process.cwd(),
    'node_modules/next/dist/compiled/@next/font/dist/google/loader.js'
  );
  try {
    loaderPath = require.resolve('next/dist/compiled/@next/font/dist/google/loader.js');
  } catch {
    // Fallback to CWD-relative path above
  }
  if (!fs.existsSync(loaderPath)) return;

  const source = fs.readFileSync(loaderPath, 'utf8');
  const unguardedPattern =
    /const\s+ext\s*=\s*\/\\\.\(woff\|woff2\|eot\|ttf\|otf\)\$?\/[a-z]*\.exec\(([A-Za-z_$][A-Za-z0-9_$]*)\)\[1\];?/;
  if (!unguardedPattern.test(source)) return;

  const patched = source.replace(
    unguardedPattern,
    "const extMatch = /\\.(woff|woff2|eot|ttf|otf)(?:$|[?#])/.exec($1);\n            const ext = extMatch ? extMatch[1] : 'woff2';"
  );
  fs.writeFileSync(loaderPath, patched, 'utf8');
  console.log('[next-build] Applied null-safe Google Font extension guard in @next/font loader.');
}

ensureSafeGoogleFontLoader();

// Ensure public/data/catalog static shards exist before Next.js + OpenNext build
const catalogGenResult = spawnSync(
  process.execPath,
  [path.resolve(process.cwd(), 'scripts/generate-catalog-assets.mjs')],
  { stdio: 'inherit', env: process.env }
);
if (catalogGenResult.error || catalogGenResult.status !== 0) {
  console.error('[next-build] Failed to generate static catalog assets.');
  process.exit(catalogGenResult.status ?? 1);
}

const isVercel = Boolean(process.env.VERCEL);
const VERCEL_SAFE_HEAP_MB = 4096;
const LOCAL_MIN_HEAP_MB = 5120;
const currentOpts = (process.env.NODE_OPTIONS || '').trim();
const match = currentOpts.match(/--max-old-space-size=(\d+)/);

let nextNodeOpts = currentOpts;
if (isVercel) {
  // Enforce a Vercel-safe heap ceiling so V8 triggers GC before hitting container OOM limits.
  nextNodeOpts = match
    ? currentOpts.replace(/--max-old-space-size=\d+/, `--max-old-space-size=${VERCEL_SAFE_HEAP_MB}`)
    : `${currentOpts} --max-old-space-size=${VERCEL_SAFE_HEAP_MB}`.trim();
} else if (!match) {
  nextNodeOpts = `${currentOpts} --max-old-space-size=${LOCAL_MIN_HEAP_MB}`.trim();
} else if (Number(match[1]) < LOCAL_MIN_HEAP_MB) {
  nextNodeOpts = currentOpts.replace(/--max-old-space-size=\d+/, `--max-old-space-size=${LOCAL_MIN_HEAP_MB}`);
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
