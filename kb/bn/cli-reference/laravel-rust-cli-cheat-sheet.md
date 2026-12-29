---
id: "laravel-rust-cli-cheat-sheet"
slug: "laravel-rust-cli-cheat-sheet"
locale: "bn"
translation_key: "laravel-rust-cli-cheat-sheet"
title_bn: "Laravel Rust CLI চিট শিট: php artisan থেকে laravel CLI ও Cargo"
title_en: "Laravel Rust CLI Cheat Sheet: From php artisan to the laravel CLI"
summary_bn: "প্রতিদিনের প্রতিটি php artisan কমান্ডের বিপরীতে Laravel Rust (v0.7.0)-এর laravel CLI, cargo test/fmt/clippy, প্রোডাকশন বাইনারি কমান্ড এবং কাস্টম #[command] লেখার সম্পূর্ণ বাংলা রেফারেন্স।"
content_type: "cli-reference"
track: "laravel-rust"
category: "cli"
tags: ["cli", "artisan", "cargo", "cheat-sheet", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 8
prerequisites: ["getting-started-with-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Console"
    url: "https://laravel.com/rust/docs/console"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Development"
    url: "https://laravel.com/rust/docs/development"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Installation"
    url: "https://laravel.com/rust/docs/installation"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Migrations"
    url: "https://laravel.com/rust/docs/migrations"
    kind: "official-docs"
---

# Laravel Rust CLI চিট শিট: `php artisan` থেকে `laravel` CLI ও Cargo

Laravel PHP-তে আমরা সব কাজ `php artisan` দিয়ে করি। Laravel Rust-এ কাজটি পরিষ্কারভাবে তিন ভাগে ভাগ হয়েছে:
- **লোকাল অ্যাপ কমান্ড:** `laravel <command>` (যেমন `laravel migrate`, `laravel queue:work`)
- **CI বা CLI ছাড়া পরিবেশে:** `cargo run -- <command>`
- **প্রোডাকশন সার্ভারে:** কম্পাইল করা বাইনারি সরাসরি (`./desh-courier migrate --force`)
- **টেস্ট, ফরম্যাট ও লিন্টিং:** `cargo test`, `cargo fmt`, `cargo clippy --all-targets`

## কী শিখবে

- সেটআপ, লোকাল ডেভ, ডেটাবেস, কিউ, শিডিউলার, টেস্ট ও প্রোডাকশনের প্রতিটি `artisan` -> `laravel` CLI ম্যাপিং
- কোন `artisan` কমান্ডগুলো Laravel Rust-এ নেই (`migrate:rollback`, `make:model`) এবং কেন
- `src/console/`-এ `#[command]` ও `clap` অ্যাট্রিবিউট দিয়ে DeshCourier-এর নিজস্ব CLI কমান্ড তৈরি

## কোথায় কোন কমান্ড রানার ব্যবহার করবে

```mermaid
flowchart TD
    CMD["তুমি একটি অ্যাপ কমান্ড চালাতে চাও (যেমন migrate বা route:list)"]
    CMD -->|লোকাল ডেভ মেশিন| LOC["laravel migrate"]
    CMD -->|CI / Docker যেখানে laravel CLI নেই| CI["cargo run -- migrate"]
    CMD -->|প্রোডাকশন Linux সার্ভার| PROD["./desh-courier migrate --force"]
    CMD -->|টেস্ট / লিন্ট / ফরম্যাট| CRG["cargo test / cargo fmt / cargo clippy --all-targets"]
```

## সহজ তুলনা (Laravel PHP Artisan বনাম Laravel Rust CLI)

### ১. সেটআপ ও লোকাল ডেভেলপমেন্ট

| Laravel PHP | Laravel Rust (v0.7.0) | নোট |
| --- | --- | --- |
| `laravel new desh-courier` | `laravel new desh-courier --rust` | `--rust` না দিলে ইন্টারঅ্যাকটিভভাবে জিজ্ঞেস করবে |
| `php artisan --version` | `laravel --version` | অবশ্যই `Laravel CLI` দিয়ে শুরু হতে হবে |
| `php artisan key:generate` | `laravel key:generate` | নতুন অ্যাপে আগে থেকেই কী সেট থাকে |
| `composer run dev` | `laravel dev` | সার্ভার + queue worker + Vite Plus একসাথে |
| `php artisan serve` | `laravel serve` | শুধু HTTP সার্ভার চালাতে |
| `php artisan list` | `laravel list` | সব কমান্ডের তালিকা |
| `php artisan help route:list` | `laravel help route:list` | নির্দিষ্ট কমান্ডের হেল্প |
| `php artisan route:list` | `laravel route:list --handler=parcels -v` | `-v`, `--path=`, `--handler=`, `--json` সাপোর্ট করে |
| `php artisan reverb:start` | `laravel reverb:start` | WebSocket সার্ভার (`reverb` ফিচার চালু থাকলে) |

### ২. ডেটাবেস, কিউ ও শিডিউলার

| Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- |
| `php artisan make:migration create_hubs_table` | `laravel make:migration create_hubs_table` |
| `php artisan migrate` | `laravel migrate` (`--database reporting`) |
| `php artisan migrate:status` | `laravel migrate:status` |
| `php artisan migrate:fresh --seed` | `laravel migrate:fresh --seed` |
| `php artisan db:seed --class=HubSeeder` | `laravel db:seed hubs` |
| `php artisan schema:dump --prune` | `laravel schema:dump --prune` |
| `php artisan queue:work --queue=high,default` | `laravel queue:work --queue=high,default --concurrency=8` |
| `php artisan queue:failed / retry all` | `laravel queue:failed` / `laravel queue:retry all` |
| `php artisan queue:forget / flush --hours=48` | `laravel queue:forget {id}` / `laravel queue:flush --hours=48` |
| `php artisan queue:pause / continue` | `laravel queue:pause emails` / `laravel queue:continue emails` |
| `php artisan schedule:work / list` | `laravel schedule:work` / `laravel schedule:list` |

### ৩. টেস্ট, কোড কোয়ালিটি ও প্রোডাকশন

| Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- |
| `php artisan test --filter=parcels` | `cargo test parcels` |
| `vendor/bin/pint` | `cargo fmt` |
| `vendor/bin/phpstan` | `cargo clippy --all-targets` |
| ফ্রন্টএন্ড টাইপচেক ও লিন্ট | `npm run types:check` ও `npm run check` (`check:fix`) |
| `composer install --no-dev` | `npm run build && cargo build --release` |

```php
// Laravel PHP - app/Console/Commands/FlagOverdueParcels.php
protected $signature = 'parcels:flag-overdue {--hours=48}';
public function handle(): int {
    $this->info("Flagged overdue parcels.");
    return self::SUCCESS;
}
```

```rust
// Laravel Rust (v0.7.0) - src/console/flag_overdue_parcels.rs
use laravel::console::{Console, command};

/// ৪৮ ঘণ্টার বেশি আটকে থাকা পার্সেল ফ্ল্যাগ করো।
#[command("parcels:flag-overdue")]
pub async fn flag_overdue_parcels(
    /// কত ঘণ্টা পার হলে পার্সেল ওভারডিউ ধরা হবে।
    #[arg(long, default_value_t = 48)]
    hours: i64,
    console: &mut Console,
) -> laravel::Result<()> {
    // এখানে ওভারডিউ পার্সেল কোয়েরি ও আপডেট করো...
    console.success(format!("{hours} ঘণ্টার বেশি আটকে থাকা পার্সেল ফ্ল্যাগ করা হয়েছে।"));
    Ok(())
}
```

## কখন ব্যবহার করবে, কখন করবে না

| কমান্ড | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `laravel queue:work --concurrency=8` | I/O-heavy জব (SMS, ইমেইল, ওয়েবহুক) এক প্রসেসে প্যারালাল চালাতে | CPU-heavy ভিডিও এনকোডিংয়ে অযথা বিশাল concurrency দেওয়া |
| `cargo clean --workspace` | শুধু বর্তমান প্রজেক্টের বিল্ড আর্টিফ্যাক্ট পরিষ্কার করতে | যখন তুমি পুরো শেয়ার্ড ক্যাশ মুছতে চাও |
| `cargo clean` (ফ্ল্যাগ ছাড়া) | `rustup update` করার পর পুরনো টুলচেইন ক্যাশ পরিষ্কার করতে | নিয়মিত কাজের মাঝে (সব Laravel Rust অ্যাপের ক্যাশ মুছে যাবে!) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন: কাস্টম DeshCourier কমান্ড

`src/console/` ফোল্ডারে `#[command]` অ্যাট্রিবিউট দিয়ে যেকোনো অ্যাসিংক ফাংশন লিখলেই Laravel সেটি অটোমেটিক ডিসকভার করে। ফাংশনের doc comment (`///`) হয়ে যায় কমান্ডের বর্ণনা, আর প্রতিটি প্যারামিটার `clap` দিয়ে টাইপ-সেফভাবে পার্স হয়!

```bash
laravel parcels:flag-overdue --hours=72
laravel parcels:flag-overdue --help
```

> [!NOTE]
> **কোনগুলো PHP থেকে আসেনি?**
> - **`migrate:rollback` নেই:** মাইগ্রেশন ফরওয়ার্ড-অনলি।
> - **`make:model` / `make:controller` নেই:** অফিসিয়াল ডক্সে এখন পর্যন্ত `make:` কমান্ডের মধ্যে শুধু `laravel make:migration` রয়েছে। মডেল, হ্যান্ডলার, জব ও কমান্ড সাধারণ Rust ফাইল হিসেবে তৈরি করো।
> - **v0.6.0 ব্রেকিং নোট:** কাস্টম isolatable কমান্ডে লক এক্সপায়ারি মেথডের নাম `isolation_lock_expires_at` থেকে বদলে **`isolated_for`** হয়েছে।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **CI পাইপলাইনে `laravel: command not found`:**
   - **কারণ:** GitHub Actions বা Docker ইমেজে `~/.laravel/bin` ইনস্টল করা নেই।
   - **সমাধান:** CI-তে `laravel` CLI ছাড়াই `cargo run -- route:list` বা `cargo run -- migrate --force` চালাও।

2. **`laravel --version` দেখাচ্ছে `Laravel Installer 5.x`:**
   - **কারণ:** পুরনো Composer ইনস্টলার বা Herd PATH-এ আগে রয়েছে।
   - **সমাধান:** `~/.laravel/bin`-কে PATH-এর শীর্ষে বসাও যেন `Laravel CLI` প্রিন্ট হয়।

3. **`laravel dev`-এ শুধু একটা প্রসেস আলাদা চালাতে চাও:**
   - **সমাধান:** আলাদা টার্মিনালে `npm run dev:server`, `npm run dev:queue` অথবা `npm run dev:vite` চালানো যায়।

## নিজে চেষ্টা করো

`src/console/hub_summary.rs` ফাইলে `hubs:summary` নামে একটি কমান্ড লেখো যা অপশনাল `--zone` (`Option<String>`) ফ্ল্যাগ নেবে এবং `console.info(...)` দিয়ে DeshCourier হাবের সারসংক্ষেপ প্রিন্ট করবে। তারপর `laravel hubs:summary --help` চালিয়ে আউটপুট দেখো।

<details>
<summary>সমাধানের হিন্ট দেখো</summary>

```rust
use laravel::console::{Console, command};

/// DeshCourier হাবগুলোর দৈনিক সারসংক্ষেপ দেখাও।
#[command("hubs:summary")]
pub async fn hub_summary(
    /// নির্দিষ্ট জোনের নাম (যেমন dhaka)।
    #[arg(long)]
    zone: Option<String>,
    console: &mut Console,
) -> laravel::Result<()> {
    let label = zone.as_deref().unwrap_or("সব জোন");
    console.info(format!("{label}-এর হাব সারসংক্ষেপ তৈরি হচ্ছে..."));
    Ok(())
}
```

</details>

## পরবর্তী ধাপ

Batch 1-এর ৭টি কোর ফাউন্ডেশন গাইড শেষ! এখন দ্রুত বাস্তব সমস্যা সমাধানের জন্য আমাদের ১৬টি ভেরিফায়েড Quick Tips দেখে নাও, শুরু করো: [সঠিক laravel CLI যাচাই করো](/content/quick-tip/tip-which-laravel.md)।
