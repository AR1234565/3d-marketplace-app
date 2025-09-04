"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Users,
  Package,
  Flag,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  Ban,
  Trash2,
  Edit,
} from "lucide-react"

// Mock data
const stats = [
  { title: "Total Users", value: "12,847", change: "+12%", icon: Users },
  { title: "Active Models", value: "3,456", change: "+8%", icon: Package },
  { title: "Pending Reports", value: "23", change: "-5%", icon: Flag },
  { title: "Revenue", value: "$45,678", change: "+15%", icon: TrendingUp },
]

const users = [
  {
    id: 1,
    name: "Alex Chen",
    email: "alex@example.com",
    role: "creator",
    status: "active",
    joinDate: "2024-01-15",
    totalSales: 89,
  },
  {
    id: 2,
    name: "Maya Rodriguez",
    email: "maya@example.com",
    role: "creator",
    status: "restricted",
    joinDate: "2024-01-10",
    totalSales: 156,
  },
  {
    id: 3,
    name: "John Doe",
    email: "john@example.com",
    role: "user",
    status: "active",
    joinDate: "2024-01-20",
    totalSales: 0,
  },
]

const models = [
  {
    id: 1,
    title: "Futuristic Spaceship",
    creator: "Alex Chen",
    price: 49.99,
    status: "approved",
    reports: 0,
    downloads: 234,
  },
  {
    id: 2,
    title: "Cyberpunk Character",
    creator: "Maya Rodriguez",
    price: 79.99,
    status: "pending",
    reports: 2,
    downloads: 445,
  },
  {
    id: 3,
    title: "Neon City Environment",
    creator: "David Kim",
    price: 129.99,
    status: "flagged",
    reports: 5,
    downloads: 178,
  },
]

const reports = [
  {
    id: 1,
    type: "Copyright Violation",
    modelTitle: "Neon City Environment",
    reporter: "Anonymous",
    date: "2024-01-25",
    status: "pending",
  },
  {
    id: 2,
    type: "Inappropriate Content",
    modelTitle: "Cyberpunk Character",
    reporter: "User123",
    date: "2024-01-24",
    status: "reviewing",
  },
]

export function SuperUserDashboard() {
  return (
    <div className="space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title} className="bg-card border-border">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-xs text-green-500">{stat.change} from last month</p>
                  </div>
                  <div className="h-12 w-12 bg-gradient-main rounded-lg flex items-center justify-center">
                    <Icon className="h-6 w-6 text-primary-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Management Tabs */}
      <Tabs defaultValue="users" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="users">Manage Users</TabsTrigger>
          <TabsTrigger value="models">Manage Models</TabsTrigger>
          <TabsTrigger value="reports">Reports & Flags</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>User Management</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {users.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                    <div className="flex items-center gap-4">
                      <Avatar>
                        <AvatarImage src={`/user-${user.id}.jpg`} />
                        <AvatarFallback>{user.name[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{user.name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={user.role === "creator" ? "default" : "secondary"}>{user.role}</Badge>
                          <Badge
                            variant={user.status === "active" ? "default" : "destructive"}
                            className={user.status === "active" ? "bg-green-500" : ""}
                          >
                            {user.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button variant="outline" size="sm">
                        <Ban className="h-4 w-4 mr-1" />
                        Restrict
                      </Button>
                      <Button variant="destructive" size="sm">
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="models" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Model Management</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {models.map((model) => (
                  <div key={model.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 bg-muted rounded-lg flex items-center justify-center">
                        <Package className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-semibold">{model.title}</p>
                        <p className="text-sm text-muted-foreground">by {model.creator}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge
                            variant={
                              model.status === "approved"
                                ? "default"
                                : model.status === "pending"
                                  ? "secondary"
                                  : "destructive"
                            }
                            className={model.status === "approved" ? "bg-green-500" : ""}
                          >
                            {model.status}
                          </Badge>
                          <span className="text-sm text-muted-foreground">${model.price}</span>
                          {model.reports > 0 && (
                            <Badge variant="destructive" className="text-xs">
                              {model.reports} reports
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      {model.status === "pending" && (
                        <>
                          <Button variant="default" size="sm" className="bg-green-500">
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button variant="destructive" size="sm">
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Reports & Moderation Queue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 bg-red-500/20 rounded-lg flex items-center justify-center">
                        <AlertTriangle className="h-6 w-6 text-red-500" />
                      </div>
                      <div>
                        <p className="font-semibold">{report.type}</p>
                        <p className="text-sm text-muted-foreground">Model: {report.modelTitle}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">Reported by {report.reporter}</span>
                          <span className="text-xs text-muted-foreground">•</span>
                          <span className="text-xs text-muted-foreground">{report.date}</span>
                          <Badge variant={report.status === "pending" ? "secondary" : "default"} className="text-xs">
                            {report.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        Review
                      </Button>
                      <Button variant="default" size="sm" className="bg-green-500">
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Resolve
                      </Button>
                      <Button variant="destructive" size="sm">
                        <Ban className="h-4 w-4 mr-1" />
                        Take Action
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
