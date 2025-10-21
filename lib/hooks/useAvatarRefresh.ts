// lib/hooks/useAvatarRefresh.ts
import { useState, useEffect, useCallback } from 'react';

interface AvatarRefreshOptions {
  refreshInterval?: number; // in milliseconds, default 50 minutes
  onRefresh?: (newUrl: string) => void;
}

export function useAvatarRefresh(
  avatarUrl: string | null | undefined,
  options: AvatarRefreshOptions = {}
) {
  const { refreshInterval = 50 * 60 * 1000, onRefresh } = options; // 50 minutes default
  const [currentUrl, setCurrentUrl] = useState(avatarUrl);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshAvatar = useCallback(async () => {
    if (!avatarUrl || isRefreshing) return;

    setIsRefreshing(true);
    try {
      // Refresh user profile to get new signed URL
      const response = await fetch('/api/me');
      const data = await response.json();
      
      if (response.ok && data.user?.avatar) {
        setCurrentUrl(data.user.avatar);
        onRefresh?.(data.user.avatar);
      }
    } catch (error) {
      console.warn('Failed to refresh avatar URL:', error);
    } finally {
      setIsRefreshing(false);
    }
  }, [avatarUrl, isRefreshing, onRefresh]);

  // Set up automatic refresh
  useEffect(() => {
    if (!avatarUrl) return;

    setCurrentUrl(avatarUrl);
    
    const interval = setInterval(refreshAvatar, refreshInterval);
    
    return () => clearInterval(interval);
  }, [avatarUrl, refreshInterval, refreshAvatar]);

  // Handle image load errors by refreshing
  const handleImageError = useCallback(() => {
    console.log('Avatar image failed to load, attempting refresh...');
    refreshAvatar();
  }, [refreshAvatar]);

  return {
    avatarUrl: currentUrl,
    isRefreshing,
    refreshAvatar,
    handleImageError
  };
}
