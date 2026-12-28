import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  experimental: {
    webpackMemoryOptimizations: true,
    memoryBasedWorkersCount: true,
    workerThreads: false,
    cpus: 1,
    optimizePackageImports: [
      'lucide-react',
      'date-fns',
      'sonner',
      'katex',
      'clsx',
      'tailwind-merge',
      'three',
      '@react-three/fiber',
      '@react-three/drei',
      'motion',
      'firebase',
      'zod',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-select',
      '@radix-ui/react-switch',
      '@radix-ui/react-tabs',
    ],
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  turbopack: {},
  images: {
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'eihouseindia.firebasestorage.app',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  output: 'standalone',
  outputFileTracingIncludes: {
    '/sitemap.xml': ['./src/modules/datasheets/catalog-sitemap-paths.json'],
  },
  transpilePackages: ['motion'],
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.eihouseindia.in',
          },
        ],
        destination: 'https://eihouseindia.in/:path*',
        permanent: true,
      },
      {
        source: '/blog',
        destination: '/articles',
        permanent: true,
      },
      {
        source: '/article',
        destination: '/articles',
        permanent: true,
      },
      {
        source: '/artical',
        destination: '/articles',
        permanent: true,
      },
      {
        source: '/articals',
        destination: '/articles',
        permanent: true,
      },
      {
        source: '/engineering-tools',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/engineering-tool',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/engineering-tools-and-library',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/engineering-library',
        destination: '/library',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/__/auth/:path*',
        destination: 'https://eihouseindia.firebaseapp.com/__/auth/:path*',
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      ...(process.env.NODE_ENV === 'production'
        ? [
            {
              source: '/_next/static/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
          ]
        : []),
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  webpack: (config, { dev, isServer }) => {
    if (!dev) {
      config.cache = false;
      if (isServer) {
        // Use the pure ESM/Fetch build of @firebase/firestore on the server so
        // @grpc/grpc-js and protobufjs are excluded from Cloudflare Workers bundles.
        config.resolve = config.resolve || {};
        config.resolve.alias = {
          ...(config.resolve.alias || {}),
          '@firebase/firestore': path.resolve(
            process.cwd(),
            'node_modules/@firebase/firestore/dist/index.esm.js'
          ),
        };
      }
      if (!isServer && config.optimization) {
        // Keep large circuit taxonomy modules split below Cloudflare Workers' 25 MiB per-asset limit.
        config.optimization.concatenateModules = false;
        const existingSplitChunks =
          config.optimization.splitChunks && typeof config.optimization.splitChunks === 'object'
            ? config.optimization.splitChunks
            : {};
        const existingCacheGroups =
          existingSplitChunks.cacheGroups && typeof existingSplitChunks.cacheGroups === 'object'
            ? existingSplitChunks.cacheGroups
            : {};
        config.optimization.splitChunks = {
          ...existingSplitChunks,
          cacheGroups: {
            ...existingCacheGroups,
            circuitTaxonomy: {
              test: /[\\/]circuit-engine[\\/]taxonomy[\\/]/,
              chunks: 'all',
              maxSize: 10 * 1024 * 1024,
              priority: 30,
              enforce: true,
            },
          },
        };
      }
    }
    if (dev) {
      config.watchOptions = {
        ...(config.watchOptions || {}),
        ignored:
          process.env.DISABLE_HMR === 'true'
            ? /.*/
            : ['**/node_modules/**', '**/.git/**', '**/src/modules/engineering-lab/cad/**'],
      };
    }
    return config;
  },
};

export default nextConfig;
