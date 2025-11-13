"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { useRouter } from "next/navigation"
import { Search, User, ArrowLeft, MessageCircle, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

interface UserProfile {
  id: string
  display_name: string
  avatar_url?: string
  role: string
  first_name?: string
  last_name?: string
}

export default function NewMessagePage() {
  const { user } = useAuth()
  const router = useRouter()
  const [users, setUsers] = useState<UserProfile[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (user) {
      loadUsers()
    }

    // Check URL for userId param
    const params = new URLSearchParams(window.location.search)
    const userIdParam = params.get('userId')
    if (userIdParam) {
      setSelectedUserId(userIdParam)
    }
  }, [user])

  // Auto-start conversation if userId provided in URL
  useEffect(() => {
    if (selectedUserId && users.length > 0 && !creating) {
      const targetUser = users.find(u => u.id === selectedUserId)
      if (targetUser) {
        handleStartConversation(selectedUserId)
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserId, users])

  const loadUsers = async () => {
    try {
      setLoading(true)
      const response = await authedFetch("/api/users")
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users || [])
      }
    } catch (error) {
      console.error("Error loading users:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      const debounce = setTimeout(() => {
        loadUsers()
      }, 300)
      return () => clearTimeout(debounce)
    }
  }, [searchQuery])

  const handleAddToContacts = async (userId: string) => {
    try {
      const response = await authedFetch("/api/contacts", {
        method: "POST",
        body: JSON.stringify({
          contactId: userId,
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
    }
  }

  const handleStartConversation = async (userId: string) => {
    try {
      setCreating(true)
      const response = await authedFetch("/api/conversations", {
        method: "POST",
        body: JSON.stringify({
          userId,
          conversationType: "direct"
        }),
      })

      if (response.ok) {
        const data = await response.json()
        router.push(`/messages/${data.conversationId}`)
      }
    } catch (error) {
      console.error("Error creating conversation:", error)
    } finally {
      setCreating(false)
    }
  }

  const filteredUsers = users.filter((u) => 
    u.id !== user?.id && 
    (u.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
     u.first_name?.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/messages">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <MessageCircle className="w-6 h-6" />
            New Message
          </h1>
          <p className="text-muted-foreground mt-1">Start a conversation with a user</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
        <Input
          placeholder="Search for users..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Note */}
      <div className="bg-muted p-4 rounded-lg mb-6">
        <p className="text-sm text-muted-foreground">
          💡 <strong>Tip:</strong> You can message any user without approval. However, users can block or report you if you send inappropriate messages.
        </p>
      </div>

      {/* Users List */}
      {loading ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading users...</p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <User className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-xl font-semibold mb-2">No users found</h3>
          <p className="text-muted-foreground">
            {searchQuery ? "Try a different search term" : "No users to message"}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredUsers.map((profile) => (
            <div
              key={profile.id}
              onClick={() => handleStartConversation(profile.id)}
              className="flex items-center gap-4 p-4 rounded-lg border cursor-pointer hover:bg-accent transition-colors"
            >
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.display_name} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <User className="w-6 h-6 text-primary" />
                )}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">{profile.display_name || `${profile.first_name} ${profile.last_name}`}</h3>
                <p className="text-sm text-muted-foreground capitalize">{profile.role.toLowerCase().replace('_', ' ')}</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleAddToContacts(profile.id)
                  }}
                  disabled={creating}
                >
                  <UserPlus className="w-4 h-4 mr-1" />
                  Add
                </Button>
                <Button disabled={creating} size="sm" onClick={(e) => {
                  e.stopPropagation()
                  handleStartConversation(profile.id)
                }}>
                  Message
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

