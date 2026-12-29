---
id: "deploying-laravel-rust-to-a-vps-or-docker"
slug: "deploying-laravel-rust-to-a-vps-or-docker"
locale: "en"
translation_key: "deploying-laravel-rust-to-a-vps-or-docker"
title_bn: "Laravel Rust VPS ও Docker ডিপ্লয়মেন্ট: সিঙ্গেল বাইনারি, systemd, Health Check ও ASSET_URL"
title_en: "Deploying Laravel Rust to a VPS or Docker"
summary_bn: "Laravel Rust v0.7.0 অ্যাপকে রিলিজ বাইনারি ও মাল্টি-স্টেজ Docker বা Ubuntu VPS + systemd + Caddy-তে ডিপ্লয় করো: /up হেলথ চেক, trust_proxies, ইন-বাইনারি CLI এবং v0.7.0 ASSET_URL চেক।"
summary_en: "Deploy a Laravel Rust v0.7.0 app using a release binary with multi-stage Docker or Ubuntu VPS + systemd + Caddy: handle /up health checks, trust_proxies, in-binary CLI commands, and the v0.7.0 ASSET_URL check."
content_type: "guide"
track: "laravel-rust"
category: "deployment"
tags: ["deployment", "docker", "vps", "systemd", "production", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 12
prerequisites: ["getting-started-with-laravel-rust", "queues-and-jobs-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Deployment"
    url: "https://laravel.com/rust/docs/deployment"
    kind: "official-docs"
  - label: "Laravel Rust GitHub - deployment.md (0.x)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/deployment.md"
    kind: "github"
  - label: "Laravel Rust Official Upgrade Guide (v0.7.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Deploying Laravel Rust to a VPS or Docker: Single Binary, systemd, Health Checks, and ASSET_URL

Running Laravel PHP in production requires PHP-FPM, Composer `vendor/`, OPcache tuning, Nginx FastCGI, and Supervisor. The biggest magic of Laravel Rust (v0.7.0) is that your entire application, routes, and migrations compile into **a single native binary** (`target/release/deshcourier`).

However, just copying the binary is not enough. In production, it is essential to correctly set up runtime asset directories, reverse proxy trust, the `/up` health check, graceful shutdown, queue workers, schedulers, and the new `ASSET_URL` behavior introduced in v0.7.0.

## What You Will Learn

- `cargo build --release` and `npm run build` (or `npm run build:ssr` for Inertia SSR)
- Which folders need to stay alongside the binary on the server and why you do not need the `laravel` CLI on the server
- Multi-stage `Dockerfile` and Ubuntu VPS setup with `systemd` (Web + Worker) and `cron`
- `middleware.trust_proxies`, built-in `/up` health check, 8,192 connection limit, and graceful shutdown
- **v0.7.0 check:** Warning on uploading `public/build` to a CDN when `ASSET_URL` is set

## Quick Comparison (Laravel PHP vs. Laravel Rust Deployment)

| Feature | Laravel PHP VPS | Laravel Rust VPS / Docker (v0.7.0) |
| --- | --- | --- |
| Runtime | PHP 8.4 + PHP-FPM + OPcache + `vendor/` | Single release binary (`./deshcourier`) |
| Migrations | `php artisan migrate --force` | `./deshcourier migrate --force` |
| Queue Worker | Supervisor + `php artisan queue:work` | `systemd` / Docker + `./deshcourier queue:work` |
| Scheduler | `* * * * * php artisan schedule:run` | `* * * * * /srv/deshcourier/deshcourier schedule:run` |
| Health Check | `/up` | Built-in `/up` (HTTP `200` upon boot) |
| Idle RAM | Typically 150-400 MB (with FPM pool) | Typically 15-40 MB |

```php
// Laravel PHP (bootstrap/app.php)
->withMiddleware(function (Middleware $middleware) {
    $middleware->trustProxies(at: ['10.0.0.0/8']);
})
```

```rust
// Laravel Rust (src/app.rs)
.with_middleware(|middleware, _| {
    middleware.trust_proxies(["10.0.0.0/8"]);
})
```

### Production VPS / Docker Architecture

```mermaid
flowchart LR
    U[Merchant & Rider Traffic] --> C[Caddy / Nginx TLS Proxy]
    C -->|HTTP + X-Forwarded-*| W[./deshcourier - Web Server :8000]
    C -->|Health Check GET /up| W
    W --> PG[(PostgreSQL)]
    W --> R[(Redis Cache & Queue)]
    Q[./deshcourier queue:work] --> PG
    Q --> R
    S[Cron: ./deshcourier schedule:run] --> PG
    S --> R
```

## When to Use vs. When to Avoid

| Deployment Option | When to Choose | When to Avoid |
| --- | --- | --- |
| Ubuntu VPS + `systemd` + Caddy | Lowest cost ($5-$12/month), full control, Bangladeshi startups | When multi-region auto-scaling is required |
| Docker + Docker Compose / Coolify / Dokploy | Reproducible builds, easy rollbacks, CI/CD pipelines | When trying to compile Rust directly on a small 1-CPU server |
| Laravel Cloud | Zero-ops managed deployment | When data localization or custom private VPCs are required |

## Step-by-Step Implementation

### 1. Production Build and Runtime Folders

```bash
# 1. Compile Rust binary in release mode (never deploy debug builds)
cargo build --release

# 2. Build frontend assets (npm run build:ssr if using Inertia SSR)
npm run build
```

The following directories must be kept alongside the compiled binary `target/release/deshcourier` on the server:
- `public/` (which contains Vite-generated `public/build/`)
- `resources/views/` (your root and mail templates)
- `lang/` (if localization files exist)
- `.env` (or system environment variables)

> [!WARNING]
> **New `ASSET_URL` warning in v0.7.0:** Starting in v0.7.0, if `ASSET_URL` is set in your environment, pages will load Vite assets from that URL at runtime (previous versions ignored this). Upload `public/build/` to your CDN before deploying, or remove `ASSET_URL`.

### 2. Multi-Stage Production `Dockerfile`

```dockerfile
# Stage 1: Frontend assets
FROM node:22-slim AS assets
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY resources/ resources/
COPY vite.config.* ./
RUN npm run build

# Stage 2: Rust release binary
FROM rust:1.99-slim AS builder
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src/ src/
COPY database/ database/
RUN cargo build --release

# Stage 3: Minimal runtime image
FROM debian:bookworm-slim AS runtime
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /srv/deshcourier
COPY --from=builder /app/target/release/deshcourier ./deshcourier
COPY --from=assets /app/public ./public
COPY resources/views ./resources/views
EXPOSE 8000
CMD ["./deshcourier"]
```

### 3. `systemd` Web, Worker, and Scheduler on a VPS

There is no need to install the `laravel` CLI or Rust toolchain on the server. Your compiled binary handles all commands:

```bash
# Run migrations in your deploy script
/srv/deshcourier/deshcourier migrate --force
```

For the web server, `/etc/systemd/system/deshcourier-web.service`:

```ini
[Unit]
Description=DeshCourier Web Server
After=network.target postgresql.service

[Service]
Type=simple
User=deploy
WorkingDirectory=/srv/deshcourier
EnvironmentFile=/srv/deshcourier/.env
ExecStart=/srv/deshcourier/deshcourier
Restart=on-failure
RestartSec=3
KillSignal=SIGTERM
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

For the queue worker, simply set `ExecStart=/srv/deshcourier/deshcourier queue:work --queue=labels,webhooks,default` in `deshcourier-worker.service`. Then add the scheduler to `crontab -e`:

```bash
* * * * * cd /srv/deshcourier && ./deshcourier schedule:run >> /dev/null 2>&1
```

> [!TIP]
> Set your load balancer or Uptime Kuma monitor health check to `GET /up`. It returns HTTP `200` as soon as the app boots. In addition, the binary handles up to **8,192** concurrent TCP connections by default (including idle keep-alive and SSE) so that file descriptors are not exhausted on the server during traffic spikes.

## Production Gotchas and Debugging

1. **All users showing the same IP behind a reverse proxy:** If you do not configure `middleware.trust_proxies(["10.0.0.0/8"])` (or your proxy CIDR) in `src/app.rs`, rate limiting will treat all users as originating from the same proxy IP and block them!
2. **Forgetting to copy `resources/views/`:** Although Rust code is compiled into the binary, view templates and `public/build/` are read from disk at runtime. These must reside alongside the binary.
3. **Running `npm run build` with Inertia SSR enabled:** If you use SSR, run `npm run build:ssr` and set `INERTIA_SSR=true` in production.
4. **Running `cargo build --release` directly on a low-RAM VPS:** Compiling Rust on a 2 GB RAM VPS can trigger OOM kills. Always build your binary or Docker image in GitHub Actions or CI and deploy the artifact to the server.

## Try It Yourself

Draft a `docker-compose.yml` file for DeshCourier with 3 services:
- `web`: runs `./deshcourier` with a Docker `healthcheck` on `/up`
- `worker`: runs `["./deshcourier", "queue:work", "--queue=high,default"]` from the same image
- `postgres` and `redis`: with persistent volumes.

<details>
<summary>Solution Hint</summary>

Use the same `image: deshcourier:latest` for both `web` and `worker` services. Override `command: ["./deshcourier", "queue:work", "--queue=high,default"]` in the `worker` service and add `healthcheck: test: ["CMD", "curl", "-f", "http://localhost:8000/up"]` to `web`.

</details>

## Next Steps

Now learn how to build modern Vue/React frontends in Laravel Rust using Inertia: [Inertia and Vue in Laravel Rust](/tracks/laravel-rust/inertia-and-vue-in-laravel-rust).
