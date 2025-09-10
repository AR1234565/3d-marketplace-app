"use client"

import Link from "next/link"
import {
  Search,
  User,
  ShoppingCart,
  LogOut,
  Settings,
  MessageCircle,
  DollarSign,
  Coins,
  CreditCard,
  LayoutDashboard,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/components/auth-provider"
import { useState } from "react"
import { testUsers } from "@/lib/test-users"

export function Navigation() {
  const [searchQuery, setSearchQuery] = useState("")
  const { user, logout } = useAuth()

  const currentTestUser = testUsers.find((u) => u.id === user?.id)

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between flex-row">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 group">
            <div className="h-8 w-8 rounded bg-gradient-main group-hover:scale-110 transition-transform duration-300"></div>
            <span className="text-xl font-bold text-foreground group-hover:text-primary transition-colors duration-300">
              TVS Cube
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-10">
            {[
              { href: "/", label: "Home" },
              { href: "/marketplace", label: "Marketplace" },
              { href: "/events", label: "Events" },
              { href: "/community", label: "Community" },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="
                  relative px-3 py-2 rounded-lg text-sm font-medium tracking-wide
                  text-muted-foreground transition-all duration-300
                  hover:text-primary hover:bg-white/5
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30
                  group
                "
              >
                <span>{label}</span>
                <span className="pointer-events-none absolute left-3 right-3 -bottom-0.5 h-0.5 origin-left scale-x-0 bg-gradient-main transition-transform duration-300 group-hover:scale-x-100" />
              </Link>
            ))}
          </nav>

          {/* Actions: Search + Cart + Avatar */}
          <div className="flex items-center gap-4">
            {/* Search Bar */}
            <div className="relative hidden lg:block group">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors duration-300 group-focus-within:text-primary" />
              <Input
                type="search"
                placeholder="Search 3D models..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="
                  w-80 md:w-96 pl-11 pr-4 rounded-full
                  bg-background/60 border-border/60 backdrop-blur
                  hover:border-primary/50
                  focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary
                  shadow-sm transition-all duration-300
                "
              />
            </div>

            {user && (
              <Button
                variant="ghost"
                size="icon"
                className="glow-hover md:hidden interactive-scale"
                asChild
              >
                <Link href="/messages">
                  <MessageCircle className="h-5 w-5" />
                </Link>
              </Button>
            )}

            {/* Cart + Avatar */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="glow-hover interactive-scale hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-primary/30"
                asChild
                aria-label="Cart"
              >
                <Link href="/cart">
                  <ShoppingCart className="h-5 w-5" />
                </Link>
              </Button>

              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="relative h-9 w-9 rounded-full hover:scale-105 transition-transform duration-300 hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-primary/30"
                      type="button"
                      aria-label="Account menu"
                    >
                      <Avatar className="h-9 w-9">
                        <AvatarImage
                          src={user.avatar || "/placeholder.svg"}
                          alt={user.firstName}
                        />
                        <AvatarFallback>
                          {user.firstName[0]}
                          {user.lastName[0]}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent
                    className="w-72 z-[100]"
                    align="end"
                    sideOffset={10}
                  >
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-xs leading-none text-muted-foreground">
                          {user.email}
                        </p>
                        {currentTestUser && (
                          <p className="text-xs leading-none text-primary capitalize">
                            {currentTestUser.role.replace("_", " ")}
                          </p>
                        )}
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />

                    {/* Money & Coins Section */}
                    <div className="px-3 py-3 bg-gradient-to-r from-green-50 to-yellow-50 dark:from-green-950/20 dark:to-yellow-950/20 rounded-md mx-2">
                      <h4 className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                        Account Balance
                      </h4>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <DollarSign className="mr-2 h-4 w-4 text-green-600" />
                            <span className="text-sm text-muted-foreground">
                              Money Earned:
                            </span>
                          </div>
                          <span className="font-semibold text-green-600 text-sm">
                            $
                            {currentTestUser?.role === "creator"
                              ? "2,847.50"
                              : currentTestUser?.role === "super_user"
                              ? "15,420.00"
                              : "0.00"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <Coins className="mr-2 h-4 w-4 text-yellow-600" />
                            <span className="text-sm text-muted-foreground">
                              TVS Coins:
                            </span>
                          </div>
                          <span className="font-semibold text-yellow-600 text-sm">
                            {currentTestUser?.role === "creator"
                              ? "1,250"
                              : currentTestUser?.role === "super_user"
                              ? "5,000"
                              : "340"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <DropdownMenuSeparator />

                    <DropdownMenuItem asChild>
                      <Link href="/dashboard">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        <span>Dashboard</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/messages">
                        <MessageCircle className="mr-2 h-4 w-4" />
                        <span>Messages</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/settings?tab=payments">
                        <CreditCard className="mr-2 h-4 w-4" />
                        <span>Payment Details</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/settings">
                        <Settings className="mr-2 h-4 w-4" />
                        <span>Settings</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={logout}>
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className="flex items-center gap-2">
                  <Link href="/auth/login">
                    <Button variant="ghost" className="hover:bg-white/5">
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/signup">
                    <Button className="bg-gradient-main text-primary-foreground glow-hover interactive-scale">
                      <User className="h-4 w-4 mr-2" />
                      Sign Up
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}

