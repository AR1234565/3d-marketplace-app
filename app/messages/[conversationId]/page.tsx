"use client"

import { useEffect, useState, useRef } from "react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { formatDistanceToNow } from "date-fns"
import { ArrowLeft, Send, Flag, Ban, UserPlus } from "lucide-react"
import { ReportMessageDialog } from "@/components/ui/report-message-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import Link from "next/link"
import { supabaseClient } from "@/lib/supabaseClient"

interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
  is_read: boolean
  reply_to_message_id?: string
  sender: { id: string; display_name: string; avatar_url?: string }
}

interface Conversation {
  id: string
  conversation_type: string
  user1_id?: string
  user2_id?: string
  subject?: string
}

export default function ConversationPage({ params }: { params: { conversationId: string } }) {
  const { user } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [newMessage, setNewMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [otherUserId, setOtherUserId] = useState<string | null>(null)
  const [addingToContacts, setAddingToContacts] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const handleAddToContacts = async (contactId: string) => {
    try {
      setAddingToContacts(true)
      const response = await authedFetch("/api/contacts", {
        method: "POST",
        body: JSON.stringify({
          contactId,
        }),
      })

      if (response.ok) {
        alert("Contact added!")
      } else {
        const data = await response.json()
        alert(data.error || "Failed to add contact")
      }
    } catch (error) {
      console.error("Error adding contact:", error)
      alert("Failed to add contact")
    } finally {
      setAddingToContacts(false)
    }
  }

  useEffect(() => {
    if (user && params.conversationId) {
      loadMessages()
    }

    // Set up real-time subscription for new messages
    const channel = supabaseClient
      .channel(`messages:${params.conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${params.conversationId}`,
        },
        (payload) => {
          console.log('New message received:', payload.new)
          // Reload messages to get the full message data with sender info
          loadMessages(false) // Don't show loading spinner for real-time updates
        }
      )
      .subscribe()

    // Polling fallback - refresh messages every 5 seconds
    const pollInterval = setInterval(() => {
      loadMessages(false) // Don't show loading spinner for polling
    }, 5000)

    return () => {
      channel.unsubscribe()
      clearInterval(pollInterval)
    }
  }, [user, params.conversationId])

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const loadMessages = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true)
      
      // Load conversation info
      const convResponse = await authedFetch(`/api/conversations`)
      if (convResponse.ok) {
        const convData = await convResponse.json()
        const foundConv = convData.conversations?.find((c: Conversation) => c.id === params.conversationId)
        if (foundConv) {
          setConversation(foundConv)
          // Extract other user ID for direct messages
          if (foundConv.conversation_type === 'direct' && user) {
            const otherId = foundConv.user1_id === user.id ? foundConv.user2_id : foundConv.user1_id
            setOtherUserId(otherId || null)
          }
        }
      }

      // Load messages
      const response = await authedFetch(`/api/messages/${params.conversationId}`)
      if (response.ok) {
        const data = await response.json()
        setMessages(data.messages || [])
      }
    } catch (error) {
      console.error("Error loading messages:", error)
    } finally {
      if (showLoading) setLoading(false)
    }
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim() || sending) return

    try {
      setSending(true)
      const response = await authedFetch("/api/messages", {
        method: "POST",
        body: JSON.stringify({
          conversationId: params.conversationId,
          content: newMessage.trim(),
        }),
      })

      if (response.ok) {
        setNewMessage("")
        loadMessages(false) // Reload to get latest without showing loading
      }
    } catch (error) {
      console.error("Error sending message:", error)
    } finally {
      setSending(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const isMyMessage = (message: Message) => message.sender_id === user?.id

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-4xl mx-auto">
      {/* Header */}
      <div className="border-b p-4 flex items-center gap-4">
        <Link href="/messages">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h2 className="font-semibold">
            {conversation?.conversation_type === 'direct' ? 'Direct Message' : conversation?.subject || 'Conversation'}
          </h2>
        </div>
        {conversation?.conversation_type === 'direct' && otherUserId && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Flag className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => handleAddToContacts(otherUserId!)} disabled={addingToContacts}>
                <UserPlus className="w-4 h-4 mr-2" />
                {addingToContacts ? "Adding..." : "Add to Contacts"}
              </DropdownMenuItem>
              <ReportMessageDialog
                conversationId={params.conversationId}
                reportedUserId={otherUserId}
                trigger={<DropdownMenuItem onSelect={(e) => e.preventDefault()}>Report User</DropdownMenuItem>}
              />
              <DropdownMenuItem asChild>
                <Link href={`/blocks?block=${otherUserId}`}>
                  <Ban className="w-4 h-4 mr-2" />
                  Block User
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${isMyMessage(message) ? 'justify-end' : 'justify-start'}`}
            >
              {!isMyMessage(message) && (
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  {message.sender.avatar_url ? (
                    <img src={message.sender.avatar_url} alt={message.sender.display_name} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <span className="text-xs">{message.sender.display_name.charAt(0)}</span>
                  )}
                </div>
              )}
              
              <div className={`flex flex-col max-w-[70%] ${isMyMessage(message) ? 'items-end' : 'items-start'}`}>
                <div className="flex items-center gap-2">
                  <div
                    className={`rounded-lg px-4 py-2 ${
                      isMyMessage(message)
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                  </div>
                  {!isMyMessage(message) && (
                    <ReportMessageDialog
                      conversationId={params.conversationId}
                      messageId={message.id}
                      reportedUserId={message.sender_id}
                      trigger={
                        <Button variant="ghost" size="icon" className="h-6 w-6">
                          <Flag className="w-3 h-3 text-muted-foreground" />
                        </Button>
                      }
                    />
                  )}
                </div>
                <span className="text-xs text-muted-foreground mt-1">
                  {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                </span>
              </div>

              {isMyMessage(message) && (
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                  <span className="text-xs text-primary-foreground">{message.sender.display_name.charAt(0)}</span>
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t p-4">
        <div className="flex gap-2">
          <Textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type your message... (Enter to send, Shift+Enter for new line)"
            className="min-h-[60px]"
            disabled={sending}
          />
          <Button onClick={handleSendMessage} disabled={sending || !newMessage.trim()} size="icon" className="self-end">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

