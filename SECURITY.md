# Security

## Reporting a vulnerability

Email **security@techversol.com**, or open a private security advisory on GitHub.
Please don't open a public issue for a security problem. We aim to acknowledge
within three business days.

## Scope

This is a portfolio/demo project. The hosted demo is seeded with generated data
and uses shared demo accounts — it is not intended for real transactions or real
customer data.

## Deliberate characteristics of the demo

These are intentional, not vulnerabilities:

- **Published demo credentials.** `scripts/create-demo-users.py` creates
  `demo.buyer@…` and `demo.creator@…` with passwords committed to the repo, so a
  visitor can look around without signing up. They exist only where the owner
  runs that script, and only see demo data.
- **Stripe is not configured** on the demo, so checkout cannot complete. Stripe does
  not operate in the author's country, which is why it was never configured.
- **No email provider is configured**, so `POST /api/contact` returns `503`
  `EMAIL_NOT_CONFIGURED` rather than pretending to send a message.
- **Rate limiting is in-process** (`lib/rateLimit.ts`). It resets on restart and
  does not coordinate across instances — documented in `FEATURES.md`.

## Secrets

No credentials are committed. `.env*` and `.mcp.json` are gitignored; only
`.env.example` (placeholders) is tracked. If you fork this and deploy it, rotate
every key you copy in.

## What is out of scope

- Findings that require the published demo credentials.
- Missing features (see `FEATURES.md`) — those are scope decisions, not bugs.
- Anything that only affects a self-hosted deployment you have misconfigured
  (for example leaving `ALLOW_ADMIN_MAINTENANCE=true` in production).
