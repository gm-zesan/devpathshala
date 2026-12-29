---
id: "deploying-laravel-rust-to-a-vps-or-docker"
slug: "deploying-laravel-rust-to-a-vps-or-docker"
locale: "bn"
translation_key: "deploying-laravel-rust-to-a-vps-or-docker"
title_bn: "Laravel Rust VPS ও Docker ডিপ্লয়মেন্ট: সিঙ্গেল বাইনারি, systemd, Health Check ও ASSET_URL"
title_en: "Deploying Laravel Rust to a VPS or Docker"
summary_bn: "Laravel Rust v0.7.0 অ্যাপকে রিলিজ বাইনারি ও মাল্টি-স্টেজ Docker বা Ubuntu VPS + systemd + Caddy-তে ডিপ্লয় করো: /up হেলথ চেক, trust_proxies, ইন-বাইনারি CLI এবং v0.7.0 ASSET_URL চেক।"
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

# Laravel Rust VPS ও Docker ডিপ্লয়মেন্ট: সিঙ্গেল বাইনারি, systemd, Health Check ও ASSET_URL

Laravel PHP প্রোডাকশনে চালাতে PHP-FPM, Composer `vendor/`, OPcache টিউনিং, Nginx FastCGI আর Supervisor লাগে। Laravel Rust (v0.7.0)-এর সবচেয়ে বড় জাদু হলো তোমার পুরো অ্যাপ্লিকেশন, রাউট ও মাইগ্রেশন কম্পাইল হয়ে **একটিমাত্র নেটিভ বাইনারি** (`target/release/deshcourier`) হয়ে যায়।

তবে বাইনারি কপি করলেই কাজ শেষ নয়। প্রোডাকশনে রানটাইম অ্যাসেট ডিরেক্টরি, রিভার্স প্রক্সি ট্রাস্ট, `/up` হেলথ চেক, গ্রেসফুল শাটডাউন, কিউ ওয়ার্কার, শিডিউলার এবং v0.7.0-এর নতুন `ASSET_URL` বিহেভিয়ার ঠিকমতো সেটআপ করা জরুরি।

## কী শিখবে

- `cargo build --release` ও `npm run build` (বা Inertia SSR-এর জন্য `npm run build:ssr`)
- সার্ভারে বাইনারির পাশে কোন কোন ফোল্ডার রাখতে হয় এবং কেন সার্ভারে `laravel` CLI দরকার নেই
- মাল্টি-স্টেজ `Dockerfile` এবং Ubuntu VPS-এ `systemd` (Web + Worker) ও `cron` সেটআপ
- `middleware.trust_proxies`, বিল্ট-ইন `/up` হেলথ চেক, 8,192 কানেকশন লিমিট ও গ্রেসফুল শাটডাউন
- **v0.7.0 চেক:** `ASSET_URL` সেট থাকলে CDN-এ `public/build` আপলোড করার সতর্কতা

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust ডিপ্লয়মেন্ট)

| উপাদান | Laravel PHP VPS | Laravel Rust VPS / Docker (v0.7.0) |
| --- | --- | --- |
| রানটাইম | PHP 8.4 + PHP-FPM + OPcache + `vendor/` | সিঙ্গেল রিলিজ বাইনারি (`./deshcourier`) |
| মাইগ্রেশন | `php artisan migrate --force` | `./deshcourier migrate --force` |
| কিউ ওয়ার্কার | Supervisor + `php artisan queue:work` | `systemd` / Docker + `./deshcourier queue:work` |
| শিডিউলার | `* * * * * php artisan schedule:run` | `* * * * * /srv/deshcourier/deshcourier schedule:run` |
| হেলথ চেক | `/up` | বিল্ট-ইন `/up` (বুট হলেই HTTP `200`) |
| আইডল RAM | সাধারণত ১৫০-৪০০ MB (FPM পুলসহ) | সাধারণত ১৫-৪০ MB |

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

### প্রোডাকশন VPS / Docker আর্কিটেকচার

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

## কখন ব্যবহার করবে, কখন করবে না

| ডিপ্লয়মেন্ট অপশন | কখন বেছে নেবে | কখন এড়িয়ে যাবে |
| --- | --- | --- |
| Ubuntu VPS + `systemd` + Caddy | সর্বনিম্ন খরচ ($5-$12/মাস), ফুল কন্ট্রোল, বাংলাদেশি স্টার্টআপ | অটো-স্কেলিং মাল্টি-রিজিয়ন দরকার হলে |
| Docker + Docker Compose / Coolify / Dokploy | রিপ্রোডিউসিবল বিল্ড, সহজ রোলব্যাক, CI/CD পাইপলাইন | খুব ছোট ১-CPU VPS-এ সার্ভারেই Rust কম্পাইল করতে চাইলে |
| Laravel Cloud | জিরো-অপস ম্যানেজড ডিপ্লয়মেন্ট | ডেটা লোকালাইজেশন বা কাস্টম প্রাইভেট VPC বাধ্যতামূলক হলে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. প্রোডাকশন বিল্ড ও রানটাইম ফোল্ডার

```bash
# ১. রিলিজ মোডে Rust বাইনারি কম্পাইল (কখনই debug বিল্ড ডিপ্লয় করবে না)
cargo build --release

# ২. ফ্রন্টএন্ড অ্যাসেট বিল্ড (Inertia SSR থাকলে npm run build:ssr)
npm run build
```

কম্পাইল হওয়া বাইনারি `target/release/deshcourier`-এর পাশে সার্ভারে এই ডিরেক্টরিগুলো রাখতে হবে:
- `public/` (যার ভেতর Vite-এর তৈরি `public/build/` থাকে)
- `resources/views/` (তোমার রুট/মেইল টেমপ্লেট)
- `lang/` (লোকালাইজেশন ফাইল থাকলে)
- `.env` (অথবা সিস্টেম এনভায়রনমেন্ট ভেরিয়েবল)

> [!WARNING]
> **v0.7.0-এর নতুন `ASSET_URL` সতর্কতা:** v0.7.0 থেকে এনভায়রনমেন্টে `ASSET_URL` সেট করা থাকলে পেজগুলো রানটাইমে সেই URL থেকেই Vite অ্যাসেট লোড করে (আগের ভার্সনগুলোতে এটি ইগনোর হতো)। ডিপ্লয়ের আগে `public/build/` তোমার CDN-এ আপলোড করো, অথবা `ASSET_URL` রিমুভ করো।

### ২. মাল্টি-স্টেজ প্রোডাকশন `Dockerfile`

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

### ৩. VPS-এ `systemd` ওয়েব, ওয়ার্কার ও শিডিউলার

সার্ভারে `laravel` CLI বা Rust টুলচেইন ইনস্টল করার কোনো দরকার নেই। তোমার কম্পাইলড বাইনারিই সব কমান্ড নেয়:

```bash
# ডিপ্লয় স্ক্রিপ্টে মাইগ্রেশন চালানো
/srv/deshcourier/deshcourier migrate --force
```

ওয়েব সার্ভারের জন্য `/etc/systemd/system/deshcourier-web.service`:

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

কিউ ওয়ার্কারের জন্য `deshcourier-worker.service`-এ শুধু `ExecStart=/srv/deshcourier/deshcourier queue:work --queue=labels,webhooks,default` দাও। আর `crontab -e`-তে শিডিউলার যোগ করো:

```bash
* * * * * cd /srv/deshcourier && ./deshcourier schedule:run >> /dev/null 2>&1
```

> [!TIP]
> লোড ব্যালেন্সার বা Uptime Kuma মনিটরের হেলথ চেক `GET /up`-এ সেট করো। অ্যাপ বুট হওয়ার সাথে সাথে এটি HTTP `200` রিটার্ন করে। এছাড়া বাইনারিটি ডিফল্টে সর্বোচ্চ **8,192** কনকারেন্ট TCP কানেকশন (idle keep-alive ও SSE-সহ) হ্যান্ডেল করে যাতে ট্রাফিক স্পাইকে সার্ভারের ফাইল ডিস্ক্রিপ্টর শেষ না হয়ে যায়।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **রিভার্স প্রক্সির পেছনে সব ইউজারের একই IP দেখাচ্ছে:** `src/app.rs`-এ `middleware.trust_proxies(["10.0.0.0/8"])` (বা তোমার প্রক্সি CIDR) না দিলে রেট লিমিটিং সব ইউজারকে একই প্রক্সি IP ধরে ব্লক করে দেবে!
2. **`resources/views/` কপি করতে ভুলে যাওয়া:** Rust কোড বাইনারিতে থাকলেও ভিউ টেমপ্লেট ও `public/build/` রানটাইমে ডিস্ক থেকে পড়া হয়। এগুলো বাইনারির সাথেই রাখতে হবে।
3. **Inertia SSR চালু করে `npm run build` চালানো:** SSR ব্যবহার করলে `npm run build:ssr` চালাতে হবে এবং প্রোডাকশনে `INERTIA_SSR=true` সেট করতে হবে।
4. **কম RAM-এর VPS-এ সরাসরি `cargo build --release`:** ২ GB RAM-এর VPS-এ Rust কম্পাইল করলে OOM কিল হতে পারে। সবসময় GitHub Actions বা CI-তে বাইনারি/ডকার ইমেজ বিল্ড করে সার্ভারে পাঠাও।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য একটি `docker-compose.yml` খসড়া তৈরি করো যাতে ৩টি সার্ভিস থাকবে:
- `web`: `./deshcourier` চালাবে এবং `/up`-এ Docker `healthcheck` থাকবে
- `worker`: একই ইমেজ থেকে `["./deshcourier", "queue:work", "--queue=high,default"]` চালাবে
- `postgres` ও `redis`: পার্সিস্টেন্ট ভলিউমসহ।

<details>
<summary>সমাধানের ইঙ্গিত (Hint)</summary>

`web` এবং `worker` দুটি সার্ভিসেই একই `image: deshcourier:latest` ব্যবহার করো। `worker` সার্ভিসে `command: ["./deshcourier", "queue:work", "--queue=high,default"]` ওভাররাইড দাও এবং `web`-এ `healthcheck: test: ["CMD", "curl", "-f", "http://localhost:8000/up"]` যোগ করো।

</details>

## পরবর্তী ধাপ

এখন জেনে নাও কীভাবে Laravel Rust-এ Inertia দিয়ে আধুনিক Vue/React ফ্রন্টএন্ড বানাবে: [Laravel Rust-এ Inertia ও Vue](/tracks/laravel-rust/inertia-and-vue-in-laravel-rust)।
