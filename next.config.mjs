/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
  // CSP can be added later when routes stabilize
]

const nextConfig = {
  eslint: { 
    ignoreDuringBuilds: false 
  },     // fail CI on lint issues
  typescript: { 
    ignoreBuildErrors: false 
  },  // fail CI on TS issues
  images: {
    // If you only use /public images, enable default optimization:
    unoptimized: false,
    // If you need remotes later, add:
    // remotePatterns: [{ protocol: 'https', hostname: '...'}]
  },
  // Fix Cloudflare Pages file size limit by excluding webpack cache
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Exclude webpack cache from server build to reduce file size
      config.cache = false;
    }
    return config;
  },
  // Exclude cache directories from build output
  experimental: {
    outputFileTracingExcludes: {
      '*': [
        'node_modules/@swc/core-linux-x64-gnu',
        'node_modules/@swc/core-linux-x64-musl',
        'node_modules/@esbuild/linux-x64',
        '.next/cache/**/*',
        'node_modules/.cache/**/*',
      ],
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
}

export default nextConfig
