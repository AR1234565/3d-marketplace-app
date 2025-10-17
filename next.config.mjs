const nextConfig = {
  output: 'standalone', // ✅ Enables proper server build for CF
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: false },
  typescript: { ignoreBuildErrors: false },
  webpack: (config) => {
    config.cache = false;
    config.plugins = config.plugins.filter(
      (p) => !p.constructor?.name?.includes('Cache')
    );
    return config;
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
      ]
    }]
  },
};

export default nextConfig;
