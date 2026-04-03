/**
 * Minimal structured logging for server and client.
 *
 * Format: one JSON object per line, e.g.
 * {"ts":"2026-04-01T12:00:00.000Z","level":"warn","scope":"authServer","msg":"cookie_auth_failed","requestId":"abc","err":"..."}
 *
 * - `debug` / `info`: omitted in production unless LOG_VERBOSE=true (server) or NODE_ENV=development.
 * - Never pass tokens, cookies, or full request bodies in `meta`.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogMeta = Record<string, unknown>;

function isVerbose(): boolean {
  if (typeof process === "undefined") return false;
  if (process.env.LOG_VERBOSE === "true") return true;
  return process.env.NODE_ENV !== "production";
}

function emit(level: LogLevel, scope: string, msg: string, meta?: LogMeta): void {
  const payload: Record<string, unknown> = {
    ts: new Date().toISOString(),
    level,
    scope,
    msg,
    ...meta,
  };
  const line = JSON.stringify(payload);
  switch (level) {
    case "error":
      console.error(line);
      break;
    case "warn":
      console.warn(line);
      break;
    default:
      console.log(line);
  }
}

export function createLogger(scope: string) {
  return {
    debug: (msg: string, meta?: LogMeta) => {
      if (isVerbose()) emit("debug", scope, msg, meta);
    },
    info: (msg: string, meta?: LogMeta) => {
      if (isVerbose()) emit("info", scope, msg, meta);
    },
    warn: (msg: string, meta?: LogMeta) => emit("warn", scope, msg, meta),
    error: (msg: string, meta?: LogMeta) => emit("error", scope, msg, meta),
  };
}

const REQ_HEADERS = ["x-request-id", "x-correlation-id"] as const;

/** Prefer inbound gateway/client id; falls back to "unknown" if missing (non-API contexts). */
export function getRequestId(req: Request): string {
  for (const h of REQ_HEADERS) {
    const v = req.headers.get(h);
    if (v?.trim()) return v.trim();
  }
  return "unknown";
}

export function createRequestLogger(req: Request, scope: string) {
  const requestId = getRequestId(req);
  const log = createLogger(scope);
  return {
    requestId,
    debug: (msg: string, meta?: LogMeta) =>
      log.debug(msg, { requestId, ...meta }),
    info: (msg: string, meta?: LogMeta) =>
      log.info(msg, { requestId, ...meta }),
    warn: (msg: string, meta?: LogMeta) =>
      log.warn(msg, { requestId, ...meta }),
    error: (msg: string, meta?: LogMeta) =>
      log.error(msg, { requestId, ...meta }),
  };
}
