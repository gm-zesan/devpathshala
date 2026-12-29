---
id: "getting-started-with-laravel-rust"
slug: "getting-started-with-laravel-rust"
locale: "bn"
translation_key: "getting-started-with-laravel-rust"
title_bn: "Laravel Rust দিয়ে শুরু: ইনস্টলেশন থেকে প্রথম DeshCourier অ্যাপ"
title_en: "Getting Started with Laravel Rust: Install and Build Your First App"
summary_bn: "Laravel PHP ডেভেলপারদের জন্য Laravel Rust (v0.7.0) ইনস্টলেশন, নতুন laravel CLI সেটআপ, PostgreSQL বা SQLite কানেকশন এবং প্রথম DeshCourier প্রজেক্ট চালানোর সম্পূর্ণ বাংলা গাইড।"
content_type: "start-here"
track: "laravel-rust"
category: "getting-started"
tags: ["getting-started", "installation", "cli", "laravel-rust", "php-to-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 7
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Installation"
    url: "https://laravel.com/rust/docs/installation"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Development"
    url: "https://laravel.com/rust/docs/development"
    kind: "official-docs"
  - label: "laravel/rust v0.7.0 Release"
    url: "https://github.com/laravel/rust/releases/tag/v0.7.0"
    kind: "release-notes"
  - label: "laravel-rust on crates.io"
    url: "https://crates.io/crates/laravel-rust"
    kind: "registry"
---

# Laravel Rust দিয়ে শুরু: ইনস্টলেশন থেকে প্রথম DeshCourier অ্যাপ

তুমি যদি আগে থেকেই Laravel PHP দিয়ে প্রোডাকশন অ্যাপ বানিয়ে থাকো, তাহলে Laravel Rust-এর ৮০% ওয়ার্কফ্লো তোমার কাছে একদম চেনা লাগবে। এখানেও `.env` ফাইল আছে, `laravel new` দিয়ে প্রজেক্ট তৈরি হয়, মাইগ্রেশন আছে, আর ডেভেলপমেন্টে একটা কমান্ডেই পুরো স্ট্যাক চলে। পার্থক্য শুধু ভেতরের ইঞ্জিনে: PHP-FPM-এর জায়গায় আছে **Axum + Tokio** ভিত্তিক কম্পাইল্ড Rust বাইনারি, আর `php artisan`-এর জায়গা নিয়েছে নতুন ইউনিফাইড `laravel` CLI।

> [!NOTE]
> এই গাইডের প্রতিটি কমান্ড ও API **Laravel Rust v0.7.0** (প্রকাশিত ২৭ ডিসেম্বর ২০২৬) এবং অফিসিয়াল `laravel.com/rust/docs` থেকে যাচাই করা। Laravel Rust এখনো 1.0-পূর্ববর্তী বিটা ভার্সনে আছে, তাই প্রোজেক্ট তৈরি করতে **Rust 1.99 বা তার পরের ভার্সন** দরকার।

## কী শিখবে

- Rust 1.99+, Node.js LTS, Git এবং নতুন `laravel` CLI সঠিকভাবে ইনস্টল ও PATH কনফ্লিক্ট সমাধান করা
- `laravel new desh-courier --rust` দিয়ে আমাদের রিয়েল-ওয়ার্ল্ড **DeshCourier** (পার্সেল ও COD ট্র্যাকিং) অ্যাপ স্ক্যাফোল্ড করা
- PostgreSQL বা SQLite (`?mode=rwc`) সেটআপ করে প্রথম মাইগ্রেশন ও `laravel dev` চালানো
- Cargo-এর শেয়ার্ড বিল্ড ক্যাশ বুঝে ডিস্ক স্পেস বাঁচানো এবং প্রোডাকশন রিলিজ বিল্ড তৈরি করা

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) | মূল পার্থক্য |
| --- | --- | --- | --- |
| রানটাইম ও প্যাকেজ | PHP 8.3+ ও Composer | Rust 1.99+ (`rustup`) ও Cargo | সরাসরি নেটিভ বাইনারিতে কম্পাইল হয় |
| নতুন প্রজেক্ট | `laravel new desh-courier` | `laravel new desh-courier --rust` | একই CLI দিয়ে Rust বা PHP বেছে নেওয়া যায় |
| রুট নেমস্পেস / ইমপোর্ট | `App\Models\Parcel` | `app::models::Parcel` | ফোল্ডারের নাম যাই হোক, লাইব্রেরি crate সবসময় `app` |
| লোকাল ডেভ সার্ভার | `composer run dev` | `laravel dev` | সার্ভার, queue worker ও Vite Plus একসাথে চলে |
| মাইগ্রেশন রান | `php artisan migrate` | `laravel migrate` | কম্পাইল্ড ফরওয়ার্ড-অনলি মাইগ্রেশন |
| প্রোডাকশন বিল্ড | `composer install --no-dev` | `npm run build && cargo run --release` | সার্ভারে PHP বা Cargo ছাড়াই এক বাইনারি চলে |

```php
// Laravel PHP - routes/web.php
use Illuminate\Support\Facades\Route;

Route::get('/health-info', function () {
    return ['service' => 'DeshCourier', 'status' => 'ok'];
});
```

```rust
// Laravel Rust (v0.7.0) - src/routes/web.rs
use laravel::prelude::*;
use serde_json::json;

pub fn routes(route: &mut Router) {
    route.get("/health-info", async || {
        Json(json!({ "service": "DeshCourier", "status": "ok" }))
    });
}
```

## `laravel dev` ভেতরে কীভাবে কাজ করে

লোকাল ডেভেলপমেন্টে `laravel dev` একসাথে তিনটি প্রসেস চালায় এবং ফাইল সেভ করলে স্বয়ংক্রিয়ভাবে রিবিল্ড ও ব্রাউজার রিফ্রেশ করে।

```mermaid
flowchart LR
    DEV["laravel dev"] --> SRV["Rust HTTP Server (127.0.0.1:8000)"]
    DEV --> QUEUE["Queue Worker (Async Tokio)"]
    DEV --> VITE["Vite Plus (Frontend HMR)"]
    SRC["src/ বা .env সেভ"] -->|Auto rebuild + restart| SRV
    SRC -->|Auto restart| QUEUE
    RES["resources/ এডিট"] -->|Instant HMR| VITE
```

## কখন ব্যবহার করবে, কখন করবে না

| পরিস্থিতি | Laravel PHP বেছে নাও | Laravel Rust বেছে নাও |
| --- | --- | --- |
| দ্রুত MVP ও বিশাল ইকোসিস্টেম (Filament, Spatie প্যাকেজ) | সেরা পছন্দ | এখনো ইকোসিস্টেম ছোট ও বিটা পর্যায়ে |
| হাই-কনকারেন্সি ওয়েবহুক, পার্সেল ট্র্যাকিং API, কম RAM সার্ভার | Octane ছাড়া মেমোরি বেশি লাগে | অল্প থ্রেডে হাজারো কনকারেন্ট রিকোয়েস্ট সামলায় |
| কম্পাইল-টাইম টাইপ সেফটি ও জিরো-নাল বাগ | PHPStan দিয়ে আংশিক পাওয়া যায় | কম্পাইলার নিজেই বাগ ধরে দেয় |
| টিমে কেউ Rust জানে না ও ডেডলাইন ১ সপ্তাহ | নিরাপদ পছন্দ | লার্নিং কার্ভের জন্য সময় রাখতে হবে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ধাপ ১: Rust, Node.js ও Git ইনস্টল করো

Laravel Rust চালাতে তোমার মেশিনে **Rust 1.99+**, **Node.js LTS** (Vite ফ্রন্টএন্ড বিল্ডের জন্য) এবং **Git** থাকতে হবে।

```bash
# macOS / Linux-এ rustup দিয়ে Rust ইনস্টল
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# আগে থেকে Rust থাকলে আপডেট করে নাও
rustup update
rustc --version
```

Windows-এ থাকলে [rustup.rs](https://rustup.rs) থেকে অফিশিয়াল ইনস্টলার ডাউনলোড করো।

### ধাপ ২: নতুন Laravel CLI ইনস্টল ও যাচাই করো

```bash
# macOS / Linux
curl -fsSL https://laravel.com/install.sh | sh
```

Windows PowerShell-এ:

```powershell
powershell -ExecutionPolicy Bypass -c "irm https://laravel.com/install.ps1 | iex"
```

ইনস্টলার বাইনারিটি `~/.laravel/bin` ফোল্ডারে রাখে। নতুন টার্মিনাল খুলে নিশ্চিত করো সঠিক `laravel` বাইনারি চলছে কিনা:

```bash
laravel --version
# আউটপুট অবশ্যই "Laravel CLI ..." দিয়ে শুরু হতে হবে
```

> [!WARNING]
> তোমার মেশিনে যদি **Laravel Herd** বা পুরনো Composer-ভিত্তিক `laravel/installer` থাকে, তবে টার্মিনাল ভুল `laravel` কমান্ড চালাতে পারে। `which -a laravel` (macOS/Linux) অথবা `Get-Command laravel -All` (Windows) চালিয়ে চেক করো এবং তোমার শেল প্রোফাইলে (`~/.zshrc` বা `~/.bashrc`) `~/.laravel/bin`-কে অন্যগুলোর আগে (বা নিচে নতুন PATH লাইন হিসেবে) রাখো।

### ধাপ ৩: DeshCourier অ্যাপ তৈরি করো

```bash
laravel new desh-courier --rust
cd desh-courier
```

তুমি চাইলে `--rust` ছাড়াই `laravel new desh-courier` দিতে পারো, তখন CLI ইন্টারঅ্যাকটিভভাবে ভাষা জানতে চাইবে।

> [!TIP]
> প্রজেক্ট ফোল্ডারের নাম `desh-courier` হলেও তোমার অ্যাপের Rust লাইব্রেরির নাম সবসময় `app`। তাই টেস্ট বা এক্সটার্নাল ফাইল থেকে ইমপোর্ট করতে হবে `app::models::Parcel` হিসেবে (আর লাইব্রেরির ভেতরে সাধারণ `crate::models::Parcel` কাজ করে)।

### ধাপ ৪: ডেটাবেস সেটআপ ও মাইগ্রেশন চালাও

`.env` ফাইলে PostgreSQL (প্রোডাকশনের জন্য সেরা) অথবা SQLite (দ্রুত লোকাল টেস্টের জন্য) কনফিগার করো।

```ini
# অপশন ১: PostgreSQL
DB_CONNECTION=postgres
DATABASE_URL=postgres://postgres@127.0.0.1/desh_courier

# অপশন ২: SQLite (?mode=rwc দিলে ফাইল না থাকলে নিজেই তৈরি করে নেবে)
DB_CONNECTION=sqlite
DATABASE_URL=sqlite://storage/app/desh_courier.sqlite?mode=rwc
```

এরপর মাইগ্রেশন চালাও:

```bash
laravel migrate
```

PostgreSQL বা MySQL-এ ডেটাবেস আগে থেকে তৈরি না থাকলে `laravel migrate` নিজেই তৈরি করার অনুমতি চাইবে (স্ক্রিপ্টে `--force` দিলে প্রশ্ন ছাড়াই তৈরি করবে)।

### ধাপ ৫: লোকাল ডেভেলপমেন্ট ও হেলথ চেক চালু করো

```bash
laravel dev
```

এবার ব্রাউজারে `http://127.0.0.1:8000` খুললেই তোমার DeshCourier অ্যাপ লাইভ! প্রোডাকশন মনিটরিং বা লোড ব্যালেন্সারের জন্য `src/app.rs`-এ বিল্ট-ইন হেলথ চেক রাউট যোগ করে রাখতে পারো:

```rust
// src/app.rs
Application::configure()
    .with_routing(|routing, _| {
        routing
            .web(routes::web::routes)
            .api(routes::api::routes)
            .health("/up");
    })
```

প্রোডাকশনে ডিপ্লয় করার আগে `.env`-এ `APP_ENV=production` এবং `APP_DEBUG=false` নিশ্চিত করে এই দুটি কমান্ড চালাও:

```bash
npm run build
cargo run --release
```

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`laravel new`-এ `--rust` ফ্ল্যাগ কাজ করছে না বা `Unknown option` এরর আসছে:**
   - **কারণ:** Composer বা Herd-এর পুরনো `laravel` বাইনারি চলছে।
   - **সমাধান:** `which -a laravel` দিয়ে পথ দেখো, পুরনো Composer ইনস্টলার না লাগলে `composer global remove laravel/installer` চালাও এবং `~/.laravel/bin` PATH-এ আগে দাও।

2. **`cargo clean` চালানোর পর সব প্রজেক্টের বিল্ড স্লো হয়ে গেছে:**
   - **কারণ:** নতুন Laravel Rust প্রজেক্টে `.cargo/config.toml` শেয়ার্ড বিল্ড ক্যাশ (`~/.cargo/build/laravel-rust`) ব্যবহার করে। শুধু `cargo clean` দিলে মেশিনের *সব* Laravel Rust অ্যাপের ক্যাশ মুছে যায়।
   - **সমাধান:** শুধু বর্তমান প্রজেক্ট পরিষ্কার করতে `cargo clean --workspace` অথবা আগে দেখতে `cargo clean --dry-run` ব্যবহার করো।

3. **`APP_DEBUG=true` রেখে লাইভ সার্ভারে ডিপ্লয় করা:**
   - **কারণ:** ডেভেলপমেন্ট `.env` কপি করে প্রোডাকশনে নেওয়া।
   - **সমাধান:** ডিবাগ মোড চালু থাকলে যেকোনো এররে রাউট, রিকোয়েস্ট ও ইন্টারনাল কজ সবার সামনে চলে আসে। প্রোডাকশনে অবশ্যই `APP_DEBUG=false` সেট করো।

## নিজে চেষ্টা করো

তোমার মেশিনে `desh-courier` নামে একটি নতুন Laravel Rust প্রজেক্ট তৈরি করো, SQLite (`?mode=rwc`) কনফিগার করে `laravel migrate` চালাও, `src/app.rs`-এ `.health("/up")` যোগ করো, আর `laravel route:list` চালিয়ে `/up` রাউটটি তালিকায় দেখা যাচ্ছে কিনা যাচাই করো।

<details>
<summary>সমাধানের হিন্ট দেখো</summary>

1. `laravel new desh-courier --rust && cd desh-courier`
2. `.env`-এ `DB_CONNECTION=sqlite` এবং `DATABASE_URL=sqlite://storage/app/desh_courier.sqlite?mode=rwc` বসাও।
3. `laravel migrate` চালিয়ে `src/app.rs`-এ `.health("/up")` যোগ করো।
4. `laravel route:list` চালালে `GET /up` দেখাবে।

</details>

## পরবর্তী ধাপ

সেটআপ হয়ে গেলে এখন চলো দেখি একজন Laravel PHP ডেভেলপারের জন্য Rust-এর ঠিক কোন ৬টি বেসিক জানলেই কাজ শুরু করা যায়: [Laravel ডেভেলপারদের জন্য Rust বেসিকস](/content/start-here/rust-basics-for-laravel-developers.md)।
