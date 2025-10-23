"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { supabaseClient } from "@/lib/supabaseClient"
import type { Session } from "@supabase/supabase-js"

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: "BUYER" | "CREATOR" | "SUPER" | "FOUNDER" | "SUPER_ADMIN" | "ADMIN" | "MODERATOR"
  avatar?: string
  verified: boolean
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  register: (userData: RegisterData) => Promise<void>
  isLoading: boolean
  switchRole: (role: "BUYER" | "CREATOR" | "SUPER" | "FOUNDER" | "SUPER_ADMIN" | "ADMIN" | "MODERATOR") => void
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
  const [isHydrated, setIsHydrated] = useState(false)

  // Handle hydration and session changes
  useEffect(() => {
    // Mark as hydrated to prevent hydration mismatches
    setIsHydrated(true);
    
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
        // Use the /api/me endpoint to get signed avatar URLs
        const response = await fetch('/api/me')
        const data = await response.json()

        if (response.ok && data.user) {
          const authUser: User = {
            id: data.user.id,
            email: data.user.email,
            firstName: data.user.first_name || '',
            lastName: data.user.last_name || '',
            role: data.role || "BUYER",
            avatar: data.user.avatar, // This is now a signed URL
            verified: true,
          }
          setUser(authUser)
        } else {
          console.error("Error fetching user profile:", data.error)
          setUser(null)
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

  const switchRole = async (role: "BUYER" | "CREATOR" | "SUPER" | "FOUNDER" | "SUPER_ADMIN" | "ADMIN" | "MODERATOR") => {
    if (!user) return

    // SECURITY: Only allow BUYER ↔ CREATOR switching for self-role changes
    // All admin roles must go through the proper invitation/voting system
    const allowedRoles = ["BUYER", "CREATOR"]
    const adminRoles = ["FOUNDER", "SUPER_ADMIN", "ADMIN", "MODERATOR"]
    
    if (adminRoles.includes(role)) {
      console.error("Security violation: Users cannot self-promote to admin roles")
      console.error("Admin roles must be assigned through the invitation/voting system")
      return
    }

    if (!allowedRoles.includes(role)) {
      console.error("Invalid role for self-switching:", role)
      return
    }

    // Additional security: Check if user is trying to switch to a role they already have
    if (user.role === role) {
      console.log("User already has this role:", role)
      return
    }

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
      console.log(`Role switched from ${user.role} to ${role}`)
    } catch (error) {
      console.error("Error in switchRole:", error)
    }
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, register, isLoading, switchRole }}>
      {isHydrated ? children : null}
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