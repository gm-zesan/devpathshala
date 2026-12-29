---
id: "deploying-laravel-go-to-laravel-cloud"
slug: "deploying-laravel-go-to-laravel-cloud"
locale: "en"
translation_key: "deploying-laravel-go-to-laravel-cloud"
title_bn: "Laravel Go প্রোডাকশনে ডিপ্লয়: Laravel Cloud বনাম VPS গাইড"
title_en: "Deploying Laravel Go to Laravel Cloud and Production Servers"
summary_bn: "Laravel Go (v0.7.0) বাইনারি বিল্ড (npm run build + go build -o app .), Laravel Cloud-এর জিরো-ডাউনটাইম ডিপ্লয়, ম্যানেজড কিউ (QUEUE_CONNECTION=cloud), শিডিউলার টগল, অবজেক্ট স্টোরেজ এবং v0.6.0/v0.7.0 প্রোডাকশন গটচা (TrustedProxies ও ASSET_URL) শেখো।"
summary_en: "Learn Laravel Go (v0.7.0) binary builds (npm run build + go build -o app .), zero-downtime deployment on Laravel Cloud, managed queues (QUEUE_CONNECTION=cloud), scheduler toggles, object storage, and v0.6.0/v0.7.0 production gotchas (TrustedProxies and ASSET_URL)."
content_type: "guide"
track: "laravel-go"
category: "deployment"
tags: ["deployment", "laravel-cloud", "production", "devops", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 10
prerequisites: ["queues-and-jobs-in-laravel-go", "task-scheduling-in-laravel-go", "file-storage-and-uploads-in-laravel-go"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Deployment"
    url: "https://laravel.com/go/docs/deployment"
    kind: "official-docs"
  - label: "Laravel Go Framework Source Docs - deployment.md"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/deployment.md"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide (v0.6.0 & v0.7.0)"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Deploying Laravel Go to Production: Laravel Cloud vs. VPS Guide

One of the absolute superpowers of Laravel Go is its deployment workflow. You do not need to deal with PHP-FPM, Nginx FastCGI tuning, or dozens of PHP extensions: your entire application, migrations, seeders, views, and translations compile down into a single `./app` binary!

And when you use **Laravel Cloud**, pushing to Git triggers automatic builds, database migrations, zero-downtime rollouts, managed queues, task scheduling, object storage, and autoscaling (even scale-to-zero) all in one place.

## What You Will Learn

- Correct Build and Deploy commands on Laravel Cloud (with and without Inertia SSR).
- Why you should not set `SERVER_HOST` and `SERVER_PORT` on Cloud, but must do so on VPS/Docker.
- Setting up managed queues (`QUEUE_CONNECTION=cloud`), scheduler toggles, managed Reverb, and Object Storage.
- Production safety: `/up` health checks, graceful shutdown, `SERVER_MAX_CONNECTIONS`, `v0.6.0`'s `m.TrustedProxies`, and `v0.7.0`'s `ASSET_URL`.

## Quick Comparison (Laravel PHP vs. Laravel Go Deployment)

| Feature | Laravel PHP (Cloud / VPS) | Laravel Go (`v0.7.0`) |
| --- | --- | --- |
| Runtime | PHP-FPM / Octane + Nginx | Single binary `./app` (self-contained HTTP server) |
| Build Command | `composer install && npm run build` | `npm ci && npm run build && go build -o app .` |
| Deploy Command | `php artisan migrate --force` | `./app migrate --force` (with DB migration locking) |
| Worker Restart | `php artisan queue:restart` | `./app queue:restart` (`QUEUE_CONNECTION=cloud` on Cloud) |
| Scheduler | Cloud toggle or cron | Cloud toggle or `./app schedule:run` cron |

Side-by-side Build/Deploy commands:

```php
// Laravel PHP Cloud Deploy Script
// Build: composer install --no-dev && npm ci && npm run build
// Deploy: php artisan migrate --force && php artisan config:cache
```

```bash
# Laravel Go (v0.7.0) Cloud Build & Deploy Commands
# Build commands:
npm ci && npm run build
go build -o app .

# Deploy commands:
./app migrate --force
```

## Production Deployment Pipeline (Mermaid)

```mermaid
flowchart LR
    A[git push main] --> B[Cloud Build: npm ci + npm run build]
    B --> C[go build -o app .]
    C --> D[Deploy Lock: ./app migrate --force]
    D --> E[Health Check: GET /up -> 200 OK]
    E --> F[Zero-Downtime Rollout]
    F --> G[Managed Queues + Scheduler + Object Storage]
```

## When to Use Which (Laravel Cloud vs. Self-Hosted VPS)

| Criterion | Laravel Cloud | Self-Hosted VPS (Hetzner / DO / BD Cloud) |
| --- | --- | --- |
| Setup Time | 5 minutes (zero server management) | 30-60 minutes (systemd, Nginx, SSL, Cron) |
| Autoscaling & Scale-to-Zero | Built-in, great for peak traffic (e.g., **DeshCourier** Eid campaigns) | Must scale manually |
| Preview Environments | Automatic preview per PR | Must build custom CI/CD |
| Fixed Low Cost (Fixed Budget) | Billed based on usage | Fixed cost at $5-$10/month for small projects |

## Step-by-Step Implementation

### 1. Build and Deploy Commands on Laravel Cloud

In your Cloud dashboard, enter the following in the Build Commands box for your **DeshCourier** environment:

```bash
npm ci && npm run build
go build -o app .
```

If you are using Inertia SSR, run `npm run build:ssr` and add `INERTIA_SSR=true` to your environment variables.

In the Deploy Commands box, enter:

```bash
./app migrate --force
```

> [!NOTE]
> Even if you have multiple instances running, `./app migrate --force` acquires a database lock to run safely only once, and Laravel Cloud executes Deploy Commands exactly once per deployment.

### 2. Environment Variable Setup

```ini
APP_ENV=production
APP_DEBUG=false
APP_URL=https://deshcourier.com
DATABASE_URL=postgres://app:secret@db.internal/deshcourier

# Managed Queues and Shared Cache for Laravel Cloud
QUEUE_CONNECTION=cloud
CACHE_STORE=database
FILESYSTEM_DISK=s3
```

> [!WARNING]
> **Never set `SERVER_HOST` or `SERVER_PORT` on Laravel Cloud!** Cloud injects ports and hosts automatically, generates `APP_KEY` separately, and trusts its own proxies. However, when running on your own VPS or inside Docker, you must set `SERVER_HOST=0.0.0.0`, `SERVER_PORT=8000`, and set `APP_KEY` using `./app key:generate --show`.

### 3. Queues, Scheduler, and Files

- **Queues:** Setting `QUEUE_CONNECTION=cloud` on Cloud allows managed workers to scale automatically based on queue load. On a VPS, run `./app queue:work` under systemd and execute `./app queue:restart` on every deployment.
- **Scheduler:** Enabling the **Scheduler** toggle in the App cluster on Cloud runs `schedule:run` every minute (it even wakes up scaled-to-zero apps on time!). If you run multiple instances, do not forget to add `.OnOneServer()` to scheduled tasks and use a shared `CACHE_STORE=database` (or Valkey/Redis).
- **Files:** The local `storage/` directory can be reset on every deployment, so always use Laravel Cloud Object Storage or S3/Cloudflare R2 in production.

### 4. Cross-Compiling, Proxies, and Connection Tuning on Your Own VPS

To build binaries from Mac for a Linux x86 VPS:

```bash
GOOS=linux GOARCH=amd64 go build -o app .
```

You must keep the `public/` and `storage/` folders (and `bootstrap/ssr/` if using SSR) alongside the binary on the server. If you are behind Nginx or a load balancer, use the `m.TrustedProxies` field introduced in `v0.6.0+` inside `bootstrap/app.go`:

```go
// bootstrap/app.go
Middleware: func(m *laravel.Middleware, cfg *config.Config) {
	m.TrustedProxies = []string{"10.0.0.0/8"}
},
```

Tuning variables (if needed):
- `SERVER_SHUTDOWN_TIMEOUT=30` (default is 20 seconds, for graceful shutdown)
- `SERVER_MAX_CONNECTIONS=2048` (default is 8,192; you can reduce this for 512 MB containers)
- `SERVER_BODY_TIMEOUT=120` (for large uploads on slow mobile networks, default is 60 seconds)

## Production Gotchas and Debugging

1. **`ASSET_URL` works at runtime in v0.7.0:** Earlier versions ignored `ASSET_URL`, but in `v0.7.0`, when set, Vite assets load from that CDN URL! Make sure to upload `public/build` to your CDN before setting `ASSET_URL`, otherwise CSS and JS will return 404 errors.
2. **`m.Proxies` was removed in v0.6.0:** Using `m.Proxies` from older guides will result in a compilation error; the field is now named `m.TrustedProxies`.
3. **Deploying with `APP_DEBUG=true`:** Never leave `APP_DEBUG=true` in production under any circumstances, as panic stack traces will be exposed publicly on error pages.
4. **Health check route:** Always point your load balancer to `GET /up`; it returns `200 OK` when the application is ready.

## Try It Yourself

**Mini Challenge:** Create a `deploy-checklist.md` for your project that includes Cloud Build/Deploy commands, `--no-interaction` schedule tests, `APP_DEBUG=false`, and `/up` health check verification.

> **Hint:** Before deploying, run `go test ./... && npm run build && go build -o app . && ./app schedule:list` locally to verify that everything is green.

## Next Steps

You have mastered all the foundational and production concepts! Now let us build two complete hands-on projects, starting with a JSON API: [Building a JSON API with Laravel Go](/tracks/laravel-go/building-a-json-api-with-laravel-go).
