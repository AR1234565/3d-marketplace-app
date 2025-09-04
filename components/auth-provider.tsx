"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { testUsers } from "@/lib/test-users"

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: "user" | "creator" | "super_user"
  avatar?: string
  verified: boolean
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  register: (userData: RegisterData) => Promise<void>
  isLoading: boolean
  switchRole: (role: "user" | "creator" | "super_user") => void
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

  useEffect(() => {
    // Check for existing session
    const savedUser = localStorage.getItem("tvs-cube-user")
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    } else {
      const defaultUser = testUsers[1] // Maya Rodriguez (creator)
      const authUser: User = {
        id: defaultUser.id,
        email: defaultUser.email,
        firstName: defaultUser.name.split(" ")[0],
        lastName: defaultUser.name.split(" ")[1],
        role: defaultUser.role,
        avatar: defaultUser.avatar,
        verified: true,
      }
      setUser(authUser)
      localStorage.setItem("tvs-cube-user", JSON.stringify(authUser))
    }
    setIsLoading(false)
  }, [])

  const login = async (email: string, password: string) => {
    setIsLoading(true)
    const testUser = testUsers.find((u) => u.email === email)

    setTimeout(() => {
      if (testUser) {
        const authUser: User = {
          id: testUser.id,
          email: testUser.email,
          firstName: testUser.name.split(" ")[0],
          lastName: testUser.name.split(" ")[1],
          role: testUser.role,
          avatar: testUser.avatar,
          verified: true,
        }
        setUser(authUser)
        localStorage.setItem("tvs-cube-user", JSON.stringify(authUser))
      }
      setIsLoading(false)
    }, 1000)
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("tvs-cube-user")
  }

  const register = async (userData: RegisterData) => {
    setIsLoading(true)
    // Mock registration - in real app, this would call your API
    setTimeout(() => {
      const newUser: User = {
        id: "new-user",
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.userType,
        verified: false,
      }
      setUser(newUser)
      localStorage.setItem("tvs-cube-user", JSON.stringify(newUser))
      setIsLoading(false)
    }, 1000)
  }

  const switchRole = (role: "user" | "creator" | "super_user") => {
    if (user) {
      const testUser = testUsers.find((u) => u.role === role)
      if (testUser) {
        const updatedUser: User = {
          id: testUser.id,
          email: testUser.email,
          firstName: testUser.name.split(" ")[0],
          lastName: testUser.name.split(" ")[1],
          role: testUser.role,
          avatar: testUser.avatar,
          verified: true,
        }
        setUser(updatedUser)
        localStorage.setItem("tvs-cube-user", JSON.stringify(updatedUser))
      }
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
