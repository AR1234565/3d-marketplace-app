// Client-side API utilities for Phase 1 features

export interface FetchOptions extends RequestInit {
  jsonBody?: unknown;
}

/**
 * Enhanced fetch utility that handles JSON serialization and error handling
 */
export async function fetchJSON<T = any>(
  url: string, 
  options: FetchOptions = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  
  // Handle JSON body serialization
  let body = options.body;
  if (options.jsonBody !== undefined) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    body = JSON.stringify(options.jsonBody);
  }
  
  // Include credentials for cookie-based auth
  const fetchOptions: RequestInit = {
    ...options,
    body,
    headers,
    credentials: "include",
  };

  try {
    const response = await fetch(url, fetchOptions);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Network error');
  }
}

/**
 * Check if user is signed in (client-side)
 * Note: This is a simplified check. For more reliable auth state,
 * use the useAuth hook from auth-provider in components.
 */
export function isSignedIn(): boolean {
  if (typeof window === 'undefined') return false;
  
  try {
    // Simple check for Supabase session cookie
    const cookies = document.cookie.split(';');
    const hasSession = cookies.some(cookie => 
      cookie.trim().startsWith('sb-') && 
      (cookie.includes('access_token') || cookie.includes('refresh_token'))
    );
    
    return hasSession;
  } catch (error) {
    console.warn('Error checking auth status:', error);
    return false;
  }
}

/**
 * Format date for display
 */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Format price for display
 */
export function formatPrice(priceCents?: number, currency = 'USD'): string {
  if (!priceCents) return 'Free';
  const price = priceCents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(price);
}
