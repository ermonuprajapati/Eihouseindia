import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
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
    formats: ['image/avif', 'image/webp'],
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
  webpack: (config, { dev }) => {
    if (!dev) {
      config.cache = false;
    }
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
