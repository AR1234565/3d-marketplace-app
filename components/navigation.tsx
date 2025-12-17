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
  Package,
  Database,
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
import { useState, useRef, useEffect } from "react"
import { authedFetch } from "@/lib/authedFetch"
import { NotificationCenter } from "@/components/ui/notification-center"
import { CartSidebar } from "@/components/ui/cart-sidebar"

export function Navigation() {
  const [searchQuery, setSearchQuery] = useState("")
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { user, logout, isLoading } = useAuth()
  const [cartOpen, setCartOpen] = useState(false)
  const [cartItemCount, setCartItemCount] = useState(0)
  
  // Load cart count
  useEffect(() => {
    if (user) {
      loadCartCount()
    } else {
      setCartItemCount(0)
    }
  }, [user])
  
  const loadCartCount = async () => {
    try {
      const response = await authedFetch("/api/cart")
      if (response.ok) {
        const data = await response.json()
        const count = data.items?.reduce((sum: number, item: any) => sum + item.quantity, 0) || 0
        setCartItemCount(count)
      }
    } catch (error) {
      // Cart might be empty, that's okay
      setCartItemCount(0)
    }
  }
  
  // Display name state
  const [displayName, setDisplayName] = useState("")
  const [canChangeDisplayName, setCanChangeDisplayName] = useState(false)
  const [isEditingDisplayName, setIsEditingDisplayName] = useState(false)
  const [newDisplayName, setNewDisplayName] = useState("")
  const [isSavingDisplayName, setIsSavingDisplayName] = useState(false)
  const [displayNameError, setDisplayNameError] = useState("")

  // Safe display name computation
  const getDisplayName = (user: any) => {
    if (!user) return "?"
    
    // If we have firstName and lastName, use them
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`
    }
    
    // If we have a name field, use it
    if (user.name) {
      return user.name
    }
    
    // Fall back to email prefix
    if (user.email) {
      return user.email.split('@')[0]
    }
    
    return "?"
  }

  // Safe initials computation
  const getInitials = (user: any) => {
    if (!user) return "?"
    
    const displayName = getDisplayName(user)
    if (!displayName || displayName === "?") return "?"
    
    // Split on spaces and take first letters
    const words = displayName.trim().split(/\s+/)
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase()
    } else if (words.length === 1 && words[0].length > 0) {
      return words[0][0].toUpperCase()
    }
    
    return "?"
  }

  // Display name management functions
  const fetchDisplayNameInfo = async () => {
    try {
      const response = await authedFetch("/api/profile/display-name");
      if (response.ok) {
        const data = await response.json();
        setDisplayName(data.displayName || "");
        setCanChangeDisplayName(data.canChange);
      }
    } catch (error) {
      console.error("Failed to fetch display name info:", error);
    }
  };

  const handleEditDisplayName = () => {
    setNewDisplayName(displayName);
    setIsEditingDisplayName(true);
    setDisplayNameError("");
  };

  const handleCancelDisplayName = () => {
    setIsEditingDisplayName(false);
    setNewDisplayName("");
    setDisplayNameError("");
  };

  const handleSaveDisplayName = async () => {
    if (!newDisplayName.trim()) {
      setDisplayNameError("Display name cannot be empty");
      return;
    }

    if (newDisplayName.trim() === displayName) {
      setIsEditingDisplayName(false);
      return;
    }

    setIsSavingDisplayName(true);
    setDisplayNameError("");

    try {
      const response = await authedFetch("/api/profile/display-name", {
        method: "PUT",
        jsonBody: { displayName: newDisplayName.trim() },
      });

      if (response.ok) {
        const data = await response.json();
        setDisplayName(data.displayName);
        setCanChangeDisplayName(false);
        setIsEditingDisplayName(false);
        // Refresh the page to update user info
        window.location.reload();
      } else {
        const errorData = await response.json();
        setDisplayNameError(errorData.error || "Failed to update display name");
      }
    } catch (error) {
      setDisplayNameError("Failed to update display name");
    } finally {
      setIsSavingDisplayName(false);
    }
  };

  // Fetch display name info when user changes
  useEffect(() => {
    if (user) {
      fetchDisplayNameInfo();
    }
  }, [user]);

  // Avatar upload functionality
  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsUploadingAvatar(true)
    try {
      const formData = new FormData()
      formData.append('avatar', file)

      const response = await authedFetch('/api/profile/avatar', {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        // Refresh the page to update the avatar
        window.location.reload()
      } else {
        const error = await response.json()
        alert(`Failed to upload avatar: ${error.error}`)
      }
    } catch (error) {
      console.error('Avatar upload error:', error)
      alert('Failed to upload avatar')
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleAvatarClick = () => {
    fileInputRef.current?.click()
  }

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

            {user && !isLoading && (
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

            {/* Cart + Notifications + Avatar */}
            <div className="flex items-center gap-2">
              {user && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="glow-hover interactive-scale hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-primary/30 relative"
                    onClick={() => setCartOpen(true)}
                    aria-label="Cart"
                  >
                    <ShoppingCart className="h-5 w-5" />
                    {cartItemCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                        {cartItemCount > 9 ? '9+' : cartItemCount}
                      </span>
                    )}
                  </Button>
                </>
              )}

              {user && <NotificationCenter />}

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
                          alt={getDisplayName(user)}
                        />
                        <AvatarFallback>
                          {getInitials(user)}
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
                          {getDisplayName(user)}
                        </p>
                        <p className="text-xs leading-none text-muted-foreground">
                          {user.email || "No email"}
                        </p>
                        <p className="text-xs leading-none text-primary capitalize">
                          {user.role ? user.role.replace("_", " ") : "Unknown"}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />

                    {/* Display Name Section */}
                    <div className="px-3 py-2">
                      <div className="text-xs font-medium text-muted-foreground mb-2">Display Name</div>
                      {isEditingDisplayName ? (
                        <div className="space-y-2">
                          <Input
                            value={newDisplayName}
                            onChange={(e) => setNewDisplayName(e.target.value)}
                            placeholder="Enter display name"
                            maxLength={50}
                            className="h-8 text-xs"
                          />
                          {displayNameError && (
                            <p className="text-xs text-red-500">{displayNameError}</p>
                          )}
                          <div className="flex gap-1">
                            <Button
                              onClick={handleSaveDisplayName}
                              disabled={isSavingDisplayName}
                              size="sm"
                              className="h-6 px-2 text-xs"
                            >
                              {isSavingDisplayName ? "Saving..." : "Save"}
                            </Button>
                            <Button
                              onClick={handleCancelDisplayName}
                              variant="outline"
                              size="sm"
                              className="h-6 px-2 text-xs"
                              disabled={isSavingDisplayName}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm">
                              {displayName || "Not set"}
                            </span>
                            {canChangeDisplayName && (
                              <Button
                                onClick={handleEditDisplayName}
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                              >
                                <Settings className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                          {!canChangeDisplayName && displayName && (
                            <p className="text-xs text-muted-foreground">
                              Set during signup
                            </p>
                          )}
                          {canChangeDisplayName && (
                            <p className="text-xs text-amber-600 dark:text-amber-400">
                              You can set this once
                            </p>
                          )}
                        </div>
                      )}
                    </div>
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
                            {user.role === "CREATOR"
                              ? "2,847.50"
                              : user.role === "SUPER"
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
                            {user.role === "CREATOR"
                              ? "1,250"
                              : user.role === "SUPER"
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
                    {["CREATOR", "SUPER"].includes(user.role) && (
                      <DropdownMenuItem asChild>
                        <Link href="/my-models">
                          <Package className="mr-2 h-4 w-4" />
                          <span>My Models</span>
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                      <Link href="/messages">
                        <MessageCircle className="mr-2 h-4 w-4" />
                        <span>Messages</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/orders">
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        <span>My Orders</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/settings?tab=payments">
                        <CreditCard className="mr-2 h-4 w-4" />
                        <span>Payment Details</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/account/security">
                        <Settings className="mr-2 h-4 w-4" />
                        <span>Account & Security</span>
                      </Link>
                    </DropdownMenuItem>
                    {user.role === "FOUNDER" && (
                      <DropdownMenuItem asChild>
                        <Link href="/founder/data-management">
                          <Database className="mr-2 h-4 w-4 text-red-500" />
                          <span className="text-red-500 font-semibold">Data Management</span>
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={handleAvatarClick} disabled={isUploadingAvatar}>
                      <User className="mr-2 h-4 w-4" />
                      <span>{isUploadingAvatar ? 'Uploading...' : 'Change Avatar'}</span>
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
                  <Link href="/auth">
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
      
      {/* Hidden file input for avatar upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleAvatarUpload}
        className="hidden"
      />
      
      {/* Cart Sidebar */}
      {user && (
        <CartSidebar open={cartOpen} onOpenChange={setCartOpen} />
      )}
    </nav>
  )
}

