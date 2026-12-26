import { defineCloudflareConfig, type OpenNextConfig } from '@opennextjs/cloudflare';
import kvIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache';
import memoryQueue from '@opennextjs/cloudflare/overrides/queue/memory-queue';

const config: OpenNextConfig = {
  ...defineCloudflareConfig({
    incrementalCache: kvIncrementalCache,
    queue: memoryQueue,
    enableCacheInterception: true,
  }),
  buildCommand: 'npm run build',
};

export default config;
