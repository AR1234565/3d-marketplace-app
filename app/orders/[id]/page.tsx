"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { formatDistanceToNow } from "date-fns"
import { ArrowLeft, Download, CheckCircle, XCircle, Clock, Package, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import Link from "next/link"

interface OrderItem {
  id: string
  model_id: string
  quantity: number
  unit_price: number
  model: {
    id: string
    title: string
    description?: string
    thumbnail_url?: string
    owner: {
      id: string
      display_name: string
    }
  }
}

interface Payment {
  id: string
  amount: number
  status: string
  stripe_payment_intent_id?: string
  created_at: string
}

interface Order {
  id: string
  status: string
  total_amount: number
  created_at: string
  updated_at: string
  order_items: OrderItem[]
  payments?: Payment[]
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "completed":
      return "default"
    case "pending":
      return "secondary"
    case "failed":
      return "destructive"
    case "processing":
      return "outline"
    default:
      return "secondary"
  }
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case "completed":
      return <CheckCircle className="w-5 h-5 text-green-600" />
    case "failed":
      return <XCircle className="w-5 h-5 text-red-600" />
    case "processing":
      return <Clock className="w-5 h-5 text-yellow-600" />
    default:
      return <Package className="w-5 h-5" />
  }
}

export default function OrderDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const orderId = params.id as string
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState<string | null>(null)

  useEffect(() => {
    if (user && orderId) {
      loadOrder()
    }
  }, [user, orderId])

  const loadOrder = async () => {
    try {
      setLoading(true)
      const response = await authedFetch(`/api/orders/${orderId}`)
      if (response.ok) {
        const data = await response.json()
        setOrder(data.order)
      }
    } catch (error) {
      console.error("Error loading order:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (item: OrderItem) => {
    try {
      setDownloading(item.id)
      // Download logic would be implemented here
      // For now, just show a message
      alert("Download link will be implemented when Stripe is connected")
    } catch (error) {
      console.error("Error downloading:", error)
    } finally {
      setDownloading(null)
    }
  }

  if (loading) {
    return (
      <div className="container max-w-6xl mx-auto py-8 px-4">
        <p className="text-muted-foreground">Loading order details...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container max-w-6xl mx-auto py-8 px-4">
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Order not found</h3>
            <p className="text-muted-foreground mb-4">The order you're looking for doesn't exist</p>
            <Button onClick={() => router.push("/orders")}>
              <ArrowLeft className="mr-2 w-4 h-4" />
              Back to Orders
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const subtotal = order.order_items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0)
  const tax = subtotal * 0.08 // 8% tax
  const total = order.total_amount

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-6">
        <Button variant="ghost" onClick={() => router.push("/orders")}>
          <ArrowLeft className="mr-2 w-4 h-4" />
          Back to Orders
        </Button>
      </div>

      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold">Order Details</h1>
          <Badge variant={getStatusColor(order.status)}>
            <div className="flex items-center gap-1">
              {getStatusIcon(order.status)}
              <span className="capitalize">{order.status}</span>
            </div>
          </Badge>
        </div>
        <p className="text-muted-foreground">
          Order #{order.id.slice(-8).toUpperCase()} • {formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Items */}
        <div className="lg:col-span-2 space-y-6">
          {/* Items */}
          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.order_items.map((item) => (
                <div key={item.id}>
                  <div className="flex gap-4 p-4 border rounded-lg">
                    {/* Thumbnail */}
                    <Link
                      href={`/marketplace/product/${item.model.id}`}
                      className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden bg-muted"
                    >
                      {item.model.thumbnail_url ? (
                        <img
                          src={item.model.thumbnail_url}
                          alt={item.model.title}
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
                        href={`/marketplace/product/${item.model.id}`}
                        className="font-semibold hover:text-primary block"
                      >
                        {item.model.title}
                      </Link>
                      <p className="text-sm text-muted-foreground mt-1">
                        by {item.model.owner.display_name}
                      </p>
                      {item.model.description && (
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                          {item.model.description}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-lg font-semibold">
                          ${(item.unit_price * item.quantity).toFixed(2)}
                        </span>
                        {item.quantity > 1 && (
                          <span className="text-sm text-muted-foreground">
                            (${item.unit_price.toFixed(2)} × {item.quantity})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    {order.status === "completed" && (
                      <div className="flex-shrink-0">
                        <Button
                          variant="outline"
                          onClick={() => handleDownload(item)}
                          disabled={downloading === item.id}
                        >
                          <Download className="mr-2 w-4 h-4" />
                          {downloading === item.id ? "Downloading..." : "Download"}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Payment Info */}
          {order.payments && order.payments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Payment Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {order.payments.map((payment) => (
                  <div key={payment.id} className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span>Payment {payment.status === "succeeded" ? "Completed" : payment.status}</span>
                    </div>
                    <span className="font-semibold">${payment.amount.toFixed(2)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Summary */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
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
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Order Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Order ID</p>
                <p className="text-sm font-mono">{order.id}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Ordered</p>
                <p className="text-sm">{new Date(order.created_at).toLocaleString()}</p>
              </div>
              {order.updated_at !== order.created_at && (
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Last Updated</p>
                  <p className="text-sm">{new Date(order.updated_at).toLocaleString()}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {order.status === "completed" && (
            <Button className="w-full" size="lg">
              <Download className="mr-2 w-5 h-5" />
              Download All Files
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

