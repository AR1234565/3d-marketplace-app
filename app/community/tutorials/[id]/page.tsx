"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ThumbsUp, Share2, Flag, Eye, Users, CheckCircle2, Loader2, Edit, Trash2, Play } from "lucide-react"
import { useState, useEffect } from "react"
import Link from "next/link"
import { useTutorial, useThreadComments } from "@/lib/hooks/useCommunity"
import { authedFetch } from "@/lib/authedFetch"
import { useRouter } from "next/navigation"
import { ReportButton } from "@/components/community/ReportButton"

// Helper function to format relative time
function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return date.toLocaleDateString();
}

export default function TutorialDetailPage({ params }: { params: { id: string } }) {
  const { tutorial, loading, error } = useTutorial(params.id);
  const router = useRouter();
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [steps, setSteps] = useState<any[]>([]);
  const [progress, setProgress] = useState<any>(null);
  const [loadingSteps, setLoadingSteps] = useState(true);

  // Track view on mount
  useEffect(() => {
    if (tutorial?.id) {
      authedFetch(`/api/community/tutorials/${tutorial.id}/view`, { method: 'POST' }).catch(console.error);
    }
  }, [tutorial?.id]);

  // Fetch steps
  useEffect(() => {
    const tutorialId = tutorial?.id;
    if (tutorialId) {
      async function fetchSteps() {
        try {
          setLoadingSteps(true);
          const response = await authedFetch(`/api/community/tutorials/${tutorialId}/steps`);
          if (response.ok) {
            const data = await response.json();
            setSteps(data.steps || []);
          }
        } catch (err) {
          console.error('Error fetching steps:', err);
        } finally {
          setLoadingSteps(false);
        }
      }
      fetchSteps();
    }
  }, [tutorial?.id]);

  // Fetch progress
  useEffect(() => {
    const tutorialId = tutorial?.id;
    if (tutorialId) {
      async function fetchProgress() {
        try {
          const response = await authedFetch(`/api/community/tutorials/${tutorialId}/progress`);
          if (response.ok) {
            const data = await response.json();
            setProgress(data);
          }
        } catch (err) {
          console.error('Error fetching progress:', err);
        }
      }
      fetchProgress();
    }
  }, [tutorial?.id]);

  // Update like state from tutorial data
  useEffect(() => {
    if (tutorial) {
      setIsLiked(tutorial.user_liked || false);
      setLikeCount(tutorial.like_count);
    }
  }, [tutorial]);

  const handleLike = async () => {
    if (!tutorial) return;
    try {
      const response = await authedFetch(`/api/community/tutorials/${tutorial.id}/like`, {
        method: 'POST',
      });
      if (response.ok) {
        const data = await response.json();
        setIsLiked(data.liked);
        setLikeCount(data.count);
      }
    } catch (err) {
      console.error('Error toggling like:', err);
    }
  };

  const handleStepComplete = async (stepId: string) => {
    if (!tutorial) return;
    try {
      const response = await authedFetch(`/api/community/tutorials/${tutorial.id}/progress`, {
        method: 'POST',
        jsonBody: { step_id: stepId },
      });
      if (response.ok) {
        // Refresh progress
        const progressResponse = await authedFetch(`/api/community/tutorials/${tutorial.id}/progress`);
        if (progressResponse.ok) {
          const data = await progressResponse.json();
          setProgress(data);
        }
      }
    } catch (err) {
      console.error('Error marking step complete:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !tutorial) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-2">Tutorial not found</h1>
            <p className="text-muted-foreground mb-4">{error || 'The tutorial you are looking for does not exist.'}</p>
            <Link href="/community">
              <Button>Back to Community</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const progressPercentage = progress ? progress.progress_percentage : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <Link href="/community" className="hover:text-primary">
              Community
            </Link>
            <span>/</span>
            <Link href="/community" className="hover:text-primary">
              Tutorials
            </Link>
            <span>/</span>
            <span>{tutorial.title}</span>
          </div>

          {/* Tutorial Header */}
          <Card className="bg-card border-border mb-6">
            <CardContent className="p-0">
              {tutorial.thumbnail_url && (
                <div className="aspect-video overflow-hidden rounded-t-lg relative">
                  <img
                    src={tutorial.thumbnail_url}
                    alt={tutorial.title}
                    className="w-full h-full object-cover"
                  />
                  {tutorial.video_url && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                      <Button size="lg" className="bg-white/20 hover:bg-white/30">
                        <Play className="h-6 w-6 mr-2" />
                        Watch Tutorial
                      </Button>
                    </div>
                  )}
                </div>
              )}
              <div className="p-8">
                <div className="flex items-start justify-between mb-4">
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-2">
                      {tutorial.difficulty && (
                        <Badge
                          variant={
                            tutorial.difficulty === "advanced"
                              ? "destructive"
                              : tutorial.difficulty === "intermediate"
                                ? "secondary"
                                : "default"
                          }
                        >
                          {tutorial.difficulty}
                        </Badge>
                      )}
                      <Badge variant="secondary">{tutorial.tutorial_type}</Badge>
                    </div>
                    <h1 className="text-3xl font-bold">{tutorial.title}</h1>
                    {tutorial.description && (
                      <p className="text-muted-foreground">{tutorial.description}</p>
                    )}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={tutorial.author.avatar_url || "/placeholder.svg"} />
                        <AvatarFallback>{tutorial.author.display_name[0]}</AvatarFallback>
                      </Avatar>
                      <span>{tutorial.author.display_name}</span>
                      <span>•</span>
                      <span>{formatRelativeTime(tutorial.created_at)}</span>
                      {tutorial.estimated_duration_minutes && (
                        <>
                          <span>•</span>
                          <span>{tutorial.estimated_duration_minutes} min</span>
                        </>
                      )}
                    </div>
                  </div>
                  {tutorial.is_author && (
                    <div className="flex items-center gap-2">
                      <Link href={`/community/tutorials/${tutorial.id}/edit`}>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button variant="outline" size="sm" className="text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                {/* Progress Bar */}
                {progress && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">{progressPercentage}%</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${progressPercentage}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Tags */}
                {tutorial.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-6">
                    {tutorial.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-4 pt-4 border-t">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLike}
                    className={isLiked ? "text-red-500" : ""}
                  >
                    <ThumbsUp className={`h-4 w-4 mr-1 ${isLiked ? "fill-current" : ""}`} />
                    {likeCount}
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Share2 className="h-4 w-4 mr-1" />
                    Share
                  </Button>
                  <ReportButton
                    content_type="tutorial"
                    content_id={tutorial.id}
                    variant="ghost"
                    size="sm"
                  />
                  <div className="flex items-center gap-4 text-sm text-muted-foreground ml-auto">
                    <div className="flex items-center gap-1">
                      <Eye className="h-4 w-4" />
                      <span>{tutorial.view_count}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      <span>{tutorial.completion_count} completed</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tutorial Steps */}
          {loadingSteps ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : steps.length > 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold mb-6">Tutorial Steps</h2>
                <div className="space-y-4">
                  {steps.map((step, index) => {
                    const stepProgress = progress?.steps?.find((s: any) => s.step_id === step.id);
                    const isComplete = stepProgress?.is_complete || false;

                    return (
                      <div
                        key={step.id}
                        className="border border-border rounded-lg p-6 space-y-4"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-4 flex-1">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold">
                              {step.step_number}
                            </div>
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                              {step.content && (
                                <p className="text-muted-foreground mb-4">{step.content}</p>
                              )}
                              {step.video_url && (
                                <div className="aspect-video mb-4">
                                  <iframe
                                    src={step.video_url}
                                    className="w-full h-full rounded-lg"
                                    allowFullScreen
                                  />
                                </div>
                              )}
                              {step.transcript && (
                                <details className="mt-4">
                                  <summary className="cursor-pointer text-sm text-muted-foreground">
                                    Show Transcript
                                  </summary>
                                  <p className="mt-2 text-sm text-muted-foreground">{step.transcript}</p>
                                </details>
                              )}
                            </div>
                          </div>
                          <Button
                            variant={isComplete ? "default" : "outline"}
                            size="sm"
                            onClick={() => handleStepComplete(step.id)}
                          >
                            {isComplete ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 mr-1" />
                                Complete
                              </>
                            ) : (
                              "Mark Complete"
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-card border-border">
              <CardContent className="p-8 text-center text-muted-foreground">
                No steps available for this tutorial yet.
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}

