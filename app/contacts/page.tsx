"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { UserPlus, Star, MessageCircle, Trash2, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"

interface Contact {
  id: string
  contact_id: string
  is_favorite: boolean
  notes?: string
  created_at: string
  contact: {
    id: string
    display_name: string
    avatar_url?: string
    role: string
  }
}

export default function ContactsPage() {
  const { user } = useAuth()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [favorites, setFavorites] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      loadContacts()
    }
  }, [user])

  const loadContacts = async () => {
    try {
      setLoading(true)
      const response = await authedFetch("/api/contacts")
      if (response.ok) {
        const data = await response.json()
        setContacts(data.contacts || [])
        setFavorites(data.contacts?.filter((c: Contact) => c.is_favorite) || [])
      }
    } catch (error) {
      console.error("Error loading contacts:", error)
    } finally {
      setLoading(false)
    }
  }

  const toggleFavorite = async (contactId: string, currentFavorite: boolean) => {
    try {
      setUpdating(contactId)
      const response = await authedFetch(`/api/contacts/${contactId}`, {
        method: "PUT",
        body: JSON.stringify({ isFavorite: !currentFavorite }),
      })
      
      if (response.ok) {
        await loadContacts()
      }
    } catch (error) {
      console.error("Error updating favorite:", error)
    } finally {
      setUpdating(null)
    }
  }

  const removeContact = async (contactId: string) => {
    if (!confirm("Remove this contact?")) return
    
    try {
      setUpdating(contactId)
      const response = await authedFetch(`/api/contacts/${contactId}`, {
        method: "DELETE",
      })
      
      if (response.ok) {
        await loadContacts()
      }
    } catch (error) {
      console.error("Error removing contact:", error)
    } finally {
      setUpdating(null)
    }
  }

  const filteredContacts = contacts.filter((contact) =>
    contact.contact.display_name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredFavorites = favorites.filter((contact) =>
    contact.contact.display_name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">My Contacts</h1>
        <p className="text-muted-foreground">
          Manage your contacts and favorite users
        </p>
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">All Contacts ({contacts.length})</TabsTrigger>
          <TabsTrigger value="favorites">Favorites ({favorites.length})</TabsTrigger>
        </TabsList>

        <div className="mt-6 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8"
                onClick={() => setSearchQuery("")}
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        <TabsContent value="all">
          <Card>
            <CardHeader>
              <CardTitle>All Contacts</CardTitle>
              <CardDescription>
                People you've added to your contacts
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">Loading contacts...</p>
                </div>
              ) : filteredContacts.length === 0 ? (
                <div className="text-center py-12">
                  <UserPlus className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No contacts yet</h3>
                  <p className="text-muted-foreground mb-4">
                    {searchQuery ? "No contacts match your search" : "Start adding contacts to keep in touch with other users"}
                  </p>
                  {!searchQuery && (
                    <Link href="/messages/new">
                      <Button>
                        <UserPlus className="w-4 h-4 mr-2" />
                        Find Users
                      </Button>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredContacts.map((contact) => (
                    <div
                      key={contact.id}
                      className="flex items-center gap-4 p-4 border rounded-lg hover:bg-accent transition-colors"
                    >
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={contact.contact.avatar_url || undefined} />
                        <AvatarFallback>
                          {contact.contact.display_name?.charAt(0).toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold truncate">
                            {contact.contact.display_name || "Unknown User"}
                          </h3>
                          {contact.is_favorite && (
                            <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                          )}
                          <Badge variant="secondary" className="text-xs">
                            {contact.contact.role}
                          </Badge>
                        </div>
                        {contact.notes && (
                          <p className="text-sm text-muted-foreground truncate">
                            {contact.notes}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Added {formatDistanceToNow(new Date(contact.created_at), { addSuffix: true })}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link href={`/messages/new?userId=${contact.contact_id}`}>
                          <Button variant="outline" size="sm">
                            <MessageCircle className="w-4 h-4 mr-2" />
                            Message
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleFavorite(contact.contact_id, contact.is_favorite)}
                          disabled={updating === contact.contact_id}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              contact.is_favorite ? "fill-yellow-500 text-yellow-500" : ""
                            }`}
                          />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeContact(contact.contact_id)}
                          disabled={updating === contact.contact_id}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="favorites">
          <Card>
            <CardHeader>
              <CardTitle>Favorite Contacts</CardTitle>
              <CardDescription>
                Your favorite users
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">Loading favorites...</p>
                </div>
              ) : filteredFavorites.length === 0 ? (
                <div className="text-center py-12">
                  <Star className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No favorites yet</h3>
                  <p className="text-muted-foreground mb-4">
                    {searchQuery ? "No favorites match your search" : "Mark contacts as favorites to see them here"}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredFavorites.map((contact) => (
                    <div
                      key={contact.id}
                      className="flex items-center gap-4 p-4 border rounded-lg hover:bg-accent transition-colors"
                    >
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={contact.contact.avatar_url || undefined} />
                        <AvatarFallback>
                          {contact.contact.display_name?.charAt(0).toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold truncate">
                            {contact.contact.display_name || "Unknown User"}
                          </h3>
                          <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                          <Badge variant="secondary" className="text-xs">
                            {contact.contact.role}
                          </Badge>
                        </div>
                        {contact.notes && (
                          <p className="text-sm text-muted-foreground truncate">
                            {contact.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Link href={`/messages/new?userId=${contact.contact_id}`}>
                          <Button variant="outline" size="sm">
                            <MessageCircle className="w-4 h-4 mr-2" />
                            Message
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleFavorite(contact.contact_id, true)}
                          disabled={updating === contact.contact_id}
                        >
                          <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

