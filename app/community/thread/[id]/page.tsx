"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { MessageSquare, ThumbsUp, Share2, Flag, Pin, Lock, Trash2, Edit, Reply, Heart } from "lucide-react"
import { useState } from "react"
import Link from "next/link"

// Mock thread data
const threadData = {
  id: 1,
  title: "Best practices for low-poly character modeling?",
  content:
    "I'm working on a mobile game and need to create characters with very low polygon counts while maintaining visual appeal. What are the key techniques and workflows you recommend for achieving this balance?",
  author: "GameDev_Pro",
  authorAvatar: "/placeholder-user.jpg",
  authorRole: "Creator",
  category: "Q&A",
  tags: ["modeling", "characters", "low-poly"],
  replies: 23,
  likes: 45,
  views: 234,
  createdAt: "2024-01-25T10:30:00Z",
  isAnswered: true,
  isPinned: false,
  isLocked: false,
}

const replies = [
  {
    id: 1,
    content:
      "Focus on silhouette first! The overall shape should read clearly even at low resolution. Use texture details to suggest geometry that isn't actually there.",
    author: "3D_Master",
    authorAvatar: "/creator-avatar.png",
    authorRole: "Super User",
    likes: 12,
    createdAt: "2024-01-25T11:15:00Z",
    isAnswer: true,
  },
  {
    id: 2,
    content:
      "Great question! I'd add that vertex colors can be incredibly powerful for low-poly work. You can create variation and detail without additional texture memory.",
    author: "MobileDev_Sarah",
    authorAvatar: "/placeholder-user.jpg",
    authorRole: "Creator",
    likes: 8,
    createdAt: "2024-01-25T12:00:00Z",
    isAnswer: false,
  },
]

export default function ThreadDetailPage({ params }: { params: { id: string } }) {
  const [newReply, setNewReply] = useState("")
  const [isLiked, setIsLiked] = useState(false)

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
            <Link href="/community?tab=threads" className="hover:text-primary">
              Threads
            </Link>
            <span>/</span>
            <span>Thread #{params.id}</span>
          </div>

          {/* Thread Header */}
          <Card className="bg-card border-border mb-6">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{threadData.category}</Badge>
                    {threadData.isAnswered && (
                      <Badge variant="default" className="bg-green-500">
                        Answered
                      </Badge>
                    )}
                    {threadData.isPinned && (
                      <Badge variant="outline" className="border-yellow-500 text-yellow-500">
                        <Pin className="h-3 w-3 mr-1" />
                        Pinned
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-2xl font-bold">{threadData.title}</h1>
                  <div className="flex flex-wrap gap-1">
                    {threadData.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm">
                    <Pin className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm">
                    <Lock className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" className="text-destructive bg-transparent">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={threadData.authorAvatar || "/placeholder.svg"} />
                  <AvatarFallback>{threadData.author[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{threadData.author}</span>
                    <Badge variant="secondary" className="text-xs">
                      {threadData.authorRole}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {new Date(threadData.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-foreground leading-relaxed">{threadData.content}</p>
                  <div className="flex items-center gap-4 pt-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsLiked(!isLiked)}
                      className={isLiked ? "text-red-500" : ""}
                    >
                      <Heart className={`h-4 w-4 mr-1 ${isLiked ? "fill-current" : ""}`} />
                      {threadData.likes + (isLiked ? 1 : 0)}
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Share2 className="h-4 w-4 mr-1" />
                      Share
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Flag className="h-4 w-4 mr-1" />
                      Report
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Replies */}
          <div className="space-y-4 mb-8">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              {replies.length} Replies
            </h2>

            {replies.map((reply) => (
              <Card key={reply.id} className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="flex gap-4">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={reply.authorAvatar || "/placeholder.svg"} />
                      <AvatarFallback>{reply.author[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{reply.author}</span>
                          <Badge variant="secondary" className="text-xs">
                            {reply.authorRole}
                          </Badge>
                          {reply.isAnswer && (
                            <Badge variant="default" className="bg-green-500 text-xs">
                              Answer
                            </Badge>
                          )}
                          <span className="text-sm text-muted-foreground">
                            {new Date(reply.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <Button variant="ghost" size="sm">
                          <Reply className="h-4 w-4" />
                        </Button>
                      </div>
                      <p className="text-foreground leading-relaxed">{reply.content}</p>
                      <div className="flex items-center gap-4">
                        <Button variant="ghost" size="sm">
                          <ThumbsUp className="h-4 w-4 mr-1" />
                          {reply.likes}
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Reply className="h-4 w-4 mr-1" />
                          Reply
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Reply Form */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Add Your Reply</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Share your knowledge and help the community..."
                value={newReply}
                onChange={(e) => setNewReply(e.target.value)}
                className="min-h-[120px] bg-input border-border"
              />
              <div className="flex justify-between items-center">
                <p className="text-sm text-muted-foreground">Be respectful and constructive in your response</p>
                <Button className="bg-gradient-main text-primary-foreground glow-hover">Post Reply</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  )
}
