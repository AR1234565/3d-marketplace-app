# Enterprise Download Tracking System

## Overview

The 3D Marketplace now includes a comprehensive, enterprise-grade download tracking system that provides detailed analytics, security controls, and scalable architecture.

## 🏗️ Architecture

### Database Schema

#### `model_downloads` Table
```sql
CREATE TABLE public.model_downloads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  download_type TEXT NOT NULL DEFAULT 'full' CHECK (download_type IN ('full', 'preview', 'thumbnail')),
  file_type TEXT NOT NULL DEFAULT 'original' CHECK (file_type IN ('original', 'optimized', 'thumbnail')),
  ip_address INET,
  user_agent TEXT,
  referrer TEXT,
  access_reason TEXT,
  file_size_mb NUMERIC,
  file_format TEXT,
  downloaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### Automatic Download Counting
- **Trigger**: Automatically updates `models.downloads` count when new downloads are recorded
- **Real-time**: Counts are updated immediately upon download
- **Accurate**: Only counts 'full' downloads in the main counter

### API Endpoints

#### 1. Download Tracking API
**Endpoint**: `POST /api/models/[id]/download`

**Features**:
- ✅ Comprehensive download tracking
- ✅ Access control validation
- ✅ Signed URL generation
- ✅ Analytics data collection
- ✅ Security validation

**Parameters**:
- `fileId` (optional): Specific file to download
- `type`: Download type (`full`, `preview`, `thumbnail`)
- `fileType`: File type (`original`, `optimized`, `thumbnail`)

**Response**:
```json
{
  "success": true,
  "download_url": "https://...",
  "expires_at": "2024-01-01T12:00:00Z",
  "file_info": {
    "name": "model_original.glb",
    "size_mb": 15.2,
    "format": "glb",
    "type": "original"
  },
  "analytics": {
    "download_id": "tracked",
    "access_reason": "public_model",
    "tracked_at": "2024-01-01T12:00:00Z"
  }
}
```

#### 2. Analytics API
**Endpoint**: `GET /api/models/[id]/analytics`

**Features**:
- ✅ Owner/Super user access only
- ✅ Configurable timeframes (7d, 30d, 90d, 1y, all)
- ✅ Multiple granularities (hour, day, week, month)
- ✅ Comprehensive breakdowns
- ✅ Time series data

**Parameters**:
- `timeframe`: Time period (`7d`, `30d`, `90d`, `1y`, `all`)
- `granularity`: Data granularity (`hour`, `day`, `week`, `month`)
- `details`: Include detailed info (`true`/`false`)

#### 3. Admin Analytics API
**Endpoint**: `GET /api/admin/analytics`

**Features**:
- ✅ Super user access only
- ✅ Platform-wide insights
- ✅ Top performers analysis
- ✅ User and model statistics
- ✅ Revenue tracking

## 🔒 Security Features

### Row Level Security (RLS)
- **Public Access**: Users can view download stats for LIVE models only
- **Private Access**: Users can only view their own download history
- **Insert Control**: Only authenticated users can track downloads
- **No Updates/Deletes**: Download records are immutable

### Access Control
- **Public Models**: Anyone can download
- **Private Models**: Owner and super users only
- **Preview Access**: Limited preview downloads for public models
- **Super User Override**: Super users can access any model

### Data Protection
- **IP Address Tracking**: For analytics and security
- **User Agent Logging**: For device/browser analytics
- **Referrer Tracking**: For traffic source analysis
- **Secure URLs**: Time-limited signed URLs

## 📊 Analytics Capabilities

### Model-Level Analytics
- **Download Counts**: Total, by type, by file format
- **User Demographics**: Authenticated vs anonymous
- **Access Patterns**: Public vs private access
- **Time Series**: Download trends over time
- **Recent Activity**: Latest download events

### Platform-Level Analytics (Admin)
- **Top Models**: Most downloaded models
- **Top Creators**: Most active creators
- **User Growth**: New users and creators
- **Revenue Tracking**: Total earnings and sales
- **Performance Metrics**: Platform-wide statistics

### Real-Time Features
- **Live Counts**: Download counts update immediately
- **Recent Activity**: Real-time download tracking
- **Performance Monitoring**: System health metrics

## 🚀 Frontend Integration

### Download Components

#### `DownloadButton`
```tsx
import { DownloadButton } from '@/components/DownloadButton';

<DownloadButton
  modelId="model-id"
  modelTitle="Model Name"
  options={{ downloadType: 'full', fileType: 'original' }}
  className="w-full"
/>
```

#### Specialized Buttons
- `PreviewDownloadButton`: For preview downloads
- `ThumbnailDownloadButton`: For thumbnail downloads
- `FullDownloadButton`: For complete model downloads

### Analytics Dashboard

#### `AnalyticsDashboard`
```tsx
import { AnalyticsDashboard } from '@/components/AnalyticsDashboard';

<AnalyticsDashboard 
  modelId="model-id" 
  modelTitle="Model Name" 
/>
```

**Features**:
- ✅ Interactive timeframes
- ✅ Multiple chart types
- ✅ Detailed breakdowns
- ✅ Recent activity feed
- ✅ Export capabilities

### Utility Functions

#### `downloadTracker.ts`
```typescript
import { downloadModel, getModelAnalytics } from '@/lib/downloadTracker';

// Track and download
await downloadModel(modelId, { downloadType: 'full' });

// Get analytics
const analytics = await getModelAnalytics(modelId, { timeframe: '30d' });
```

## 🔧 Configuration

### Environment Variables
```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Database Setup
1. Run `db/sql/incremental_downloads.sql` to create tables
2. Run `db/sql/fix_rls_security.sql` to enable security
3. Verify RLS policies are active

### API Configuration
- **Signed URL TTL**: 1 hour for full downloads, 5 minutes for previews
- **Rate Limiting**: Built into Supabase
- **Caching**: Response caching for analytics data

## 📈 Performance Considerations

### Scalability
- **Indexed Queries**: Optimized database indexes
- **Efficient Aggregations**: Fast analytics queries
- **Pagination**: Large dataset handling
- **Caching**: Response caching for frequently accessed data

### Monitoring
- **Error Tracking**: Comprehensive error logging
- **Performance Metrics**: Query performance monitoring
- **Usage Analytics**: System usage tracking
- **Health Checks**: System health monitoring

## 🛠️ Maintenance

### Database Maintenance
- **Regular Cleanup**: Old download records (configurable retention)
- **Index Optimization**: Regular index maintenance
- **Performance Tuning**: Query optimization
- **Backup Strategy**: Regular data backups

### Security Updates
- **RLS Policy Reviews**: Regular security audits
- **Access Control Updates**: Role-based access updates
- **Vulnerability Scanning**: Regular security scans
- **Compliance Monitoring**: Data protection compliance

## 📋 Usage Examples

### Basic Download Tracking
```typescript
// Simple download
await downloadModel('model-id');

// Preview download
await downloadModel('model-id', { 
  downloadType: 'preview', 
  fileType: 'optimized' 
});
```

### Analytics Integration
```typescript
// Get 30-day analytics
const analytics = await getModelAnalytics('model-id', {
  timeframe: '30d',
  granularity: 'day'
});

// Display download count
console.log(`Total downloads: ${analytics.summary.total_downloads}`);
```

### Admin Analytics
```typescript
// Platform-wide insights (Super users only)
const platformAnalytics = await fetch('/api/admin/analytics?timeframe=30d');
const data = await platformAnalytics.json();
```

## 🎯 Enterprise Features

### Compliance
- **GDPR Compliance**: Data protection and privacy
- **Audit Trails**: Complete download history
- **Data Retention**: Configurable retention policies
- **Access Logging**: Comprehensive access logs

### Integration
- **API-First Design**: Easy third-party integration
- **Webhook Support**: Real-time notifications
- **Export Capabilities**: Data export functionality
- **Custom Analytics**: Extensible analytics framework

### Monitoring
- **Real-Time Dashboards**: Live system monitoring
- **Alert Systems**: Automated alerting
- **Performance Tracking**: System performance metrics
- **Usage Analytics**: Platform usage insights

---

## 🚨 Security Notice

This system includes comprehensive security measures:
- ✅ Row Level Security (RLS) enabled
- ✅ Access control validation
- ✅ Secure URL generation
- ✅ Data protection compliance
- ✅ Audit trail logging

**Always ensure RLS policies are properly configured and regularly audited.**
