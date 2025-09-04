import Link from "next/link"

export function Footer() {
  return (
    <footer className="border-t border-border bg-card mt-auto">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="h-6 w-6 rounded bg-gradient-main"></div>
              <span className="text-lg font-bold">TVS Cube</span>
            </div>
            <p className="text-muted-foreground text-sm">The future of 3D model marketplace and configuration</p>
          </div>

          {/* Marketplace */}
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Marketplace</h3>
            <div className="space-y-2 text-sm">
              <Link href="/marketplace" className="block text-muted-foreground hover:text-primary transition-colors">
                Browse Models
              </Link>
              <Link
                href="/marketplace/categories"
                className="block text-muted-foreground hover:text-primary transition-colors"
              >
                Categories
              </Link>
              <Link
                href="/marketplace/creators"
                className="block text-muted-foreground hover:text-primary transition-colors"
              >
                Top Creators
              </Link>
            </div>
          </div>

          {/* Community */}
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Community</h3>
            <div className="space-y-2 text-sm">
              <Link href="/community" className="block text-muted-foreground hover:text-primary transition-colors">
                Forums
              </Link>
              <Link href="/events" className="block text-muted-foreground hover:text-primary transition-colors">
                Events
              </Link>
              <Link
                href="/community/tutorials"
                className="block text-muted-foreground hover:text-primary transition-colors"
              >
                Tutorials
              </Link>
            </div>
          </div>

          {/* Support */}
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Support</h3>
            <div className="space-y-2 text-sm">
              <Link href="/help" className="block text-muted-foreground hover:text-primary transition-colors">
                Help Center
              </Link>
              <Link href="/contact" className="block text-muted-foreground hover:text-primary transition-colors">
                Contact Us
              </Link>
              <Link href="/terms" className="block text-muted-foreground hover:text-primary transition-colors">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>&copy; 2024 TVS Cube. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
