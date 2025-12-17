# Linux Server Deployment (Self-Hosted: Next.js + Local Supabase)

This project can run without Supabase Cloud by running **Supabase locally in Docker** on your Linux server and pointing the Next.js app to that local Supabase API.

## 1) Server prerequisites

- Linux server with a public IP and a domain
- Docker + Docker Compose installed
- Node.js 20+ (or run the app via Docker)
- Supabase CLI installed (recommended): https://supabase.com/docs/guides/cli

## 2) Clone and install

```bash
git clone <your-repo>
cd 3d-marketplace-app
npm ci
```

## 3) Start local Supabase (Docker)

From the repo root:

```bash
supabase init  # only needed the first time in a fresh clone
supabase start
supabase status
```

`supabase status` prints:
- API URL (use for `NEXT_PUBLIC_SUPABASE_URL`)
- anon key (use for `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- service_role key (use for `SUPABASE_SERVICE_ROLE_KEY`)

## 4) Configure environment (no secrets in git)

Create `.env.production` (or `.env.local`) from `.env.example` and fill in values from `supabase status`:

```bash
cp .env.example .env.production
nano .env.production
```

## 5) Build + run the app

```bash
npm run build
NODE_ENV=production npm run start
```

The app listens on port `3000`.

## 6) Make Supabase reachable by real users

Your browser clients use `NEXT_PUBLIC_SUPABASE_URL`, so it must be reachable from the internet.

Minimum viable setup:
- Put a reverse proxy (nginx/caddy) in front of:
  - Next.js (`:3000`)
  - Supabase API (`:54321`)
- Use HTTPS

If you only set `NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321`, **remote users cannot sign in**, because their browsers are not on the server.

## 7) Reverse proxy for marketplace.techversoldevops.com (nginx)

Recommended public URLs:
- App: `https://marketplace.techversoldevops.com`
- Supabase API: `https://supabase.marketplace.techversoldevops.com`

### A) DNS

Create **A records** pointing to your server public IP:
- `marketplace.techversoldevops.com`
- `supabase.marketplace.techversoldevops.com`

### B) Configure app env

On the server in `/opt/3d-marketplace-app/.env.production`:
- `NEXT_PUBLIC_SUPABASE_URL=https://supabase.marketplace.techversoldevops.com`
- Keep `SUPABASE_SERVICE_ROLE_KEY` server-only (do not expose it)

After changing `NEXT_PUBLIC_*` values, you must redeploy (rebuild) so Next.js bakes them into the client bundle.

### C) Configure Supabase Auth redirect URLs

On the server (after `supabase init`), edit `supabase/config.toml` so auth redirects match your public domain:
- Set `site_url` to `https://marketplace.techversoldevops.com`
- Add `additional_redirect_urls` including `https://marketplace.techversoldevops.com`

If you skip this, sign-in/sign-up can redirect to `localhost` or be rejected.

### D) Install nginx + certbot

```bash
sudo apt-get update
sudo apt-get install -y nginx
sudo systemctl enable --now nginx

sudo apt-get install -y certbot python3-certbot-nginx
```

### E) Enable the provided nginx config

This repo includes an nginx site config you can copy as-is:
[deploy/nginx/marketplace.techversoldevops.com.conf](deploy/nginx/marketplace.techversoldevops.com.conf)

```bash
sudo cp /opt/3d-marketplace-app/deploy/nginx/marketplace.techversoldevops.com.conf \
  /etc/nginx/sites-available/marketplace.techversoldevops.com.conf

sudo ln -sf /etc/nginx/sites-available/marketplace.techversoldevops.com.conf \
  /etc/nginx/sites-enabled/marketplace.techversoldevops.com.conf

sudo nginx -t
sudo systemctl reload nginx
```

### F) Issue HTTPS certificates

This will request **one certificate containing both names**:

```bash
sudo certbot --nginx \
  -d marketplace.techversoldevops.com \
  -d supabase.marketplace.techversoldevops.com
```

Then reload:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## Notes

- For production uptime, use systemd/pm2 or Docker.
- systemd templates are included in [deploy/systemd/](deploy/systemd/).
- Do not expose your `SUPABASE_SERVICE_ROLE_KEY` to the browser.

## CI/CD (GitHub Actions → Ubuntu systemd)

This repo includes a GitHub Actions workflow that deploys on every push to `main`:
[.github/workflows/deploy.yml](.github/workflows/deploy.yml)

### One-time server setup

1) Clone the repo to the same path used by the systemd unit files:

```bash
sudo mkdir -p /opt
sudo chown "$USER:$USER" /opt
cd /opt
git clone <your-repo> 3d-marketplace-app
cd /opt/3d-marketplace-app
```

2) Create `/opt/3d-marketplace-app/.env.production` (do not commit it)

3) Make the deploy script executable:

```bash
chmod +x ./deploy/deploy.sh
```

4) Install systemd services and enable them:

```bash
sudo cp ./deploy/systemd/marketplace-next.service /etc/systemd/system/marketplace-next.service
sudo cp ./deploy/systemd/marketplace-supabase.service /etc/systemd/system/marketplace-supabase.service
sudo systemctl daemon-reload
sudo systemctl enable marketplace-supabase.service
sudo systemctl enable marketplace-next.service
```

5) Allow non-interactive restarts (required for CI deploy)

`deploy/deploy.sh` calls `sudo systemctl restart marketplace-next.service`. The SSH deploy user must be able to run that command without being prompted for a password.

One minimal sudoers entry (edit with `sudo visudo`):

```sudoers
# Allow restarting just this service without password
ubuntu ALL=(root) NOPASSWD: /bin/systemctl restart marketplace-next.service
```

### GitHub Secrets to add

In your GitHub repo: **Settings → Secrets and variables → Actions**

- `SSH_HOST`: your server IP/host
- `SSH_USER`: your SSH username (e.g. `ubuntu`)
- `SSH_PRIVATE_KEY`: private key contents for deploy (ed25519 recommended)
- `SSH_PORT`: usually `22`
- `DEPLOY_PATH`: `/opt/3d-marketplace-app`

After this, every `git push` to `main` will build in GitHub Actions and then SSH to your server and run `./deploy/deploy.sh`.
