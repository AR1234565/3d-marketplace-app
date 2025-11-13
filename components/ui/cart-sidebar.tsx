"use client"

import { useState, useEffect } from "react"
import { X, Plus, Minus, ShoppingCart as CartIcon, Trash2, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { authedFetch } from "@/lib/authedFetch"
import { formatDistanceToNow } from "date-fns"
import Link from "next/link"

interface CartItem {
  id: string
  modelId: string
  title: string
  description?: string
  priceCents: number
  quantity: number
  thumbnailUrl?: string | null
  createdAt: string
}

interface CartSidebarProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CartSidebar({ open, onOpenChange }: CartSidebarProps) {
  const [cart, setCart] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(false)
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      loadCart()
    }
  }, [open])

  const loadCart = async () => {
    try {
      setLoading(true)
      const response = await authedFetch("/api/cart")
      if (response.ok) {
        const data = await response.json()
        setCart(data.items || [])
      }
    } catch (error) {
      console.error("Error loading cart:", error)
    } finally {
      setLoading(false)
    }
  }

  const updateQuantity = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return
    
    try {
      setUpdating(itemId)
      const response = await authedFetch(`/api/cart/${itemId}`, {
        method: "PUT",
        body: JSON.stringify({ quantity: newQuantity }),
      })
      
      if (response.ok) {
        await loadCart()
      }
    } catch (error) {
      console.error("Error updating quantity:", error)
    } finally {
      setUpdating(null)
    }
  }

  const removeItem = async (itemId: string) => {
    try {
      setUpdating(itemId)
      const response = await authedFetch(`/api/cart/${itemId}`, {
        method: "DELETE",
      })
      
      if (response.ok) {
        await loadCart()
      }
    } catch (error) {
      console.error("Error removing item:", error)
    } finally {
      setUpdating(null)
    }
  }

  const clearCart = async () => {
    try {
      const response = await authedFetch("/api/cart", {
        method: "DELETE",
      })
      
      if (response.ok) {
        setCart([])
      }
    } catch (error) {
      console.error("Error clearing cart:", error)
    }
  }

  const subtotal = cart.reduce((sum, item) => {
    if (!item.priceCents) return sum
    return sum + (item.priceCents / 100) * item.quantity
  }, 0)
  const tax = subtotal * 0.08 // 8% tax
  const total = subtotal + tax
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  if (!open) return null

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={() => onOpenChange(false)}
      />
      
      {/* Sidebar */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-background border-l shadow-xl z-50 flex flex-col animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <CartIcon className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Shopping Cart</h2>
            {itemCount > 0 && (
              <Badge variant="secondary">{itemCount} {itemCount === 1 ? 'item' : 'items'}</Badge>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-muted-foreground">Loading cart...</p>
          </div>
        ) : cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <CartIcon className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Your cart is empty</h3>
            <p className="text-muted-foreground mb-4">Start adding some amazing 3D models!</p>
            <Link href="/marketplace">
              <Button onClick={() => onOpenChange(false)}>
                Browse Marketplace
                <ExternalLink className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-4">
                {cart.map((item) => (
                  <div key={item.id} className="flex gap-4 p-3 border rounded-lg">
                    {/* Thumbnail */}
                    <Link
                      href={`/marketplace/product/${item.modelId}`}
                      onClick={() => onOpenChange(false)}
                      className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden bg-muted"
                    >
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title || 'Model'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl">
                          📦
                        </div>
                      )}
                    </Link>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/marketplace/product/${item.modelId}`}
                        onClick={() => onOpenChange(false)}
                        className="block"
                      >
                        <h3 className="font-semibold truncate hover:text-primary">
                          {item.title || 'Untitled Model'}
                        </h3>
                      </Link>
                      <p className="text-sm font-semibold mt-1">
                        ${((item.priceCents / 100) * item.quantity).toFixed(2)}
                      </p>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 mt-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          disabled={updating === item.id || item.quantity <= 1}
                        >
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="text-sm font-medium w-8 text-center">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={updating === item.id}
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 ml-auto"
                          onClick={() => removeItem(item.id)}
                          disabled={updating === item.id}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            {/* Footer */}
            <div className="border-t p-4 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tax (8%)</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={clearCart}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear Cart
                </Button>
                <Button className="flex-1" asChild>
                  <Link href="/checkout" onClick={() => onOpenChange(false)}>
                    Checkout
                  </Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}

