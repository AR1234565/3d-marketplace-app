/**
 * Performance monitoring and error tracking utilities
 */

import { createLogger } from "@/lib/logger";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const log = createLogger("monitoring");

interface PerformanceMetric {
  endpoint: string;
  method: string;
  duration: number;
  statusCode: number;
  timestamp: string;
}

interface ErrorLog {
  endpoint: string;
  method: string;
  error: string;
  stack?: string;
  userId?: string;
  timestamp: string;
}

// In-memory storage (consider using external service in production)
const performanceMetrics: PerformanceMetric[] = [];
const errorLogs: ErrorLog[] = [];

const MAX_METRICS = 1000;
const MAX_ERRORS = 500;

/**
 * Track API performance
 */
export function trackPerformance(
  endpoint: string,
  method: string,
  duration: number,
  statusCode: number
) {
  const metric: PerformanceMetric = {
    endpoint,
    method,
    duration,
    statusCode,
    timestamp: new Date().toISOString(),
  };

  performanceMetrics.push(metric);

  // Keep only recent metrics
  if (performanceMetrics.length > MAX_METRICS) {
    performanceMetrics.shift();
  }

  // Log slow queries (> 1 second)
  if (duration > 1000) {
    log.warn("slow_api", { method, endpoint, durationMs: duration });
  }

  // Best-effort persistence: survives restarts/deploys, unlike the in-memory array
  // above (kept for cheap "last N" reads). Never blocks or throws on failure.
  supabaseAdmin
    .from("performance_metrics")
    .insert({ endpoint, method, duration_ms: duration, status_code: statusCode })
    .then(({ error }) => {
      if (error) log.warn("performance_persist_failed", { err: error.message });
    });
}

/**
 * Track errors
 */
export function trackError(
  endpoint: string,
  method: string,
  error: Error | string,
  userId?: string
) {
  const errorLog: ErrorLog = {
    endpoint,
    method,
    error: error instanceof Error ? error.message : error,
    stack: error instanceof Error ? error.stack : undefined,
    userId,
    timestamp: new Date().toISOString(),
  };

  errorLogs.push(errorLog);

  // Keep only recent errors
  if (errorLogs.length > MAX_ERRORS) {
    errorLogs.shift();
  }

  log.error("tracked_error", {
    method,
    endpoint,
    err: error instanceof Error ? error.message : String(error),
  });

  // Best-effort persistence: survives restarts/deploys, unlike the in-memory array
  // above (kept for cheap "last N" reads). Never blocks or throws on failure.
  supabaseAdmin
    .from("error_logs")
    .insert({
      endpoint,
      method,
      error: errorLog.error,
      stack: errorLog.stack || null,
      user_id: userId || null,
    })
    .then(({ error: dbError }) => {
      if (dbError) log.warn("error_persist_failed", { err: dbError.message });
    });
}

/**
 * Get performance metrics
 */
export function getPerformanceMetrics(limit = 100): PerformanceMetric[] {
  return performanceMetrics.slice(-limit);
}

/**
 * Get error logs
 */
export function getErrorLogs(limit = 100): ErrorLog[] {
  return errorLogs.slice(-limit);
}

/**
 * Get average response time for an endpoint
 */
export function getAverageResponseTime(endpoint: string, method?: string): number {
  const filtered = performanceMetrics.filter(
    m => m.endpoint === endpoint && (!method || m.method === method)
  );

  if (filtered.length === 0) return 0;

  const sum = filtered.reduce((acc, m) => acc + m.duration, 0);
  return Math.round(sum / filtered.length);
}

/**
 * Get error rate for an endpoint
 */
export function getErrorRate(endpoint: string, method?: string): number {
  const filtered = performanceMetrics.filter(
    m => m.endpoint === endpoint && (!method || m.method === method)
  );

  if (filtered.length === 0) return 0;

  const errors = filtered.filter(m => m.statusCode >= 400).length;
  return Math.round((errors / filtered.length) * 100);
}

/**
 * Performance monitoring middleware wrapper
 */
export function withPerformanceMonitoring<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  endpoint: string,
  method: string
): T {
  return (async (...args: any[]) => {
    const startTime = Date.now();
    try {
      const result = await fn(...args);
      const duration = Date.now() - startTime;
      const statusCode = result?.status || 200;
      trackPerformance(endpoint, method, duration, statusCode);
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      trackPerformance(endpoint, method, duration, 500);
      trackError(endpoint, method, error as Error);
      throw error;
    }
  }) as T;
}

