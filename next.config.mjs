/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { 
    unoptimized: true 
  },
  eslint: { 
    ignoreDuringBuilds: false 
  },
  typescript: { 
    ignoreBuildErrors: false 
  },
  // Completely disable webpack caching
  webpack: (config, { dev, isServer }) => {
    config.cache = false;
    // Remove cache-related plugins
    config.plugins = config.plugins.filter(plugin => {
      return !plugin.constructor.name.includes('Cache');
    });
    return config;
  },
  // Disable all caching mechanisms
  experimental: {
    // Disable build caching
    buildCaches: false,
  },
  async headers() {
    return [{ 
      source: "/:path*", 
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
      ]
    }]
  },
}



export default nextConfig
