// Enterprise download tracking utilities
import { authedFetch } from "./authedFetch";
import { createLogger } from "./logger";

const log = createLogger("downloadTracker");

export interface DownloadOptions {
  fileId?: string;
  downloadType?: 'full' | 'preview' | 'thumbnail';
  fileType?: 'original' | 'optimized' | 'thumbnail';
}

export interface DownloadResponse {
  success: boolean;
  download_url: string;
  expires_at: string;
  file_info: {
    name: string;
    size_mb: number | null;
    format: string | null;
    type: string;
  };
  analytics: {
    download_id: string;
    access_reason: string;
    tracked_at: string;
  };
}

export interface AnalyticsData {
  model_info: {
    id: string;
    title: string;
    status: string;
  };
  timeframe: {
    period: string;
    start_date: string;
    end_date: string;
    granularity: string;
  };
  summary: {
    total_downloads: number;
    full_downloads: number;
    preview_downloads: number;
    thumbnail_downloads: number;
    authenticated_downloads: number;
    anonymous_downloads: number;
    unique_downloaders: number;
  };
  breakdown: {
    by_type: {
      original: number;
      optimized: number;
      thumbnail: number;
    };
    by_access_reason: {
      public_model: number;
      owner: number;
      super_user: number;
      preview_access: number;
    };
  };
  time_series: Array<{
    date: string;
    downloads: number;
  }>;
  recent_activity: Array<{
    downloaded_at: string;
    download_type: string;
    file_type: string;
    access_reason: string;
    is_authenticated: boolean;
    ip_address?: string | null;
    user_agent?: string | null;
    referrer?: string | null;
  }>;
}

/**
 * Track and initiate a model download with comprehensive analytics
 */
export async function trackDownload(
  modelId: string, 
  options: DownloadOptions = {}
): Promise<DownloadResponse> {
  try {
    const params = new URLSearchParams();
    
    if (options.fileId) params.append('fileId', options.fileId);
    if (options.downloadType) params.append('type', options.downloadType);
    if (options.fileType) params.append('fileType', options.fileType);

    const url = `/api/models/${modelId}/download?${params.toString()}`;
    
    const response = await authedFetch(url, {
      method: 'POST',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Download failed');
    }

    return await response.json();
  } catch (error) {
    log.error("track_download_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    throw error;
  }
}

/**
 * Initiate download and automatically open the download URL
 */
export async function downloadModel(
  modelId: string, 
  options: DownloadOptions = {}
): Promise<void> {
  try {
    const downloadData = await trackDownload(modelId, options);
    
    // Create a temporary link and trigger download
    const link = document.createElement('a');
    link.href = downloadData.download_url;
    link.download = downloadData.file_info.name;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    
    // Add to DOM, click, and remove
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    log.error("download_open_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    throw error;
  }
}

/**
 * Get comprehensive analytics for a model
 */
export async function getModelAnalytics(
  modelId: string,
  options: {
    timeframe?: '7d' | '30d' | '90d' | '1y' | 'all';
    granularity?: 'hour' | 'day' | 'week' | 'month';
    includeDetails?: boolean;
  } = {}
): Promise<AnalyticsData> {
  try {
    const params = new URLSearchParams();
    
    if (options.timeframe) params.append('timeframe', options.timeframe);
    if (options.granularity) params.append('granularity', options.granularity);
    if (options.includeDetails) params.append('details', 'true');

    const url = `/api/models/${modelId}/analytics?${params.toString()}`;
    
    const response = await authedFetch(url, {
      method: 'GET',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Analytics fetch failed');
    }

    const data = await response.json();
    return data.analytics;
  } catch (error) {
    log.error("analytics_fetch_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    throw error;
  }
}

/**
 * Legacy download function for backward compatibility
 */
export async function legacyDownload(modelId: string, fileId?: string): Promise<void> {
  try {
    const params = fileId ? `?fileId=${fileId}` : '';
    const url = `/api/download/${modelId}${params}`;
    
    // Open in new tab for legacy behavior
    window.open(url, '_blank');
  } catch (error) {
    log.error("legacy_download_failed", {
      err: error instanceof Error ? error.message : "unknown",
    });
    throw error;
  }
}

/**
 * Utility to format file size for display
 */
export function formatFileSize(sizeMb: number | null): string {
  if (!sizeMb) return 'Unknown size';
  
  if (sizeMb < 1) {
    return `${Math.round(sizeMb * 1024)} KB`;
  } else if (sizeMb < 1024) {
    return `${Math.round(sizeMb * 10) / 10} MB`;
  } else {
    return `${Math.round(sizeMb / 1024 * 10) / 10} GB`;
  }
}

/**
 * Utility to format download count for display
 */
export function formatDownloadCount(count: number): string {
  if (count < 1000) {
    return count.toString();
  } else if (count < 1000000) {
    return `${Math.round(count / 1000 * 10) / 10}K`;
  } else {
    return `${Math.round(count / 1000000 * 10) / 10}M`;
  }
}
