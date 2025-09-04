"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, Trophy, Users, DollarSign, Clock, Star, Eye, ExternalLink } from "lucide-react"
import Link from "next/link"

// Mock data
const activeEvents = [
  {
    id: 1,
    title: "Sci-Fi Vehicle Design Challenge",
    description: "Create the most innovative futuristic vehicle design",
    startDate: "2024-01-20",
    endDate: "2024-02-20",
    prizePool: 5000,
    participants: 234,
    status: "active",
    category: "Design Competition",
    thumbnail: "/event-scifi-vehicles.jpg",
    organizer: "TVS Cube Team",
  },
  {
    id: 2,
    title: "Character Animation Showdown",
    description: "Bring your characters to life with stunning animations",
    startDate: "2024-01-25",
    endDate: "2024-02-25",
    prizePool: 3000,
    participants: 156,
    status: "active",
    category: "Animation Contest",
    thumbnail: "/event-character-animation.jpg",
    organizer: "Animation Guild",
  },
]

const upcomingEvents = [
  {
    id: 3,
    title: "Architectural Visualization Contest",
    description: "Showcase your architectural rendering skills",
    startDate: "2024-02-01",
    endDate: "2024-03-01",
    prizePool: 7500,
    participants: 0,
    status: "upcoming",
    category: "Visualization",
    thumbnail: "/event-architecture.jpg",
    organizer: "ArchViz Pro",
  },
]

const pastEvents = [
  {
    id: 4,
    title: "Fantasy Creature Modeling",
    description: "Design mythical creatures from your imagination",
    startDate: "2023-12-01",
    endDate: "2024-01-01",
    prizePool: 4000,
    participants: 189,
    status: "completed",
    category: "Modeling Contest",
    thumbnail: "/event-fantasy-creatures.jpg",
    organizer: "Fantasy Guild",
    winners: [
      {
        place: 1,
        user: "DragonMaster_3D",
        avatar: "/winner-1.jpg",
        prize: 2000,
        entry: "Ancient Dragon",
      },
      {
        place: 2,
        user: "MythicalCreator",
        avatar: "/winner-2.jpg",
        prize: 1200,
        entry: "Phoenix Rising",
      },
      {
        place: 3,
        user: "FantasyArtist",
        avatar: "/winner-3.jpg",
        prize: 800,
        entry: "Unicorn Guardian",
      },
    ],
  },
]

const eventEntries = [
  {
    id: 1,
    title: "Cyberpunk Hoverbike",
    creator: "FutureDesigner",
    avatar: "/creator-avatar.png",
    thumbnail: "/entry-hoverbike.jpg",
    likes: 89,
    views: 456,
    eventId: 1,
  },
  {
    id: 2,
    title: "Quantum Speedster",
    creator: "VehicleExpert",
    avatar: "/creator-avatar-2.jpg",
    thumbnail: "/entry-speedster.jpg",
    likes: 67,
    views: 234,
    eventId: 1,
  },
  {
    id: 3,
    title: "Mech Walker",
    creator: "RobotBuilder",
    avatar: "/creator-avatar-3.jpg",
    thumbnail: "/entry-mech.jpg",
    likes: 123,
    views: 678,
    eventId: 1,
  },
]

export default function EventsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">
              Community <span className="bg-gradient-main bg-clip-text text-transparent">Events</span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Participate in exciting competitions, showcase your skills, and win amazing prizes
            </p>
          </div>

          {/* Events Tabs */}
          <Tabs defaultValue="active" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="active">Active Events</TabsTrigger>
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="past">Past Events</TabsTrigger>
            </TabsList>

            <TabsContent value="active" className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Events List */}
                <div className="space-y-6">
                  {activeEvents.map((event) => (
                    <Link key={event.id} href={`/events/${event.id}`}>
                      <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
                        <CardContent className="p-0">
                          <div className="aspect-video overflow-hidden rounded-t-lg relative">
                            <img
                              src={event.thumbnail || "/placeholder.svg"}
                              alt={event.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute top-4 left-4">
                              <Badge variant="default" className="bg-green-500">
                                {event.status}
                              </Badge>
                            </div>
                            <div className="absolute top-4 right-4">
                              <Badge variant="secondary">{event.category}</Badge>
                            </div>
                          </div>
                          <div className="p-6 space-y-4">
                            <div>
                              <h3 className="font-bold text-xl group-hover:text-primary transition-colors mb-2">
                                {event.title}
                              </h3>
                              <p className="text-muted-foreground">{event.description}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                              <div className="flex items-center gap-2">
                                <DollarSign className="h-4 w-4 text-green-500" />
                                <span className="font-semibold">${event.prizePool.toLocaleString()}</span>
                                <span className="text-sm text-muted-foreground">prize pool</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 text-primary" />
                                <span className="font-semibold">{event.participants}</span>
                                <span className="text-sm text-muted-foreground">participants</span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-2 border-t border-border">
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                <span>Ends {event.endDate}</span>
                              </div>
                              <span className="text-sm text-muted-foreground">by {event.organizer}</span>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>

                {/* Featured Entries */}
                <div className="space-y-6">
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Star className="h-5 w-5 text-yellow-500" />
                        Featured Entries
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {eventEntries.map((entry) => (
                        <div key={entry.id} className="flex gap-4 p-3 border border-border rounded-lg">
                          <div className="w-16 h-16 rounded-lg overflow-hidden">
                            <img
                              src={entry.thumbnail || "/placeholder.svg"}
                              alt={entry.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 space-y-1">
                            <h4 className="font-semibold text-sm">{entry.title}</h4>
                            <div className="flex items-center gap-2">
                              <Avatar className="h-4 w-4">
                                <AvatarImage src={entry.avatar || "/placeholder.svg"} />
                                <AvatarFallback>{entry.creator[0]}</AvatarFallback>
                              </Avatar>
                              <span className="text-xs text-muted-foreground">{entry.creator}</span>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Star className="h-3 w-3" />
                                <span>{entry.likes}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Eye className="h-3 w-3" />
                                <span>{entry.views}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="upcoming" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {upcomingEvents.map((event) => (
                  <Card key={event.id} className="bg-card border-border">
                    <CardContent className="p-0">
                      <div className="aspect-video overflow-hidden rounded-t-lg relative">
                        <img
                          src={event.thumbnail || "/placeholder.svg"}
                          alt={event.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-4 left-4">
                          <Badge variant="secondary">{event.status}</Badge>
                        </div>
                      </div>
                      <div className="p-6 space-y-4">
                        <div>
                          <h3 className="font-bold text-xl mb-2">{event.title}</h3>
                          <p className="text-muted-foreground">{event.description}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-green-500" />
                            <span className="font-semibold">${event.prizePool.toLocaleString()}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-primary" />
                            <span className="text-sm">Starts {event.startDate}</span>
                          </div>
                        </div>

                        <Button className="w-full bg-gradient-main text-primary-foreground">
                          <Clock className="h-4 w-4 mr-2" />
                          Notify Me
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="past" className="space-y-6">
              {pastEvents.map((event) => (
                <Card key={event.id} className="bg-card border-border">
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* Event Info */}
                      <div className="space-y-4">
                        <div className="aspect-video overflow-hidden rounded-lg">
                          <img
                            src={event.thumbnail || "/placeholder.svg"}
                            alt={event.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <h3 className="font-bold text-xl mb-2">{event.title}</h3>
                          <p className="text-muted-foreground mb-4">{event.description}</p>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>
                                {event.startDate} - {event.endDate}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Users className="h-4 w-4" />
                              <span>{event.participants} participants</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Winners */}
                      <div className="space-y-4">
                        <h4 className="font-semibold text-lg flex items-center gap-2">
                          <Trophy className="h-5 w-5 text-yellow-500" />
                          Winners
                        </h4>
                        <div className="space-y-3">
                          {event.winners?.map((winner) => (
                            <div
                              key={winner.place}
                              className="flex items-center justify-between p-3 border border-border rounded-lg"
                            >
                              <div className="flex items-center gap-3">
                                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-main text-primary-foreground font-bold">
                                  {winner.place}
                                </div>
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={winner.avatar || "/placeholder.svg"} />
                                  <AvatarFallback>{winner.user[0]}</AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="font-semibold text-sm">{winner.user}</p>
                                  <p className="text-xs text-muted-foreground">{winner.entry}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold text-green-500">${winner.prize}</p>
                                <p className="text-xs text-muted-foreground">prize</p>
                              </div>
                            </div>
                          ))}
                        </div>
                        <Button variant="outline" className="w-full bg-transparent">
                          <ExternalLink className="h-4 w-4 mr-2" />
                          View All Entries
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  )
}
