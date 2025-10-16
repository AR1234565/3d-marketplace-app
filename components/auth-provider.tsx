"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { supabaseClient } from "@/lib/supabaseClient"
import type { Session } from "@supabase/supabase-js"

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: "BUYER" | "CREATOR" | "SUPER"
  avatar?: string
  verified: boolean
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  register: (userData: RegisterData) => Promise<void>
  isLoading: boolean
  switchRole: (role: "BUYER" | "CREATOR" | "SUPER") => void
}

interface RegisterData {
  firstName: string
  lastName: string
  email: string
  password: string
  userType: "user" | "creator"
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [session, setSession] = useState<Session | null>(null)

  // Handle session changes
  useEffect(() => {
    supabaseClient.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('Auth Provider - Session error:', error);
        setSession(null);
        setUser(null);
        setIsLoading(false);
        return;
      }

      // Defensive programming: ensure session is valid
      if (data.session && typeof data.session === 'object' && data.session.user) {
        console.log('Auth Provider - Session check:', { 
          hasSession: !!data.session, 
          userId: data.session?.user?.id,
          expiresAt: data.session?.expires_at 
        });
        setSession(data.session);
      } else {
        console.log('Auth Provider - Invalid session, clearing');
        setSession(null);
        setUser(null);
      }
      setIsLoading(false);
    })

    const { data: sub } = supabaseClient.auth.onAuthStateChange((event, s) => {
      console.log('Auth Provider - Auth state change:', { event, hasSession: !!s });
      
      // Defensive programming: validate session before setting
      if (s && typeof s === 'object' && s.user) {
        setSession(s);
      } else {
        console.log('Auth Provider - Invalid session in state change, clearing');
        setSession(null);
        setUser(null);
      }
    })

    return () => sub.subscription.unsubscribe()
  }, [])

  // Fetch user profile when session changes
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!session?.user) {
        setUser(null)
        return
      }

      try {
        // Get user profile from database
        const { data: profile, error } = await supabaseClient
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single()

        if (error) {
          console.error("Error fetching profile:", error)
          setUser(null)
        } else if (profile) {
          const authUser: User = {
            id: profile.id,
            email: profile.email,
            firstName: profile.first_name,
            lastName: profile.last_name,
            role: profile.role || "BUYER",
            avatar: profile.avatar_url,
            verified: true,
          }
          setUser(authUser)
        }
      } catch (error) {
        console.error("Error in fetchUserProfile:", error)
        setUser(null)
      }
    }

    fetchUserProfile()
  }, [session])

  const login = async (email: string, password: string) => {
    setIsLoading(true)
    try {
      const { error } = await supabaseClient.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        throw new Error(error.message)
      }

      // The session will be updated automatically via onAuthStateChange
    } catch (error: any) {
      throw new Error(error.message || "Login failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      await supabaseClient.auth.signOut()
      setUser(null)
    } catch (error) {
      console.error("Error during logout:", error)
    }
  }

  const register = async (userData: RegisterData) => {
    setIsLoading(true)
    try {
      const { error } = await supabaseClient.auth.signUp({
        email: userData.email,
        password: userData.password,
        options: {
          data: {
            first_name: userData.firstName,
            last_name: userData.lastName,
            user_type: userData.userType,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`
        }
      })

      if (error) {
        throw new Error(error.message)
      }

      // Registration successful - user will need to confirm email
    } catch (error: any) {
      throw new Error(error.message || "Registration failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const switchRole = async (role: "BUYER" | "CREATOR" | "SUPER") => {
    if (!user) return

    try {
      // Update role in database
      const { error } = await supabaseClient
        .from("profiles")
        .update({ role })
        .eq("id", user.id)

      if (error) {
        console.error("Error updating role:", error)
        return
      }

      // Update local user state
      setUser(prev => prev ? { ...prev, role } : null)
    } catch (error) {
      console.error("Error in switchRole:", error)
    }
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, register, isLoading, switchRole }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}