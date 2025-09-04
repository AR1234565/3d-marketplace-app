"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Calendar, Trophy, Users, DollarSign, Clock, Star, Eye, Upload, Download, ExternalLink } from "lucide-react"
import { useState } from "react"
import Link from "next/link"

// Mock event data
const eventData = {
  id: 1,
  title: "Sci-Fi Vehicle Design Challenge",
  description:
    "Create the most innovative futuristic vehicle design that pushes the boundaries of imagination and technical excellence.",
  fullDescription:
    "This competition challenges creators to design cutting-edge vehicles for the year 2150. Your designs should incorporate advanced propulsion systems, sustainable materials, and innovative user interfaces. Judges will evaluate based on creativity, technical execution, and adherence to the sci-fi theme.",
  startDate: "2024-01-20",
  endDate: "2024-02-20",
  prizePool: 5000,
  participants: 234,
  status: "active",
  category: "Design Competition",
  thumbnail: "/event-scifi-vehicles.jpg",
  organizer: "TVS Cube Team",
  rules: [
    "Original designs only - no copyrighted material",
    "Maximum 50,000 polygons per model",
    "Include at least 3 different camera angles",
    "Provide brief design rationale (max 500 words)",
    "Submit in .blend, .fbx, or .obj format",
  ],
  prizes: [
    { place: 1, amount: 2500, description: "First Place Winner" },
    { place: 2, amount: 1500, description: "Second Place Winner" },
    { place: 3, amount: 1000, description: "Third Place Winner" },
  ],
  timeline: [
    { date: "2024-01-20", event: "Competition Opens" },
    { date: "2024-02-15", event: "Submission Deadline" },
    { date: "2024-02-18", event: "Judging Period" },
    { date: "2024-02-20", event: "Winners Announced" },
  ],
}

const participants = [
  {
    id: 1,
    title: "Quantum Racer X1",
    creator: "FutureDesigner",
    avatar: "/creator-avatar.png",
    thumbnail: "/entry-quantum-racer.jpg",
    likes: 156,
    views: 1234,
    submittedAt: "2024-01-25",
  },
  {
    id: 2,
    title: "Plasma Drift Bike",
    creator: "VehicleExpert",
    avatar: "/creator-avatar-2.jpg",
    thumbnail: "/entry-plasma-bike.jpg",
    likes: 134,
    views: 987,
    submittedAt: "2024-01-24",
  },
  {
    id: 3,
    title: "Gravity Defiant Pod",
    creator: "SpaceEngineer",
    avatar: "/creator-avatar-3.jpg",
    thumbnail: "/entry-gravity-pod.jpg",
    likes: 198,
    views: 1567,
    submittedAt: "2024-01-23",
  },
]

export default function EventDetailPage({ params }: { params: { id: string } }) {
  const [activeTab, setActiveTab] = useState("overview")

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <Link href="/events" className="hover:text-primary">
              Events
            </Link>
            <span>/</span>
            <span>{eventData.title}</span>
          </div>

          {/* Event Header */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="aspect-video overflow-hidden rounded-lg">
                <img
                  src={eventData.thumbnail || "/placeholder.svg"}
                  alt={eventData.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="bg-green-500">
                    {eventData.status}
                  </Badge>
                  <Badge variant="secondary">{eventData.category}</Badge>
                </div>
                <h1 className="text-3xl font-bold">{eventData.title}</h1>
                <p className="text-muted-foreground text-lg">{eventData.description}</p>
              </div>
            </div>

            {/* Event Stats & Actions */}
            <div className="space-y-6">
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-lg">Event Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-green-500" />
                      <span className="text-sm text-muted-foreground">Prize Pool</span>
                    </div>
                    <span className="font-bold text-lg text-green-500">${eventData.prizePool.toLocaleString()}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" />
                      <span className="text-sm text-muted-foreground">Participants</span>
                    </div>
                    <span className="font-semibold">{eventData.participants}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      <span className="text-sm text-muted-foreground">Ends</span>
                    </div>
                    <span className="font-semibold">{eventData.endDate}</span>
                  </div>
                  <Separator />
                  <div className="space-y-2">
                    <span className="text-sm text-muted-foreground">Organized by</span>
                    <p className="font-semibold">{eventData.organizer}</p>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-3">
                <Button className="w-full bg-gradient-main text-primary-foreground glow-hover">
                  <Upload className="h-4 w-4 mr-2" />
                  Submit Entry
                </Button>
                <Button variant="outline" className="w-full bg-transparent">
                  <Download className="h-4 w-4 mr-2" />
                  Download Brief
                </Button>
              </div>
            </div>
          </div>

          {/* Event Content Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="participants">Participants</TabsTrigger>
              <TabsTrigger value="winners">Winners</TabsTrigger>
              <TabsTrigger value="gallery">Gallery</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Rules & Description */}
                <div className="space-y-6">
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <CardTitle>Description</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-foreground leading-relaxed">{eventData.fullDescription}</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-card border-border">
                    <CardHeader>
                      <CardTitle>Rules & Guidelines</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {eventData.rules.map((rule, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <span className="text-primary font-bold">•</span>
                            <span className="text-foreground">{rule}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>

                {/* Prizes & Timeline */}
                <div className="space-y-6">
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Trophy className="h-5 w-5 text-yellow-500" />
                        Prizes
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {eventData.prizes.map((prize) => (
                          <div
                            key={prize.place}
                            className="flex items-center justify-between p-3 border border-border rounded-lg"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-main text-primary-foreground font-bold">
                                {prize.place}
                              </div>
                              <span className="font-semibold">{prize.description}</span>
                            </div>
                            <span className="font-bold text-green-500">${prize.amount}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-card border-border">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5 text-primary" />
                        Timeline
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {eventData.timeline.map((item, index) => (
                          <div key={index} className="flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-primary"></div>
                            <div className="flex-1 flex items-center justify-between">
                              <span className="font-semibold">{item.event}</span>
                              <span className="text-sm text-muted-foreground">{item.date}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="participants" className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Participant Entries</h2>
                <p className="text-muted-foreground">{participants.length} entries submitted</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {participants.map((entry) => (
                  <Card
                    key={entry.id}
                    className="bg-card border-border hover:border-primary/50 transition-colors group cursor-pointer"
                  >
                    <CardContent className="p-0">
                      <div className="aspect-video overflow-hidden rounded-t-lg">
                        <img
                          src={entry.thumbnail || "/placeholder.svg"}
                          alt={entry.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-4 space-y-3">
                        <h3 className="font-semibold group-hover:text-primary transition-colors">{entry.title}</h3>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={entry.avatar || "/placeholder.svg"} />
                            <AvatarFallback>{entry.creator[0]}</AvatarFallback>
                          </Avatar>
                          <span className="text-sm text-muted-foreground">{entry.creator}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4" />
                              <span>{entry.likes}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Eye className="h-4 w-4" />
                              <span>{entry.views}</span>
                            </div>
                          </div>
                          <span>Submitted {entry.submittedAt}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="winners" className="space-y-6">
              <div className="text-center py-12">
                <Trophy className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-2">Winners will be announced soon!</h2>
                <p className="text-muted-foreground">
                  Judging is currently in progress. Winners will be announced on {eventData.endDate}.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="gallery" className="space-y-6">
              <div className="text-center py-12">
                <ExternalLink className="h-16 w-16 text-primary mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-2">Gallery Coming Soon</h2>
                <p className="text-muted-foreground">
                  A curated gallery of the best submissions will be available after the competition ends.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  )
}
