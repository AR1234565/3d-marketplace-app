"use client"

import { useEffect, useState } from "react"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, Trophy, Users, Clock } from "lucide-react"
import Link from "next/link"
import { createLogger } from "@/lib/logger"

const log = createLogger("EventsPage")

interface Tournament {
  id: string
  title: string
  description: string | null
  challenge_type: string | null
  start_date: string
  end_date: string
  status: string
  rewards: Record<string, unknown> | null
  created_by: { id: string; display_name: string; avatar_url: string | null }
  entry_count?: number
}

function rewardSummary(rewards: Record<string, unknown> | null): string | null {
  if (!rewards) return null
  const summary = rewards["summary"] ?? rewards["description"] ?? rewards["prize"]
  return typeof summary === "string" && summary.trim() ? summary : null
}

function TournamentCard({ tournament, showNotify }: { tournament: Tournament; showNotify?: boolean }) {
  const summary = rewardSummary(tournament.rewards)
  return (
    <Card className="bg-card border-border hover:border-primary/50 transition-colors">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-xl mb-1">{tournament.title}</h3>
            {tournament.challenge_type && (
              <Badge variant="secondary">{tournament.challenge_type}</Badge>
            )}
          </div>
          <Badge variant={tournament.status === "active" ? "default" : "secondary"}>
            {tournament.status}
          </Badge>
        </div>

        {tournament.description && (
          <p className="text-muted-foreground">{tournament.description}</p>
        )}

        {summary && (
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-yellow-500" />
            <span className="text-sm">{summary}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-border text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span>
              {new Date(tournament.start_date).toLocaleDateString()} –{" "}
              {new Date(tournament.end_date).toLocaleDateString()}
            </span>
          </div>
          {typeof tournament.entry_count === "number" && (
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{tournament.entry_count} entries</span>
            </div>
          )}
        </div>

        {showNotify ? (
          <Button className="w-full bg-gradient-main text-primary-foreground" disabled>
            <Clock className="h-4 w-4 mr-2" />
            Starts {new Date(tournament.start_date).toLocaleDateString()}
          </Button>
        ) : (
          <Link href={`/events/${tournament.id}`}>
            <Button variant="outline" className="w-full bg-transparent">
              View Details
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  )
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="text-center py-16">
      <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
      <p className="text-muted-foreground">{label}</p>
    </div>
  )
}

export default function EventsPage() {
  const [active, setActive] = useState<Tournament[]>([])
  const [upcoming, setUpcoming] = useState<Tournament[]>([])
  const [past, setPast] = useState<Tournament[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      try {
        const [activeRes, upcomingRes, pastRes] = await Promise.all([
          fetch("/api/community/tournaments?status=active"),
          fetch("/api/community/tournaments?status=upcoming"),
          fetch("/api/community/tournaments?status=completed"),
        ])
        const [activeData, upcomingData, pastData] = await Promise.all([
          activeRes.json(),
          upcomingRes.json(),
          pastRes.json(),
        ])
        setActive(activeData.tournaments || [])
        setUpcoming(upcomingData.tournaments || [])
        setPast(pastData.tournaments || [])
      } catch (err) {
        log.error("load_tournaments_failed", {
          err: err instanceof Error ? err.message : "unknown",
        })
      } finally {
        setLoading(false)
      }
    })()
  }, [])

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
              Participate in community challenges and showcase your skills
            </p>
          </div>

          {loading ? (
            <div className="text-center py-16 text-muted-foreground">Loading events…</div>
          ) : (
            <Tabs defaultValue="active" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="active">Active Events</TabsTrigger>
                <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
                <TabsTrigger value="past">Past Events</TabsTrigger>
              </TabsList>

              <TabsContent value="active" className="space-y-6">
                {active.length === 0 ? (
                  <EmptyState label="No active events right now — check back soon." />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {active.map((t) => (
                      <TournamentCard key={t.id} tournament={t} />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="upcoming" className="space-y-6">
                {upcoming.length === 0 ? (
                  <EmptyState label="No upcoming events scheduled yet." />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {upcoming.map((t) => (
                      <TournamentCard key={t.id} tournament={t} showNotify />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="past" className="space-y-6">
                {past.length === 0 ? (
                  <EmptyState label="No past events yet." />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {past.map((t) => (
                      <TournamentCard key={t.id} tournament={t} />
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
