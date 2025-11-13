"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { ShoppingCart, CreditCard, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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

export default function CheckoutPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [cart, setCart] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    if (!user) {
      router.push("/auth")
      return
    }
    loadCart()
  }, [user, router])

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

  const handleCheckout = async () => {
    if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
      alert("Stripe is not configured yet. Please contact support for manual checkout.")
      return
    }

    try {
      setProcessing(true)
      const response = await authedFetch("/api/checkout", {
        method: "POST",
        body: JSON.stringify({}),
      })

      if (response.ok) {
        const data = await response.json()
        if (data.checkoutUrl) {
          // Redirect to Stripe Checkout
          window.location.href = data.checkoutUrl
        }
      }
    } catch (error) {
      console.error("Error initiating checkout:", error)
      alert("There was an error processing your checkout. Please try again.")
    } finally {
      setProcessing(false)
    }
  }

  const subtotal = cart.reduce((sum, item) => {
    if (!item.priceCents) return sum
    return sum + (item.priceCents / 100) * item.quantity
  }, 0)
  const tax = subtotal * 0.08
  const total = subtotal + tax

  if (loading) {
    return (
      <div className="container max-w-6xl mx-auto py-8 px-4">
        <p className="text-muted-foreground">Loading cart...</p>
      </div>
    )
  }

  if (cart.length === 0) {
    return (
      <div className="container max-w-6xl mx-auto py-8 px-4">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ShoppingCart className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Your cart is empty</h3>
            <p className="text-muted-foreground text-center mb-4">
              Start shopping to checkout
            </p>
            <Link href="/marketplace">
              <Button>Browse Marketplace</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>

      {/* Stripe Not Configured Alert */}
      {!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY && (
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Stripe Not Configured</AlertTitle>
          <AlertDescription>
            Payment processing is not yet available. Please contact support for manual checkout assistance.
            See the <Link href="/docs/STRIPE_SETUP_GUIDE" className="underline">Stripe Setup Guide</Link> for more information.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Review Your Order</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-4 p-3 border rounded-lg">
                  <Link
                    href={`/marketplace/product/${item.modelId}`}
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

                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/marketplace/product/${item.modelId}`}
                      className="font-semibold hover:text-primary block"
                    >
                      {item.title || 'Untitled Model'}
                    </Link>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-sm font-semibold">
                        ${((item.priceCents / 100) * item.quantity).toFixed(2)}
                      </span>
                      {item.quantity > 1 && (
                        <span className="text-xs text-muted-foreground">
                          × {item.quantity}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Summary */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                <CardTitle>Payment Summary</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax (8%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="border-t pt-3">
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Button
            className="w-full"
            size="lg"
            onClick={handleCheckout}
            disabled={processing || !process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY}
          >
            {processing ? "Processing..." : "Proceed to Payment"}
          </Button>

          <Card>
            <CardContent className="pt-6">
              <CardDescription className="text-center">
                🔒 Secure payment powered by Stripe
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

