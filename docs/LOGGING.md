# Logging

## Pattern

Use `createLogger("scope")` from `lib/logger.ts` for structured JSON lines. For API route handlers, prefer `createRequestLogger(req, "scope")` so `requestId` is included (set by `middleware.ts` from `x-request-id` / `x-correlation-id`, or generated).

## Example line

```json
{"ts":"2026-04-01T12:00:00.000Z","level":"warn","scope":"api.download","msg":"increment_download_count_failed","requestId":"550e8400-e29b-41d4-a716-446655440000","err":"..."}
```

## Verbosity

- **Production:** `warn` and `error` always emit; `debug` / `info` are suppressed unless `LOG_VERBOSE=true` (server) or `NODE_ENV !== "production"` (dev).
- Do not log tokens, cookies, full request/response bodies, or secrets in `meta`.
