---
id: "deploying-laravel-go-to-laravel-cloud"
slug: "deploying-laravel-go-to-laravel-cloud"
locale: "bn"
translation_key: "deploying-laravel-go-to-laravel-cloud"
title_bn: "Laravel Go প্রোডাকশনে ডিপ্লয়: Laravel Cloud বনাম VPS গাইড"
title_en: "Deploying Laravel Go to Laravel Cloud and Production Servers"
summary_bn: "Laravel Go (v0.7.0) বাইনারি বিল্ড (npm run build + go build -o app .), Laravel Cloud-এর জিরো-ডাউনটাইম ডিপ্লয়, ম্যানেজড কিউ (QUEUE_CONNECTION=cloud), শিডিউলার টগল, অবজেক্ট স্টোরেজ এবং v0.6.0/v0.7.0 প্রোডাকশন গটচা (TrustedProxies ও ASSET_URL) শেখো।"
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

# Laravel Go প্রোডাকশনে ডিপ্লয়: Laravel Cloud বনাম VPS গাইড

Laravel Go-এর সবচেয়ে বড় সুপারপাওয়ারগুলোর একটা হলো এর ডিপ্লয়মেন্ট। PHP-FPM, Nginx FastCGI টিউনিং বা ডজনখানেক PHP এক্সটেনশনের ঝামেলা নেই: পুরো অ্যাপ, মাইগ্রেশন, সিডার, ভিউ আর ট্রান্সলেশন কম্পাইল হয়ে একটা সিঙ্গেল `./app` বাইনারি হয়ে যায়!

আর **Laravel Cloud** ব্যবহার করলে গিট পুশ করলেই অটো-বিল্ড, মাইগ্রেশন, জিরো-ডাউনটাইম রোলআউট, ম্যানেজড কিউ, শিডিউলার, অবজেক্ট স্টোরেজ আর অটোস্কেলিং (এমনকি স্কেল-টু-জিরো) সব এক জায়গায় হয়ে যায়।

## কী শিখবে

- Laravel Cloud-এ সঠিক Build এবং Deploy কমান্ড (Inertia SSR-সহ ও ছাড়া)।
- কেন Cloud-এ `SERVER_HOST` ও `SERVER_PORT` সেট করতে হয় না, কিন্তু VPS/Docker-এ করতে হয়।
- ম্যানেজড কিউ (`QUEUE_CONNECTION=cloud`), শিডিউলার টগল, ম্যানেজড Reverb ও Object Storage সেটআপ।
- প্রোডাকশন সেফটি: `/up` হেলথ চেক, গ্রেসফুল শাটডাউন, `SERVER_MAX_CONNECTIONS`, `v0.6.0`-এর `m.TrustedProxies` এবং `v0.7.0`-এর `ASSET_URL`।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go ডিপ্লয়মেন্ট)

| বিষয় | Laravel PHP (Cloud / VPS) | Laravel Go (`v0.7.0`) |
| --- | --- | --- |
| রানটাইম | PHP-FPM / Octane + Nginx | সিঙ্গেল বাইনারি `./app` (নিজেই HTTP সার্ভার) |
| বিল্ড কমান্ড | `composer install && npm run build` | `npm ci && npm run build && go build -o app .` |
| ডিপ্লয় কমান্ড | `php artisan migrate --force` | `./app migrate --force` (DB মাইগ্রেশন লকসহ) |
| ওয়ার্কার রিস্টার্ট | `php artisan queue:restart` | `./app queue:restart` (Cloud-এ `QUEUE_CONNECTION=cloud`) |
| শিডিউলার | Cloud টগল বা cron | Cloud টগল বা `./app schedule:run` cron |

পাশাপাশি Build/Deploy কমান্ড দেখো:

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

## প্রোডাকশন ডিপ্লয়মেন্ট পাইপলাইন (Mermaid)

```mermaid
flowchart LR
    A[git push main] --> B[Cloud Build: npm ci + npm run build]
    B --> C[go build -o app .]
    C --> D[Deploy Lock: ./app migrate --force]
    D --> E[Health Check: GET /up -> 200 OK]
    E --> F[Zero-Downtime Rollout]
    F --> G[Managed Queues + Scheduler + Object Storage]
```

## কখন ব্যবহার করবে, কখন করবে না (Laravel Cloud বনাম Self-Hosted VPS)

| মানদণ্ড | Laravel Cloud | Self-Hosted VPS (Hetzner / DO / BD Cloud) |
| --- | --- | --- |
| সেটআপ সময় | ৫ মিনিট (জিরো সার্ভার ম্যানেজমেন্ট) | ৩০-৬০ মিনিট (systemd, Nginx, SSL, Cron) |
| অটোস্কেলিং ও স্কেল-টু-জিরো | বিল্ট-ইন, পিক ট্র্যাফিকে (যেমন ঈদ ক্যাম্পেইনে **DeshCourier**) দারুণ | ম্যানুয়ালি স্কেল করতে হয় |
| প্রিভিউ এনভায়রনমেন্ট | প্রতি PR-এ অটো প্রিভিউ | নিজে CI/CD বানাতে হয় |
| স্থির কম খরচ (ফিক্সড বাজেট) | ব্যবহারের ওপর বিল | ছোট প্রজেক্টে $5-$10/মাসে ফিক্সড খরচ |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. Laravel Cloud-এ Build ও Deploy কমান্ড

Cloud ড্যাশবোর্ডে তোমার **DeshCourier** এনভায়রনমেন্টের Build Commands বক্সে দাও:

```bash
npm ci && npm run build
go build -o app .
```

যদি Inertia SSR ব্যবহার করো, তবে `npm run build:ssr` চালাও এবং এনভায়রনমেন্ট ভ্যারিয়েবলে `INERTIA_SSR=true` যোগ করো।

Deploy Commands বক্সে দাও:

```bash
./app migrate --force
```

> [!NOTE]
> একাধিক ইনস্ট্যান্স থাকলেও `./app migrate --force` ডেটাবেস লক ধরে নিরাপদে একবারই চলে, আর Laravel Cloud প্রতিটি ডিপ্লয়ে Deploy Commands মাত্র একবার চালায়।

### ২. এনভায়রনমেন্ট ভ্যারিয়েবল সেটআপ

```ini
APP_ENV=production
APP_DEBUG=false
APP_URL=https://deshcourier.com
DATABASE_URL=postgres://app:secret@db.internal/deshcourier

# Laravel Cloud-এর ম্যানেজড কিউ ও শেয়ার্ড ক্যাশ
QUEUE_CONNECTION=cloud
CACHE_STORE=database
FILESYSTEM_DISK=s3
```

> [!WARNING]
> **Laravel Cloud-এ কখনো `SERVER_HOST` বা `SERVER_PORT` সেট করবে না!** Cloud নিজেই পোর্ট ও হোস্ট ইনজেক্ট করে, `APP_KEY` আলাদা করে জেনারেট করে এবং নিজের প্রক্সি অটো-ট্রাস্ট করে। তবে নিজস্ব VPS বা Docker-এ চালালে `SERVER_HOST=0.0.0.0`, `SERVER_PORT=8000` এবং `./app key:generate --show` দিয়ে `APP_KEY` সেট করবে।

### ৩. কিউ, শিডিউলার ও ফাইলস

- **Queues:** Cloud-এ `QUEUE_CONNECTION=cloud` দিলে ম্যানেজড ওয়ার্কার কিউর লোড অনুযায়ী অটো স্কেল হয়। VPS-এ systemd-এর নিচে `./app queue:work` চালাও এবং প্রতি ডিপ্লয়ে `./app queue:restart` রান করো।
- **Scheduler:** Cloud-এর App ক্লাস্টারে **Scheduler** টগল অন করলেই প্রতি মিনিটে `schedule:run` চলবে (স্কেল-টু-জিরো থাকলেও সময়মতো অ্যাপ জাগিয়ে তুলবে!)। একাধিক ইনস্ট্যান্স থাকলে শিডিউল করা টাস্কে `.OnOneRunner()` এবং শেয়ার্ড `CACHE_STORE=database` (বা Valkey/Redis) দিতে ভুলো না।
- **Files:** লোকাল `storage/` প্রতি ডিপ্লয়ে রিসেট হতে পারে, তাই প্রোডাকশনে সবসময় Laravel Cloud Object Storage বা S3/Cloudflare R2 ব্যবহার করো।

### ৪. নিজস্ব VPS-এ ক্রস-কম্পাইল, প্রক্সি ও কানেকশন টিউনিং

Mac থেকে Linux x86 VPS-এ বিল্ড করতে:

```bash
GOOS=linux GOARCH=amd64 go build -o app .
```

বাইনারির পাশে সার্ভারে অবশ্যই `public/`, `storage/` (এবং SSR হলে `bootstrap/ssr/`) ফোল্ডার রাখবে। আর Nginx বা লোড ব্যালেন্সারের পেছনে থাকলে `bootstrap/app.go`-এ `v0.6.0+` ফিল্ড নাম `m.TrustedProxies` ব্যবহার করো:

```go
// bootstrap/app.go
Middleware: func(m *laravel.Middleware, cfg *config.Config) {
	m.TrustedProxies = []string{"10.0.0.0/8"}
},
```

টিউনিং ভ্যারিয়েবল (প্রয়োজনে):
- `SERVER_SHUTDOWN_TIMEOUT=30` (ডিফল্ট ২০ সেকেন্ড, গ্রেসফুল শাটডাউনের জন্য)
- `SERVER_MAX_CONNECTIONS=2048` (ডিফল্ট ৮,১৯২; ৫১২ MB কন্টেইনারে কমিয়ে নিতে পারো)
- `SERVER_BODY_TIMEOUT=120` (ধীর মোবাইল নেটওয়ার্কে বড় আপলোডের জন্য, ডিফল্ট ৬০ সেকেন্ড)

## প্রোডাকশন গটচা ও ডিবাগিং

1. **v0.7.0-এ `ASSET_URL` এখন রানটাইমে কাজ করে:** আগের ভার্সনগুলো `ASSET_URL` ইগনোর করত, কিন্তু `v0.7.0`-এ এটি সেট থাকলে Vite অ্যাসেট ওই CDN URL থেকে লোড হবে! তাই `ASSET_URL` দেওয়ার আগে অবশ্যই `public/build` CDN-এ আপলোড করো, নাহলে CSS/JS ৪0৪ হয়ে যাবে।
2. **v0.6.0-এ `m.Proxies` রিমুভ হয়েছে:** পুরনো গাইড দেখে `m.Proxies` লিখলে কম্পাইল হবে না; এখন এর নাম `m.TrustedProxies`।
3. **`APP_DEBUG=true` রেখে ডিপ্লয় করা:** ভুলেও প্রোডাকশনে `APP_DEBUG=true` রাখবে না, নাহলে এরর পেজে প্যানিক স্ট্যাক ট্রেস পাবলিকলি ফাঁস হবে।
4. **হেলথ চেক রুট:** লোড ব্যালেন্সার সবসময় `GET /up`-এ পয়েন্ট করো; অ্যাপ রেডি হলে এটি `200 OK` দেয়।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ:** তোমার প্রজেক্টের জন্য একটি `deploy-checklist.md` তৈরি করো যাতে Cloud Build/Deploy কমান্ড, `--no-interaction` শিডিউল টেস্ট, `APP_DEBUG=false`, এবং `/up` হেলথ চেক ভেরিফিকেশন যুক্ত থাকে।

> **হিন্ট:** ডিপ্লয়ের আগে লোকালে `go test ./... && npm run build && go build -o app . && ./app schedule:list` চালিয়ে সব কিছু সবুজ আছে কিনা দেখে নাও।

## পরবর্তী ধাপ

সব ফাউন্ডেশন ও প্রোডাকশন কনসেপ্ট শেখা হয়ে গেছে! এবার চলো হাতে-কলমে দুটো সম্পূর্ণ প্রজেক্ট বানাই, শুরু করছি JSON API দিয়ে: [Building a JSON API with Laravel Go](/tracks/laravel-go/building-a-json-api-with-laravel-go)।
