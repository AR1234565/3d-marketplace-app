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
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
}

export default nextConfig
