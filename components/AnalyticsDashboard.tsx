import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Download, 
  Users, 
  Eye, 
  TrendingUp, 
  Calendar,
  FileText,
  Globe,
  Shield,
  Clock,
  BarChart3
} from 'lucide-react';
import { getModelAnalytics, AnalyticsData, formatDownloadCount } from '@/lib/downloadTracker';

interface AnalyticsDashboardProps {
  modelId: string;
  modelTitle: string;
}

export function AnalyticsDashboard({ modelId, modelTitle }: AnalyticsDashboardProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d' | '1y' | 'all'>('30d');
  const [granularity, setGranularity] = useState<'hour' | 'day' | 'week' | 'month'>('day');

  useEffect(() => {
    fetchAnalytics();
  }, [timeframe, granularity]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getModelAnalytics(modelId, { timeframe, granularity });
      setAnalytics(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading analytics...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-red-500">
            <p>Error loading analytics: {error}</p>
            <Button onClick={fetchAnalytics} className="mt-4" variant="outline">
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
          <p className="text-muted-foreground">{modelTitle}</p>
        </div>
        <div className="flex gap-2">
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value as any)}
            className="px-3 py-2 border rounded-md"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
            <option value="all">All time</option>
          </select>
          <select
            value={granularity}
            onChange={(e) => setGranularity(e.target.value as any)}
            className="px-3 py-2 border rounded-md"
          >
            <option value="hour">Hourly</option>
            <option value="day">Daily</option>
            <option value="week">Weekly</option>
            <option value="month">Monthly</option>
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Download className="h-8 w-8 text-blue-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Total Downloads</p>
                <p className="text-2xl font-bold">{formatDownloadCount(analytics.summary.total_downloads)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-green-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Unique Downloaders</p>
                <p className="text-2xl font-bold">{formatDownloadCount(analytics.summary.unique_downloaders)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Shield className="h-8 w-8 text-purple-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Authenticated</p>
                <p className="text-2xl font-bold">{formatDownloadCount(analytics.summary.authenticated_downloads)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Globe className="h-8 w-8 text-orange-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">Anonymous</p>
                <p className="text-2xl font-bold">{formatDownloadCount(analytics.summary.anonymous_downloads)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="breakdown">Breakdown</TabsTrigger>
          <TabsTrigger value="activity">Recent Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Download Types */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Download Types
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Full Downloads</span>
                  <Badge variant="default">{analytics.summary.full_downloads}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Preview Downloads</span>
                  <Badge variant="secondary">{analytics.summary.preview_downloads}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Thumbnail Downloads</span>
                  <Badge variant="outline">{analytics.summary.thumbnail_downloads}</Badge>
                </div>
              </CardContent>
            </Card>

            {/* File Types */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2" />
                  File Types
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Original Files</span>
                  <Badge variant="default">{analytics.breakdown.by_type.original}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Optimized Files</span>
                  <Badge variant="secondary">{analytics.breakdown.by_type.optimized}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Thumbnails</span>
                  <Badge variant="outline">{analytics.breakdown.by_type.thumbnail}</Badge>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Time Series Chart Placeholder */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 mr-2" />
                Download Trends
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Chart visualization would go here</p>
                  <p className="text-sm">Data points: {analytics.time_series.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="breakdown" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Access Reasons */}
            <Card>
              <CardHeader>
                <CardTitle>Access Reasons</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Public Model</span>
                  <Badge variant="default">{analytics.breakdown.by_access_reason.public_model}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Owner Access</span>
                  <Badge variant="secondary">{analytics.breakdown.by_access_reason.owner}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Super User</span>
                  <Badge variant="destructive">{analytics.breakdown.by_access_reason.super_user}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Preview Access</span>
                  <Badge variant="outline">{analytics.breakdown.by_access_reason.preview_access}</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Timeframe Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="h-5 w-5 mr-2" />
                  Timeframe
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Period</span>
                  <span className="font-medium">{analytics.timeframe.period}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Granularity</span>
                  <span className="font-medium">{analytics.timeframe.granularity}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Start Date</span>
                  <span className="font-medium text-xs">
                    {new Date(analytics.timeframe.start_date).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">End Date</span>
                  <span className="font-medium text-xs">
                    {new Date(analytics.timeframe.end_date).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="h-5 w-5 mr-2" />
                Recent Download Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.recent_activity.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No recent activity</p>
                ) : (
                  analytics.recent_activity.map((activity, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Download className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">
                            {activity.download_type} - {activity.file_type}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(activity.downloaded_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={activity.is_authenticated ? "default" : "secondary"}>
                          {activity.is_authenticated ? "Authenticated" : "Anonymous"}
                        </Badge>
                        <Badge variant="outline">{activity.access_reason}</Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
