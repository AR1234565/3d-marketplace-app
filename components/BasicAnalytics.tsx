"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";

// Mock data for now - replace with real API calls later
const mockAnalyticsData = {
  dailyViews: [
    { date: "2024-01-01", views: 120 },
    { date: "2024-01-02", views: 150 },
    { date: "2024-01-03", views: 180 },
    { date: "2024-01-04", views: 200 },
    { date: "2024-01-05", views: 160 },
    { date: "2024-01-06", views: 220 },
    { date: "2024-01-07", views: 190 },
  ],
  dailyDownloads: [
    { date: "2024-01-01", downloads: 45 },
    { date: "2024-01-02", downloads: 52 },
    { date: "2024-01-03", downloads: 68 },
    { date: "2024-01-04", downloads: 75 },
    { date: "2024-01-05", downloads: 58 },
    { date: "2024-01-06", downloads: 82 },
    { date: "2024-01-07", downloads: 71 },
  ],
  summary: {
    totalViews: 1220,
    totalDownloads: 451,
    totalFavorites: 89,
    totalComments: 156,
  }
};

export function BasicAnalytics() {
  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Views</p>
                <p className="text-2xl font-bold">{mockAnalyticsData.summary.totalViews.toLocaleString()}</p>
              </div>
              <div className="h-8 w-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <span className="text-white text-sm">👁</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Downloads</p>
                <p className="text-2xl font-bold">{mockAnalyticsData.summary.totalDownloads.toLocaleString()}</p>
              </div>
              <div className="h-8 w-8 bg-green-500 rounded-lg flex items-center justify-center">
                <span className="text-white text-sm">⬇</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Favorites</p>
                <p className="text-2xl font-bold">{mockAnalyticsData.summary.totalFavorites.toLocaleString()}</p>
              </div>
              <div className="h-8 w-8 bg-red-500 rounded-lg flex items-center justify-center">
                <span className="text-white text-sm">❤</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Comments</p>
                <p className="text-2xl font-bold">{mockAnalyticsData.summary.totalComments.toLocaleString()}</p>
              </div>
              <div className="h-8 w-8 bg-purple-500 rounded-lg flex items-center justify-center">
                <span className="text-white text-sm">💬</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Views Chart */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Daily Views (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={mockAnalyticsData.dailyViews}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                />
                <YAxis />
                <Tooltip 
                  labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  formatter={(value) => [value, 'Views']}
                />
                <Bar dataKey="views" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Downloads Chart */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Daily Downloads (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={mockAnalyticsData.dailyDownloads}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                />
                <YAxis />
                <Tooltip 
                  labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  formatter={(value) => [value, 'Downloads']}
                />
                <Line type="monotone" dataKey="downloads" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Note about real data */}
      <Card className="bg-muted border-border">
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground text-center">
            📊 <strong>Note:</strong> This shows mock data. Connect to real analytics endpoints to display actual metrics from your model_views and model_downloads tables.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
