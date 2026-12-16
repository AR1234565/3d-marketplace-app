"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Calendar, Trophy, Users } from "lucide-react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { createLogger } from "@/lib/logger"

const log = createLogger("EventDetailPage")

interface Tournament {
  id: string
  title: string
  description: string | null
  challenge_type: string | null
  start_date: string
  end_date: string
  status: string
  rewards: Record<string, unknown> | null
  entry_count: number
  created_by: { id: string; display_name: string; avatar_url: string | null }
}

interface Entry {
  rank: number
  user: { id: string; display_name: string; avatar_url: string | null }
  entry_model_id: string | null
  score: number
  entered_at: string
}

function rewardSummary(rewards: Record<string, unknown> | null): string | null {
  if (!rewards) return null
  const summary = rewards["summary"] ?? rewards["description"] ?? rewards["prize"]
  return typeof summary === "string" && summary.trim() ? summary : null
}

export default function EventDetailPage({ params }: { params: { id: string } }) {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [tournamentRes, entriesRes] = await Promise.all([
          fetch(`/api/community/tournaments/${params.id}`),
          fetch(`/api/community/tournaments/${params.id}/entries`),
        ]);

        if (!tournamentRes.ok) {
          const body = await tournamentRes.json().catch(() => ({}));
          throw new Error(body?.error || "Event not found");
        }

        setTournament(await tournamentRes.json());
        if (entriesRes.ok) {
          const entriesData = await entriesRes.json();
          setEntries(entriesData.entries || []);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load event");
        log.error("load_event_failed", {
          err: err instanceof Error ? err.message : "unknown",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center text-muted-foreground">Loading event…</main>
        <Footer />
      </div>
    );
  }

  if (error || !tournament) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold">Event not found</h1>
            <p className="text-muted-foreground">{error}</p>
            <Link href="/events" className="text-primary hover:underline">
              Back to Events
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const summary = rewardSummary(tournament.rewards);
  const topEntries = entries.slice(0, 3);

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
            <span>{tournament.title}</span>
          </div>

          {/* Event Header */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant={tournament.status === "active" ? "default" : "secondary"}>
                  {tournament.status}
                </Badge>
                {tournament.challenge_type && <Badge variant="secondary">{tournament.challenge_type}</Badge>}
              </div>
              <h1 className="text-3xl font-bold">{tournament.title}</h1>
              {tournament.description && (
                <p className="text-muted-foreground text-lg leading-relaxed">{tournament.description}</p>
              )}
            </div>

            {/* Event Stats */}
            <div className="space-y-6">
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-lg">Event Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {summary && (
                    <>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Trophy className="h-4 w-4 text-yellow-500" />
                          <span className="text-sm text-muted-foreground">Reward</span>
                        </div>
                        <span className="font-semibold text-sm">{summary}</span>
                      </div>
                      <Separator />
                    </>
                  )}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" />
                      <span className="text-sm text-muted-foreground">Entries</span>
                    </div>
                    <span className="font-semibold">{tournament.entry_count}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      <span className="text-sm text-muted-foreground">Ends</span>
                    </div>
                    <span className="font-semibold">{new Date(tournament.end_date).toLocaleDateString()}</span>
                  </div>
                  <Separator />
                  <div className="space-y-1">
                    <span className="text-sm text-muted-foreground">Organized by</span>
                    <p className="font-semibold">{tournament.created_by.display_name}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Event Content Tabs */}
          <Tabs defaultValue="entries" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="entries">Entries</TabsTrigger>
              <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
            </TabsList>

            <TabsContent value="entries" className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Entries</h2>
                <p className="text-muted-foreground">{entries.length} submitted</p>
              </div>

              {entries.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No entries submitted yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {entries.map((entry) => (
                    <Card key={entry.user.id} className="bg-card border-border">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={entry.user.avatar_url || "/placeholder.svg"} />
                            <AvatarFallback>{entry.user.display_name[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-semibold">{entry.user.display_name}</p>
                            <p className="text-xs text-muted-foreground">
                              Submitted {new Date(entry.entered_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        {entry.entry_model_id && (
                          <Link
                            href={`/marketplace/product/${entry.entry_model_id}`}
                            className="text-sm text-primary hover:underline"
                          >
                            View submitted model
                          </Link>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="leaderboard" className="space-y-6">
              {topEntries.length === 0 ? (
                <div className="text-center py-12">
                  <Trophy className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold mb-2">No scores yet</h2>
                  <p className="text-muted-foreground">Check back once entries have been scored.</p>
                </div>
              ) : (
                <div className="space-y-3 max-w-2xl">
                  {topEntries.map((entry) => (
                    <div
                      key={entry.user.id}
                      className="flex items-center justify-between p-3 border border-border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-main text-primary-foreground font-bold">
                          {entry.rank}
                        </div>
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={entry.user.avatar_url || "/placeholder.svg"} />
                          <AvatarFallback>{entry.user.display_name[0]}</AvatarFallback>
                        </Avatar>
                        <p className="font-semibold text-sm">{entry.user.display_name}</p>
                      </div>
                      <span className="font-bold text-primary">{entry.score} pts</span>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  )
}
