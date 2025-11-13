"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { formatDistanceToNow } from "date-fns"
import { MessageCircle, Search, Plus, UserPlus, Ban } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

interface Conversation {
  id: string
  conversation_type: string
  user1_id?: string
  user2_id?: string
  subject?: string
  is_read: boolean
  last_message_at?: string
  created_at: string
  user1?: { id: string; display_name: string; avatar_url?: string }
  user2?: { id: string; display_name: string; avatar_url?: string }
  lastMessage?: { content: string; created_at: string; sender_id: string }
}

export default function MessagesPage() {
  const { user } = useAuth()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    if (user) {
      loadConversations()
    }
  }, [user])

  const loadConversations = async () => {
    try {
      setLoading(true)
      const response = await authedFetch("/api/conversations")
      if (response.ok) {
        const data = await response.json()
        setConversations(data.conversations || [])
      }
    } catch (error) {
      console.error("Error loading conversations:", error)
    } finally {
      setLoading(false)
    }
  }

  const getOtherParticipant = (conv: Conversation) => {
    if (conv.conversation_type === 'direct' && user) {
      return conv.user1_id === user.id ? conv.user2 : conv.user1
    }
    return null
  }

  const filteredConversations = conversations.filter((conv) => {
    if (!searchQuery) return true
    const otherUser = getOtherParticipant(conv)
    const searchLower = searchQuery.toLowerCase()
    return (
      otherUser?.display_name?.toLowerCase().includes(searchLower) ||
      conv.subject?.toLowerCase().includes(searchLower) ||
      conv.lastMessage?.content?.toLowerCase().includes(searchLower)
    )
  })

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <MessageCircle className="w-8 h-8" />
            Messages
          </h1>
          <p className="text-muted-foreground mt-1">Connect with creators and buyers</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/contacts">
            <Button variant="outline">
              <UserPlus className="w-4 h-4 mr-2" />
              Contacts
            </Button>
          </Link>
          <Link href="/blocks">
            <Button variant="outline">
              <Ban className="w-4 h-4 mr-2" />
              Blocked
            </Button>
          </Link>
          <Link href="/messages/new">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Message
            </Button>
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
        <Input
          placeholder="Search conversations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Conversations List */}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading conversations...</p>
        </div>
      ) : filteredConversations.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <MessageCircle className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-xl font-semibold mb-2">No conversations yet</h3>
          <p className="text-muted-foreground mb-4">Start a conversation to connect with others</p>
          <Link href="/messages/new">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Message
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredConversations.map((conv) => {
            const otherUser = getOtherParticipant(conv)
            const isDirect = conv.conversation_type === 'direct'
            const displayName = isDirect ? otherUser?.display_name : conv.subject
            const displayAvatar = isDirect ? otherUser?.avatar_url : null
            
            return (
              <Link key={conv.id} href={`/messages/${conv.id}`}>
                <div
                  className={`flex items-start gap-4 p-4 rounded-lg border transition-colors hover:bg-accent cursor-pointer ${
                    !conv.is_read ? 'bg-accent border-primary' : ''
                  }`}
                >
                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    {displayAvatar ? (
                      <img src={displayAvatar} alt={displayName} className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <MessageCircle className="w-6 h-6 text-primary" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold truncate">{displayName || 'Unknown User'}</h3>
                      {conv.last_message_at && (
                        <span className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(conv.last_message_at), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                    {conv.lastMessage && (
                      <p className="text-sm text-muted-foreground truncate">
                        {conv.lastMessage.content}
                      </p>
                    )}
                  </div>

                  {/* Unread Indicator */}
                  {!conv.is_read && (
                    <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
