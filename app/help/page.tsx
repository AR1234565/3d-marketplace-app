"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Search, MessageCircle, Book, Video, Download, Users, Zap } from "lucide-react"
import Link from "next/link"

const faqData = [
  {
    question: "How do I download 3D models?",
    answer:
      "Browse our marketplace, select a model, choose your license type, and click download. Models are available in multiple formats including OBJ, FBX, and GLTF.",
  },
  {
    question: "What file formats are supported?",
    answer:
      "We support all major 3D formats including OBJ, FBX, GLTF, STL, PLY, and more. Each model page shows available formats.",
  },
  {
    question: "How does the 3D configurator work?",
    answer:
      "Our configurator allows real-time editing of materials, colors, and parameters. Simply select a model and click 'Customize' to start editing.",
  },
  {
    question: "Can I sell my own 3D models?",
    answer:
      "Yes! Create a Creator account to upload and sell your models. We offer competitive revenue sharing and marketing support.",
  },
  {
    question: "What are the licensing options?",
    answer:
      "We offer Standard (personal use), Extended (commercial use), and Exclusive licenses. Each model page details available licensing options.",
  },
]

const helpCategories = [
  {
    title: "Getting Started",
    icon: Book,
    description: "Learn the basics of using TVS Cube",
    articles: 12,
  },
  {
    title: "3D Configurator",
    icon: Zap,
    description: "Master our advanced customization tools",
    articles: 8,
  },
  {
    title: "Downloading Models",
    icon: Download,
    description: "Everything about downloads and formats",
    articles: 6,
  },
  {
    title: "Creator Program",
    icon: Users,
    description: "Sell your models and earn revenue",
    articles: 10,
  },
]

export default function HelpPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">
              Help <span className="text-primary">Center</span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Find answers to your questions and learn how to make the most of TVS Cube
            </p>
          </div>

          {/* Search */}
          <div className="max-w-2xl mx-auto mb-12">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search for help articles..." className="pl-12 h-12 text-lg bg-card border-border" />
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
              <CardContent className="p-6 text-center">
                <MessageCircle className="h-12 w-12 mx-auto mb-4 text-primary group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold mb-2">Contact Support</h3>
                <p className="text-sm text-muted-foreground mb-4">Get help from our support team</p>
                <Button variant="outline" size="sm">
                  Start Chat
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
              <CardContent className="p-6 text-center">
                <Video className="h-12 w-12 mx-auto mb-4 text-secondary group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold mb-2">Video Tutorials</h3>
                <p className="text-sm text-muted-foreground mb-4">Watch step-by-step guides</p>
                <Button variant="outline" size="sm">
                  Watch Now
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
              <CardContent className="p-6 text-center">
                <Users className="h-12 w-12 mx-auto mb-4 text-primary group-hover:scale-110 transition-transform" />
                <h3 className="font-semibold mb-2">Community Forum</h3>
                <p className="text-sm text-muted-foreground mb-4">Connect with other users</p>
                <Link href="/community">
                  <Button variant="outline" size="sm">
                    Join Discussion
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Help Categories */}
            <div className="lg:col-span-1">
              <h2 className="text-2xl font-bold mb-6">Browse by Category</h2>
              <div className="space-y-4">
                {helpCategories.map((category, index) => (
                  <Card
                    key={index}
                    className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group"
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <category.icon className="h-8 w-8 text-primary group-hover:scale-110 transition-transform" />
                        <div className="flex-1">
                          <h3 className="font-semibold group-hover:text-primary transition-colors">{category.title}</h3>
                          <p className="text-sm text-muted-foreground">{category.description}</p>
                        </div>
                        <Badge variant="secondary">{category.articles}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* FAQ */}
            <div className="lg:col-span-2">
              <h2 className="text-2xl font-bold mb-6">Frequently Asked Questions</h2>
              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <Accordion type="single" collapsible className="w-full">
                    {faqData.map((faq, index) => (
                      <AccordionItem key={index} value={`item-${index}`}>
                        <AccordionTrigger className="text-left hover:text-primary transition-colors">
                          {faq.question}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>

              {/* Popular Articles */}
              <div className="mt-8">
                <h3 className="text-xl font-semibold mb-4">Popular Articles</h3>
                <div className="space-y-3">
                  {[
                    "Getting Started with 3D Configurator",
                    "Understanding License Types",
                    "How to Upload Your First Model",
                    "Optimizing Models for Web",
                    "Community Guidelines and Best Practices",
                  ].map((article, index) => (
                    <Card
                      key={index}
                      className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group"
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium group-hover:text-primary transition-colors">{article}</h4>
                          <Badge variant="outline">Guide</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Contact Section */}
          <div className="mt-16 text-center">
            <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-primary/20">
              <CardContent className="p-8">
                <h3 className="text-2xl font-bold mb-4">Still need help?</h3>
                <p className="text-muted-foreground mb-6">
                  Our support team is here to help you with any questions or issues
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button className="bg-gradient-main text-white">
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Contact Support
                  </Button>
                  <Link href="/community">
                    <Button variant="outline">Join Community</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
