---
id: "deploying-laravel-rust-to-laravel-cloud"
slug: "deploying-laravel-rust-to-laravel-cloud"
locale: "en"
translation_key: "deploying-laravel-rust-to-laravel-cloud"
title_bn: "Laravel Cloud-এ Laravel Rust ডিপ্লয় করা: রিলিজ বাইনারি, মাইগ্রেশন, কিউ ও অবজেক্ট স্টোরেজ"
title_en: "Deploying Laravel Rust to Laravel Cloud"
summary_bn: "Laravel Rust (v0.7.0) অ্যাপকে Laravel Cloud-এ ডিপ্লয় করার পূর্ণাঙ্গ গাইড: cargo build --release, Vite অ্যাসেট, migrate --force, ট্রাস্ট প্রক্সি, কিউ ওয়ার্কার, শিডিউলার এবং Object Storage।"
summary_en: "Deploy a Laravel Rust (v0.7.0) application to Laravel Cloud with release binary builds, Vite assets, migrate --force, trusted proxies, queue workers, managed scheduler, and Object Storage."
content_type: "guide"
track: "laravel-rust"
category: "deployment"
tags: ["deployment", "laravel-cloud", "production", "devops", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["getting-started-with-laravel-rust", "migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Deployment"
    url: "https://laravel.com/rust/docs/deployment"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/deployment.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/deployment.md"
    kind: "github"
---

## What You'll Learn

- Configuring release binary (`cargo build --release`) and Vite asset (`npm ci && npm run build`) build commands on Laravel Cloud.
- Running `<app-binary> migrate --force` in deploy commands plus managed queue workers and scheduler.
- Setting production environment variables (`APP_ENV`, `APP_DEBUG=false`, `SERVER_MAX_CONNECTIONS`, `DATABASE_URL`) and `trust_proxies`.
- Using Laravel Cloud Object Storage instead of ephemeral local disks.

## Side-by-Side Comparison (VPS/Docker vs Laravel Cloud)

| Step | Self-Managed VPS / Docker | Laravel Cloud |
| --- | --- | --- |
| Binary and frontend build | Multi-stage Dockerfile and CI pipeline | Built-in Build Commands (`cargo build --release`) |
| Database migrations | Custom deploy script | Deploy Commands: `app migrate --force` |
| Queue workers & scheduler | systemd / Supervisor + crontab | Managed Worker and Scheduler processes |
| TLS and load balancing | Nginx / Caddy + Let's Encrypt | Automatic TLS and load balancing |
| File storage | Manual S3 / R2 bucket setup | Integrated Laravel Cloud Object Storage |

```mermaid
flowchart LR
    A["Git Push to main"] --> B["Build: cargo build --release + npm ci && npm run build"]
    B --> C["Deploy Command: deshcourier migrate --force"]
    C --> D["Start Web Binary (SERVER_PORT=8000)"]
    C --> E["Start Queue Worker (deshcourier queue:work)"]
    C --> F["Managed Scheduler (schedule:run)"]
```

## Step-by-Step Implementation (DeshCourier Domain)

Follow these steps to take DeshCourier's Laravel Rust app (`deshcourier`) from GitHub to production on Laravel Cloud.

### 1. Build and Deploy Commands

Configure these commands in your Laravel Cloud environment settings:

```bash
# Build commands
cargo build --release
npm ci && npm run build

# Deploy commands
deshcourier migrate --force
```

The binary name matches your `[package] name` in `Cargo.toml` (for example, `deshcourier`).

### 2. Production Environment and Server Limits

```ini
APP_ENV=production
APP_DEBUG=false
APP_KEY=base64:YOUR_GENERATED_APP_KEY
APP_URL=https://deshcourier.com
DATABASE_URL=postgres://app:secret@db.internal/deshcourier

SERVER_HOST=0.0.0.0
SERVER_PORT=8000
SERVER_MAX_CONNECTIONS=2048
SERVER_IDLE_TIMEOUT=75
SERVER_BODY_TIMEOUT=120
LOG_CHANNEL=stderr
LOG_FORMAT=json
```

### 3. Configuring `trust_proxies` Behind Load Balancers

To resolve real client IPs and HTTPS schemes behind Laravel Cloud's load balancer, register trusted proxy ranges in `src/app.rs`:

```rust
// src/app.rs
use laravel::prelude::*;

pub fn build() -> Application {
    Application::configure()
        .with_middleware(|middleware, _| {
            middleware.trust_proxies(["10.0.0.0/8"]);
        })
        .build()
}
```

### 4. Using Laravel Cloud Object Storage

Local `storage/` directories are ephemeral across deploys. Store rider POD photos and invoices in `LaravelCloudDisk`:

```rust
// src/config/filesystems.rs
use laravel::config::filesystems::{Filesystems, LaravelCloudDisk};
use laravel::config::{self, Env};

#[config::section]
fn filesystems(env: &Env) -> Filesystems {
    let mut filesystems = Filesystems::from_env(env);

    filesystems.add_disk(
        "pods",
        LaravelCloudDisk::new(
            "deshcourier-pods",
            env.get::<String>("CLOUD_BUCKET_ENDPOINT").unwrap_or_default(),
            env.get::<String>("CLOUD_BUCKET_KEY").unwrap_or_default(),
            env.get::<String>("CLOUD_BUCKET_SECRET").unwrap_or_default(),
        )
        .public_url("https://pods.deshcourier.com"),
    );

    filesystems
}
```

## When to Use It, When Not To

| Scenario | Laravel Cloud vs VPS/Docker | Why |
| --- | --- | --- |
| Fast production launch with a lean team | Laravel Cloud | Zero-config TLS, Postgres, Redis, Object Storage, Workers |
| Strict local data-residency requirements | Self-managed VPS / Docker | Full control over region and network topology |
| Custom OS libraries or GPU workloads | Docker / Kubernetes | Custom container images and hardware scheduling |

## Common Mistakes & Production Gotchas

> [!WARNING]
> Never leave `APP_DEBUG=true` in production, and always run your compiled release binary (`./deshcourier`) on servers rather than the development `laravel` CLI.

- **Saving uploads to local `storage/`:** Ephemeral cloud instances wipe local storage on redeploy. Always use Laravel Cloud Object Storage or an S3-compatible disk.
- **Omitting `--force` on migrations:** Production environments require `deshcourier migrate --force` so migrations run non-interactively.
- **Tight body timeouts on mobile uploads:** Tune `SERVER_BODY_TIMEOUT=120` if riders upload POD images over slow cellular connections.

## Try It Yourself (Mini Challenge)

Prepare a production readiness checklist for DeshCourier:
1. Run `cargo build --release` and `npm ci && npm run build` locally and inspect the compiled binary size.
2. Add `middleware.trust_proxies(["10.0.0.0/8"])` in `src/app.rs` and verify your `GET /up` health endpoint.

## Next Steps

- Deploy to your own server with Docker: [Deploying Laravel Rust to a VPS or Docker](/laravel-rust/deploying-laravel-rust-to-a-vps-or-docker)
- Reclaim local disk space from Cargo build artifacts: [Shrinking Your Laravel Rust Target Folder](/laravel-rust/laravel-rust-target-folder-disk-space)
