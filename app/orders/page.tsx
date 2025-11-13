"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { formatDistanceToNow } from "date-fns"
import { Package, Download, CreditCard, CheckCircle, XCircle, Clock, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

interface OrderItem {
  id: string
  model_id: string
  quantity: number
  unit_price: number
  model: {
    id: string
    title: string
    thumbnail_url?: string
    owner: {
      display_name: string
    }
  }
}

interface Order {
  id: string
  status: string
  total_amount: number
  created_at: string
  updated_at: string
  order_items: OrderItem[]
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
      return <CheckCircle className="w-4 h-4 text-green-600" />
    case "failed":
      return <XCircle className="w-4 h-4 text-red-600" />
    case "processing":
      return <Clock className="w-4 h-4 text-yellow-600" />
    default:
      return <Package className="w-4 h-4" />
  }
}

export default function OrdersPage() {
  const { user } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadOrders()
    }
  }, [user])

  const loadOrders = async () => {
    try {
      setLoading(true)
      const response = await authedFetch("/api/orders")
      if (response.ok) {
        const data = await response.json()
        setOrders(data.orders || [])
      }
    } catch (error) {
      console.error("Error loading orders:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Order History</h1>
        <p className="text-muted-foreground">
          View all your past purchases and downloads
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No orders yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Start shopping to see your orders here
            </p>
            <Link href="/marketplace">
              <Button>Browse Marketplace</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <CardTitle className="text-lg">Order #{order.id.slice(-8).toUpperCase()}</CardTitle>
                      <Badge variant={getStatusColor(order.status)}>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(order.status)}
                          <span className="capitalize">{order.status}</span>
                        </div>
                      </Badge>
                    </div>
                    <CardDescription>
                      {formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Total</p>
                    <p className="text-2xl font-bold">${order.total_amount.toFixed(2)}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {order.order_items.map((item) => (
                    <div key={item.id} className="flex gap-3 p-3 border rounded-lg">
                      <Link
                        href={`/marketplace/product/${item.model.id}`}
                        className="flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-muted"
                      >
                        {item.model.thumbnail_url ? (
                          <img
                            src={item.model.thumbnail_url}
                            alt={item.model.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-2xl">
                            📦
                          </div>
                        )}
                      </Link>
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/marketplace/product/${item.model.id}`}
                          className="font-semibold hover:text-primary"
                        >
                          {item.model.title}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          by {item.model.owner.display_name}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm font-semibold">
                            ${(item.unit_price * item.quantity).toFixed(2)}
                          </span>
                          {item.quantity > 1 && (
                            <span className="text-xs text-muted-foreground">
                              × {item.quantity}
                            </span>
                          )}
                        </div>
                      </div>
                      {order.status === "completed" && (
                        <div>
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/orders/${order.id}`}>
                              <Download className="w-4 h-4 mr-2" />
                              Download
                            </Link>
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t flex justify-between items-center">
                  <Link href={`/orders/${order.id}`}>
                    <Button variant="ghost" size="sm">
                      View Details
                      <ChevronRight className="ml-2 w-4 h-4" />
                    </Button>
                  </Link>
                  {order.status === "completed" && (
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/orders/${order.id}`}>
                        <Download className="w-4 h-4 mr-2" />
                        Download All
                      </Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

