---
id: "migrations-and-the-database-in-laravel-rust"
slug: "migrations-and-the-database-in-laravel-rust"
locale: "bn"
translation_key: "migrations-and-the-database-in-laravel-rust"
title_bn: "Laravel Rust-এ মাইগ্রেশন ও ডেটাবেস: ফরওয়ার্ড-অনলি স্কিমা ও অনলাইন ইনডেক্স"
title_en: "Migrations and the Database in Laravel Rust for Laravel Developers"
summary_bn: "Laravel Rust (v0.7.0)-এর ইউনিফাইড ডেটাবেস API (Transaction ও Connection), ফরওয়ার্ড-অনলি মাইগ্রেশন, কম্পাইল্ড migrations! ম্যাক্রো, অনলাইন কনকারেন্ট ইনডেক্স, সিডার এবং schema:dump-এর সম্পূর্ণ বাংলা গাইড।"
content_type: "guide"
track: "laravel-rust"
category: "database"
tags: ["database", "migrations", "schema", "seeding", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 10
prerequisites: ["getting-started-with-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Migrations"
    url: "https://laravel.com/rust/docs/migrations"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Database"
    url: "https://laravel.com/rust/docs/database"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Schema Builder"
    url: "https://laravel.com/rust/docs/schema"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Seeding"
    url: "https://laravel.com/rust/docs/seeding"
    kind: "official-docs"
  - label: "Laravel Rust Official Upgrade Guide (v0.2.0 & v0.3.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Rust-এ মাইগ্রেশন ও ডেটাবেস: ফরওয়ার্ড-অনলি স্কিমা ও অনলাইন ইনডেক্স

Laravel PHP-তে `Schema::create` আর `$table->foreignId()->constrained()` লেখা আমাদের রক্তে মিশে আছে। Laravel Rust-এ স্কিমা বিল্ডার দেখতে প্রায় হুবহু একরকম, কিন্তু ভেতরের আর্কিটেকচার অনেক বেশি প্রোডাকশন-ফোকাসড: এখানে কোনো `down()` মেথড বা `migrate:rollback` নেই, প্রতিটি মাইগ্রেশন সরাসরি তোমার Rust বাইনারির ভেতরে কম্পাইল হয়, আর ডিফল্টভাবে ট্রানজ্যাকশনের মধ্যে চলে।

> [!NOTE]
> **গুরুত্বপূর্ণ ভার্সন আপডেট (v0.2.0 ও v0.3.0):**
> ইন্টারনেটের পুরনো টিউটোরিয়াল বা ব্লগে (যেমন v0.1-v0.2 সময়ের গাইডে) মাইগ্রেশনে `laravel::db::AnyTransaction` এবং `src/app.rs`-এ ইনলাইন `.with_migrations(laravel::db::migrations!("database/migrations"))` দেখা যেতে পারে। **Laravel Rust v0.3.0-এ `sqlx` ও `Any*` টাইপ সম্পূর্ণ বাদ দেওয়া হয়েছে**। এখন ভেরিফায়েড v0.7.0 সিনট্যাক্স হলো `laravel::db::Transaction<'_>` (এবং নন-ট্রানজ্যাকশনাল মাইগ্রেশনে `laravel::db::Connection`), আর `migrations!` ম্যাক্রো মডিউল লেভেলে ডিক্লেয়ার করতে হয়।

## কী শিখবে

- `laravel make:migration` দিয়ে ট্রানজ্যাকশনাল (`&mut Transaction<'_>`) মাইগ্রেশন লেখা
- কেন `migrate:rollback` নেই এবং প্রোডাকশনে নিরাপদ ফরওয়ার্ড-অনলি চেঞ্জ ও ডেটা ব্যাকফিল করার নিয়ম
- বড় টেবিলে ডাউনটাইম ছাড়া ইনডেক্স বানাতে `&Connection` ও `.online()` ব্যবহার করা
- মডিউল-লেভেল `migrations!`, ফ্রেমওয়ার্ক টেবিল ম্যাক্রো, `#[seeder]` এবং `laravel schema:dump --prune`

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| নতুন মাইগ্রেশন | `php artisan make:migration create_parcels_table` | `laravel make:migration create_parcels_table` |
| মাইগ্রেশন ফাংশন | `up()` ও `down()` | শুধু `pub async fn migrate(tx: &mut Transaction<'_>)` |
| রোলব্যাক | `php artisan migrate:rollback` | নেই (নতুন ফরওয়ার্ড মাইগ্রেশন অথবা লোকালে `migrate:fresh`) |
| ডিপ্লয়ে মাইগ্রেশন ফাইল | সার্ভারে `database/migrations/*.php` থাকতে হয় | বাইনারির ভেতরেই কম্পাইল হয়ে যায় |
| বড় টেবিল ইনডেক্স | কাঁচা `DB::statement` | `migrate(db: &Connection)` + `table.index(...).online()` |
| সিডার | `DatabaseSeeder` ক্লাস | `#[seeder]` অ্যাসিংক ফাংশন (`laravel db:seed`) |
| স্কিমা স্কোয়াশ | `php artisan schema:dump --prune` | `laravel schema:dump --prune` |

```php
// Laravel PHP - database/migrations/2026_12_01_000001_create_parcels_table.php
Schema::create('parcels', function (Blueprint $table) {
    $table->id();
    $table->foreignId('merchant_id')->constrained()->cascadeOnDelete();
    $table->string('tracking_code')->unique();
    $table->bigInteger('cod_amount')->default(0);
    $table->timestamps();
});
```

```rust
// Laravel Rust (v0.7.0) - database/migrations/2026_12_01_000001_create_parcels_table.rs
use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("parcels", |table| {
            table.id();
            table.foreign_id("merchant_id").constrained().cascade_on_delete();
            table.string("tracking_code").unique();
            table.big_integer("cod_amount").default(0);
            table.timestamps();
        })
        .await
}
```

## ফরওয়ার্ড-অনলি মাইগ্রেশন ও স্কোয়াশ লাইফসাইকেল

```mermaid
flowchart LR
    MK["laravel make:migration"] --> RS["database/migrations/*.rs (Flat Folder)"]
    RS --> BIN["src/app.rs: migrations!(fn migrations = ...)"]
    BIN --> MIG["laravel migrate (Transaction wrapped)"]
    MIG -->|অনেক ফাইল জমলে| DUMP["laravel schema:dump --prune"]
    DUMP --> SQL["database/schema/postgres-schema.sql"]
    SQL -->|নতুন DB / Test DB| FAST["দ্রুত স্কিমা লোড + নতুন মাইগ্রেশন রান"]
```

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `migrate(tx: &mut Transaction<'_>)` | ৯৫% সাধারণ টেবিল তৈরি, কলাম যোগ, ফরেন কী ও ব্যাকফিল | PostgreSQL-এ `CREATE INDEX CONCURRENTLY` (ট্রানজ্যাকশনে চলে না) |
| `migrate(db: &Connection)` + `.online()` | লাখো রো-যুক্ত লাইভ `parcels` টেবিলে লক ছাড়া ইনডেক্স বানাতে | ছোট নতুন টেবিল তৈরির সময় (এখানে ট্রানজ্যাকশন রোলব্যাক সুবিধা পাবে না) |
| `laravel migrate:fresh --seed` | লোকাল ডেভেলপমেন্ট ও টেস্ট ডেটাবেসে | প্রোডাকশন সার্ভারে (সব টেবিল ড্রপ করে দেয়!) |
| `laravel schema:dump --prune` | প্রজেক্টে ৫০-১০০+ মাইগ্রেশন জমে টেস্ট ধীর হলে | শুরুর দিকের ছোট প্রজেক্টে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন: DeshCourier ডেটাবেস

### ধাপ ১: `src/app.rs`-এ মাইগ্রেশন ও স্কিমা রেজিস্টার করো (v0.2.0+ নিয়ম)

`migrations!` ম্যাক্রো অবশ্যই মডিউল লেভেলে (ফাংশনের বাইরে) ডিক্লেয়ার করতে হবে:

```rust
// src/app.rs
laravel::db::migrations!(fn migrations = "database/migrations");

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_migrations(migrations())
        .with_schema(laravel::db::schema!("database/schema"))
}
```

> [!WARNING]
> `database/migrations` ফোল্ডারটি অবশ্যই **flat** রাখতে হবে। `database/migrations/archive/` এর মতো সাবফোল্ডারে কোনো ফাইল রাখলে `migrations!` ম্যাক্রো সেটি কম্পাইল করে না, ফলে সেটি কখনোই রান হবে না।

### ধাপ ২: ট্রানজ্যাকশনাল টেবিল মাইগ্রেশন তৈরি ও চালানো

```bash
laravel make:migration create_parcels_table
```

এরপর DeshCourier-এর `parcels` টেবিলের স্কিমা লেখো:

```rust
// database/migrations/2026_12_28_100000_create_parcels_table.rs
use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("parcels", |table| {
            table.id();
            table.foreign_id("merchant_id").constrained().cascade_on_delete();
            table.string("tracking_code").unique();
            table.string("recipient_phone");
            table.big_integer("cod_amount").default(0);
            table.integer("delivery_attempts").default(0);
            table.string("status").default("pending");
            table.timestamp("delivered_at").nullable();
            table.timestamps();

            table.index(["merchant_id", "status"]);
        })
        .await
}
```

PostgreSQL ও SQLite-এ `&mut Transaction<'_>` পুরো মাইগ্রেশন এবং `migrations` টেবিলের এন্ট্রিকে এক ট্রানজ্যাকশনে রাখে, তাই কোনো এরর হলে অর্ধেক পরিবর্তন পড়ে থাকে না। তবে MySQL/MariaDB-তে DDL স্টেটমেন্ট নিজে থেকেই implicit commit করে, তাই MySQL ব্যবহার করলে প্রতি মাইগ্রেশন ফাইলে একটি করে টেবিল পরিবর্তন রাখাই ভালো।

### ধাপ ৩: বড় টেবিলে ডাউনটাইম ছাড়া অনলাইন ইনডেক্স (`&Connection`)

ধরো DeshCourier-এর `parcels` টেবিলে ৫০ লাখ রো আছে এবং তুমি `recipient_phone`-এ ইনডেক্স যোগ করতে চাও। ট্রানজ্যাকশনের বদলে `&Connection` নাও এবং ফাইলটি idempotent রাখো:

```rust
// database/migrations/2026_12_28_110000_index_parcels_recipient_phone.rs
use laravel::db::Connection;

pub async fn migrate(db: &Connection) -> laravel::Result<()> {
    // আগের কোনো কনকারেন্ট বিল্ড ফেল করলে ইনভ্যালিড ইনডেক্স পরিষ্কার করে নাও
    db.query("DROP INDEX CONCURRENTLY IF EXISTS parcels_recipient_phone_index")
        .statement()
        .await?;

    db.schema()
        .alter("parcels", |table| {
            table.index("recipient_phone").online();
        })
        .await?;

    Ok(())
}
```

### ধাপ ৪: ফ্রেমওয়ার্ক টেবিল ম্যাক্রো ও সিডার (`#[seeder]`)

ক্যাশ, কিউ বা সেশন টেবিলের স্কিমা হাতে না লিখে সরাসরি অফিসিয়াল ম্যাক্রো বসিয়ে দাও:

```rust
// database/migrations/0001_01_01_000001_create_cache_table.rs
laravel::cache::tables!();
```

অন্যান্য অফিসিয়াল টেবিল ম্যাক্রো: `laravel::queue::tables!()`, `laravel::session::table!()`, `laravel::auth::tokens_table!()`, `laravel::feature::table!()`, `laravel::workflow::tables!()`।

এবার ঢাকা, চট্টগ্রাম ও সিলেটের হাব সিড করার জন্য `database/seeders/`-এ একটি সিডার লেখো:

```rust
// database/seeders/hubs.rs
use laravel::db::seeder;
use laravel::model::create;
use crate::models::Hub;

#[seeder]
pub async fn hubs() -> laravel::Result<()> {
    for (code, name) in [("DHK-01", "ঢাকা উত্তর হাব"), ("CTG-01", "চট্টগ্রাম হাব"), ("SYL-01", "সিলেট হাব")] {
        create!(Hub { code, name }).await?;
    }
    Ok(())
}
```

রান করার কমান্ডগুলো:

```bash
laravel migrate
laravel migrate:status
laravel db:seed hubs
laravel migrate:fresh --seed
laravel schema:dump --prune
```

> [!TIP]
> `laravel migrate:status` চালালে তুমি শুধু `ran` আর `pending` নয়, বরং অন্য Git ব্রাঞ্চ থেকে আসা `pending, out of order` অথবা ডিলিট হয়ে যাওয়া ফাইলের `ran, not registered` স্ট্যাটাসও স্পষ্ট দেখতে পাবে।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`error[E0432]: unresolved import laravel::db::AnyTransaction`:**
   - **কারণ:** v0.3.0-এর আগের পুরনো গাইড দেখে `AnyTransaction` বা `db::sqlx` ইমপোর্ট করেছ।
   - **সমাধান:** `use laravel::db::Transaction;` (অথবা নন-ট্রানজ্যাকশনাল হলে `Connection`) ব্যবহার করো।

2. **SQLite-এ `unable to open database file` এরর:**
   - **কারণ:** `.env`-এ SQLite URL-এর শেষে `?mode=rwc` দেওয়া হয়নি।
   - **সমাধান:** `DATABASE_URL=sqlite://storage/app/desh_courier.sqlite?mode=rwc` লেখো যাতে প্রথম কানেকশনেই ফাইল তৈরি হয়।

3. **v0.6.0-এ `.constrained()` ভুল টেবিল খুঁজছে (যেমন `feedback` বনাম `feedbacks`):**
   - **কারণ:** v0.6.0-এ ইংরেজি pluralization নিয়ম আপডেট হয়েছে।
   - **সমাধান:** ইরেগুলার বা লিগ্যাসি টেবিলের ক্ষেত্রে `.references("feedbacks")` দিয়ে টেবিলের নাম স্পষ্ট করে দাও।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `create_shipment_events_table` নামে একটি মাইগ্রেশন তৈরি করো যেখানে `id`, `parcel_id` (foreign key + `cascade_on_delete`), `hub_code` (`string`), `note` (`text().nullable()`), `created_at` ও `updated_at` থাকবে এবং `["parcel_id", "created_at"]` এর ওপর একটি কম্পোজিট ইনডেক্স থাকবে।

<details>
<summary>সমাধানের হিন্ট দেখো</summary>

```rust
use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("shipment_events", |table| {
            table.id();
            table.foreign_id("parcel_id").constrained().cascade_on_delete();
            table.string("hub_code");
            table.text("note").nullable();
            table.timestamps();
            table.index(["parcel_id", "created_at"]);
        })
        .await
}
```

</details>

## পরবর্তী ধাপ

মাইগ্রেশন ও ডেটাবেস আয়ত্তে চলে এলে এখন পুরো PHP-to-Rust ম্যাপিং এক পাতায় বুকমার্ক করে রাখো: [PHP থেকে Laravel Rust চিট শিট](/content/cheat-sheet/php-to-laravel-rust-cheat-sheet.md)।
