export function GET() {
  return new Response(
    `User-agent: *
Allow: /
Sitemap: https://YOUR_DOMAIN/sitemap.xml
`, { headers: { "Content-Type": "text/plain" } }
  )
}
