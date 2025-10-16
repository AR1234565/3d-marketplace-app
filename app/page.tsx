import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Cable as Cube, Palette, Share2, Play, Star, Users, Download, Eye, ShoppingCart, Upload } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
          {/* Background with overlay */}
          <div className="absolute inset-0 bg-gradient-to-br from-background via-background/95 to-muted">
            <div className="absolute inset-0 bg-[url('/futuristic-spaceship-3d-model.jpg')] bg-cover bg-center opacity-20"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/50"></div>
          </div>

          <div className="relative z-10 container mx-auto px-4 text-center">
            <div className="max-w-5xl mx-auto space-y-8">
              <Badge variant="secondary" className="mb-4 px-4 py-2 text-sm font-medium">
                🚀 New: AI-Powered 3D Generation
              </Badge>

              <h1 className="text-5xl md:text-7xl font-bold text-balance leading-tight">
                The Future of <span className="text-primary">3D Creation</span>
              </h1>

              <p className="text-xl md:text-2xl text-muted-foreground text-pretty max-w-3xl mx-auto leading-relaxed">
                Discover, customize, and share stunning 3D models in our cutting-edge marketplace. Transform your ideas
                into reality with our advanced configurator and AI tools.
              </p>

              <div className="flex flex-col sm:flex-row gap-6 justify-center pt-8">
                <Link href="/marketplace">
                  <Button
                    size="lg"
                    className="bg-gradient-main text-white glow-hover interactive-scale px-8 py-4 text-lg"
                  >
                    <Cube className="mr-3 h-6 w-6" />
                    Explore 50K+ Models
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-primary text-primary hover:bg-primary/10 glow-hover bg-transparent interactive-scale px-8 py-4 text-lg"
                  >
                    <Play className="mr-3 h-6 w-6" />
                    Try Configurator
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap justify-center items-center gap-8 pt-12 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <span>10K+ Creators</span>
                </div>
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4" />
                  <span>1M+ Downloads</span>
                </div>
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 fill-current text-yellow-500" />
                  <span>4.9/5 Rating</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-24 px-4 bg-muted/30">
          <div className="container mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold mb-6">
                Featured <span className="text-primary">3D Models</span>
              </h2>
              <p className="text-muted-foreground text-xl max-w-3xl mx-auto">
                Discover trending models from our top creators, handpicked for quality and innovation
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[
                {
                  title: "Futuristic Spaceship",
                  creator: "Alex Chen",
                  price: "$49",
                  rating: 4.9,
                  downloads: "2.3K",
                  image: "/futuristic-spaceship-3d-model.jpg",
                  tags: ["Sci-Fi", "Vehicle", "Game Ready"],
                },
                {
                  title: "Cyberpunk Character",
                  creator: "Maya Rodriguez",
                  price: "$79",
                  rating: 4.8,
                  downloads: "1.8K",
                  image: "/cyberpunk-character-3d-model.jpg",
                  tags: ["Character", "Rigged", "Animated"],
                },
                {
                  title: "Quantum Racer",
                  creator: "David Kim",
                  price: "$35",
                  rating: 4.9,
                  downloads: "3.1K",
                  image: "/entry-quantum-racer.jpg",
                  tags: ["Vehicle", "Racing", "Low Poly"],
                },
              ].map((model, index) => (
                <Card
                  key={index}
                  className="group bg-card border-border hover:border-primary/50 transition-all duration-500 glow-hover card-hover overflow-hidden"
                >
                  <div className="relative aspect-video overflow-hidden">
                    <Image
                      src={model.image || "/placeholder.svg"}
                      alt={model.title}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-500"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="absolute top-4 right-4">
                      <Badge variant="secondary" className="bg-black/50 text-white">
                        <Eye className="h-3 w-3 mr-1" />
                        {model.downloads}
                      </Badge>
                    </div>
                    <div className="absolute bottom-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <Button size="sm" className="bg-primary text-primary-foreground">
                        Quick View
                      </Button>
                    </div>
                  </div>

                  <CardContent className="p-6 space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {model.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>

                    <div>
                      <h3 className="text-xl font-semibold group-hover:text-primary transition-colors duration-300">
                        {model.title}
                      </h3>
                      <p className="text-muted-foreground">by {model.creator}</p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-current text-yellow-500" />
                          <span className="text-sm font-medium">{model.rating}</span>
                        </div>
                      </div>
                      <div className="text-2xl font-bold text-primary">{model.price}</div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="text-center mt-12">
              <Link href="/marketplace">
                <Button size="lg" variant="outline" className="interactive-scale bg-transparent">
                  View All Models
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="py-24 px-4">
          <div className="container mx-auto">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold mb-6">
                  Customize Your <span className="text-secondary">Experience</span>
                </h2>
                <p className="text-muted-foreground text-xl max-w-3xl mx-auto">
                  Our advanced 3D configurator lets you modify materials, colors, and parameters in real-time
                </p>
              </div>

              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div className="space-y-8">
                  <div className="space-y-6">
                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 bg-gradient-main rounded-lg flex items-center justify-center flex-shrink-0">
                        <Palette className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold mb-2">Real-time Material Editor</h3>
                        <p className="text-muted-foreground">
                          Adjust textures, colors, and surface properties with instant visual feedback
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 bg-gradient-to-r from-secondary to-primary rounded-lg flex items-center justify-center flex-shrink-0">
                        <Cube className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold mb-2">Parameter Control</h3>
                        <p className="text-muted-foreground">
                          Fine-tune geometry, lighting, and environmental settings
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 bg-gradient-main rounded-lg flex items-center justify-center flex-shrink-0">
                        <Share2 className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold mb-2">Export & Share</h3>
                        <p className="text-muted-foreground">
                          Download in multiple formats or share directly to social platforms
                        </p>
                      </div>
                    </div>
                  </div>

                  <Link href="/dashboard">
                    <Button size="lg" className="bg-gradient-main text-white glow-hover interactive-scale">
                      <Play className="mr-3 h-5 w-5" />
                      Launch Configurator
                    </Button>
                  </Link>
                </div>

                <Card className="bg-gradient-to-br from-card to-muted border-border glow-primary card-hover">
                  <CardContent className="p-8">
                    <div className="aspect-square bg-muted rounded-lg flex items-center justify-center relative overflow-hidden">
                      <Image 
                        src="/turntable-view-.jpg" 
                        alt="3D Configurator Preview" 
                        fill 
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                      <div className="absolute bottom-4 left-4 right-4">
                        <div className="bg-black/50 backdrop-blur-sm rounded-lg p-4">
                          <p className="text-white text-sm font-medium">Interactive 3D Preview</p>
                          <p className="text-white/70 text-xs">Click and drag to rotate</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 px-4 bg-muted/20">
          <div className="container mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Powerful Features for <span className="text-primary">Creators</span>
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Everything you need to create, customize, and share amazing 3D content
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <Card className="bg-card border-border hover:border-primary/50 transition-all duration-300 glow-hover card-hover group">
                <CardContent className="p-6 text-center space-y-4">
                  <div className="h-12 w-12 mx-auto bg-gradient-main rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <Cube className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold group-hover:text-primary transition-colors duration-300">
                    Browse Models
                  </h3>
                  <p className="text-muted-foreground">
                    Explore thousands of high-quality 3D models from talented creators worldwide
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-card border-border hover:border-secondary/50 transition-all duration-300 glow-hover card-hover group">
                <CardContent className="p-6 text-center space-y-4">
                  <div className="h-12 w-12 mx-auto bg-gradient-to-r from-secondary to-primary rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <Palette className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold group-hover:text-secondary transition-colors duration-300">
                    Edit in Configurator
                  </h3>
                  <p className="text-muted-foreground">
                    Customize materials, colors, and parameters with our advanced 3D configurator
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-card border-border hover:border-primary/50 transition-all duration-300 glow-hover card-hover group">
                <CardContent className="p-6 text-center space-y-4">
                  <div className="h-12 w-12 mx-auto bg-gradient-main rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <Share2 className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold group-hover:text-primary transition-colors duration-300">
                    Share to Social
                  </h3>
                  <p className="text-muted-foreground">
                    Share your creations with the community and showcase your work
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Trust Bar */}
        <section className="py-12 px-4 border-t border-border">
          <div className="container mx-auto">
            <div className="text-center mb-8">
              <p className="text-muted-foreground">Trusted by leading creators and brands</p>
            </div>
            <div className="flex flex-wrap justify-center items-center gap-8 opacity-60">
              {["Blender", "Unity", "Unreal", "Maya", "Cinema 4D", "3ds Max"].map((brand) => (
                <div
                  key={brand}
                  className="text-lg font-semibold text-muted-foreground hover:text-primary hover:scale-110 transition-all duration-300 cursor-pointer"
                >
                  {brand}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-20 px-4">
          <div className="container mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div className="space-y-2 group cursor-pointer">
                <div className="text-3xl md:text-4xl font-bold text-primary group-hover:scale-110 transition-transform duration-300">
                  50K+
                </div>
                <div className="text-muted-foreground group-hover:text-primary transition-colors duration-300">
                  3D Models
                </div>
              </div>
              <div className="space-y-2 group cursor-pointer">
                <div className="text-3xl md:text-4xl font-bold text-secondary group-hover:scale-110 transition-transform duration-300">
                  10K+
                </div>
                <div className="text-muted-foreground group-hover:text-secondary transition-colors duration-300">
                  Creators
                </div>
              </div>
              <div className="space-y-2 group cursor-pointer">
                <div className="text-3xl md:text-4xl font-bold text-primary group-hover:scale-110 transition-transform duration-300">
                  1M+
                </div>
                <div className="text-muted-foreground group-hover:text-primary transition-colors duration-300">
                  Downloads
                </div>
              </div>
              <div className="space-y-2 group cursor-pointer">
                <div className="text-3xl md:text-4xl font-bold text-secondary group-hover:scale-110 transition-transform duration-300">
                  99%
                </div>
                <div className="text-muted-foreground group-hover:text-secondary transition-colors duration-300">
                  Satisfaction
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Access Section */}
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Get Started</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Choose your path and start your journey in the 3D marketplace
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <Link href="/marketplace">
                <Card className="group cursor-pointer hover:shadow-lg transition-all duration-300 border-border hover:border-primary/50 h-full">
                  <CardContent className="p-6 text-center space-y-4 h-full flex flex-col justify-center">
                    <div className="h-12 w-12 mx-auto bg-gradient-main rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <ShoppingCart className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold">Browse Marketplace</h3>
                    <p className="text-sm text-muted-foreground">Discover amazing 3D models from talented creators</p>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/my-models">
                <Card className="group cursor-pointer hover:shadow-lg transition-all duration-300 border-border hover:border-primary/50 h-full">
                  <CardContent className="p-6 text-center space-y-4 h-full flex flex-col justify-center">
                    <div className="h-12 w-12 mx-auto bg-gradient-main rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Upload className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold">Upload Models</h3>
                    <p className="text-sm text-muted-foreground">Share your 3D creations with the world</p>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/community">
                <Card className="group cursor-pointer hover:shadow-lg transition-all duration-300 border-border hover:border-primary/50 h-full">
                  <CardContent className="p-6 text-center space-y-4 h-full flex flex-col justify-center">
                    <div className="h-12 w-12 mx-auto bg-gradient-main rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                      <Users className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold">Join Community</h3>
                    <p className="text-sm text-muted-foreground">Connect with creators and share ideas</p>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
