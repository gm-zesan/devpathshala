---
id: "migrations-and-the-database-in-laravel-rust"
slug: "migrations-and-the-database-in-laravel-rust"
locale: "en"
translation_key: "migrations-and-the-database-in-laravel-rust"
title_bn: "Laravel Rust-এ মাইগ্রেশন ও ডেটাবেস: ফরওয়ার্ড-অনলি স্কিমা ও অনলাইন ইনডেক্স"
title_en: "Migrations and the Database in Laravel Rust for Laravel Developers"
summary_bn: "Laravel Rust (v0.7.0)-এর ইউনিফাইড ডেটাবেস API (Transaction ও Connection), ফরওয়ার্ড-অনলি মাইগ্রেশন, কম্পাইল্ড migrations! ম্যাক্রো, অনলাইন কনকারেন্ট ইনডেক্স, সিডার এবং schema:dump-এর সম্পূর্ণ বাংলা গাইড।"
summary_en: "A complete guide to Laravel Rust (v0.7.0) unified database API (Transaction and Connection), forward-only migrations, compiled migrations! macro, online concurrent indexes, seeders, and schema:dump."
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

# Migrations and the Database in Laravel Rust: Forward-only Schema and Online Indexes

Writing `Schema::create` and `$table->foreignId()->constrained()` is second nature for Laravel PHP developers. In Laravel Rust, the Schema Builder looks almost identical, but the underlying architecture is much more production-focused: there is no `down()` method or `migrate:rollback`, every migration is compiled directly into your Rust binary, and they run inside transactions by default.

> [!NOTE]
> **Important Version Updates (v0.2.0 and v0.3.0):**
> Older tutorials or blogs (from the v0.1-v0.2 era) might show `laravel::db::AnyTransaction` in migrations or inline `.with_migrations(laravel::db::migrations!("database/migrations"))` in `src/app.rs`. **In Laravel Rust v0.3.0, sqlx and Any* types were completely removed**. The verified v0.7.0 syntax uses `laravel::db::Transaction<'_>` (and `laravel::db::Connection` for non-transactional migrations), and the `migrations!` macro must be declared at the module level.

## What You Will Learn

- Writing transactional (`&mut Transaction<'_>`) migrations using `laravel make:migration`.
- Why `migrate:rollback` does not exist and the rules for safe forward-only changes and data backfilling in production.
- Using `&Connection` and `.online()` to create indexes on large tables without downtime.
- Module-level `migrations!`, framework table macros, `#[seeder]`, and `laravel schema:dump --prune`.

## Quick Comparison (Laravel PHP vs. Laravel Rust)

| Task | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| New Migration | `php artisan make:migration create_parcels_table` | `laravel make:migration create_parcels_table` |
| Migration Function | `up()` and `down()` | Only `pub async fn migrate(tx: &mut Transaction<'_>)` |
| Rollback | `php artisan migrate:rollback` | None (use new forward migrations or `migrate:fresh` locally) |
| Deploying Migration Files | `database/migrations/*.php` must exist on server | Compiled directly into the binary |
| Large Table Indexes | Raw `DB::statement` | `migrate(db: &Connection)` + `table.index(...).online()` |
| Seeder | `DatabaseSeeder` class | `#[seeder]` async function (`laravel db:seed`) |
| Schema Squash | `php artisan schema:dump --prune` | `laravel schema:dump --prune` |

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

## Forward-only Migrations and Squash Lifecycle

```mermaid
flowchart LR
    MK["laravel make:migration"] --> RS["database/migrations/*.rs (Flat Folder)"]
    RS --> BIN["src/app.rs: migrations!(fn migrations = ...)"]
    BIN --> MIG["laravel migrate (Transaction wrapped)"]
    MIG -->|Too many files| DUMP["laravel schema:dump --prune"]
    DUMP --> SQL["database/schema/postgres-schema.sql"]
    SQL -->|New DB / Test DB| FAST["Fast schema load + run new migrations"]
```

## When to Use (and When Not To)

| Pattern | When to Use | When to Avoid |
| --- | --- | --- |
| `migrate(tx: &mut Transaction<'_>)` | 95% of cases: creating tables, adding columns, foreign keys, and backfills. | PostgreSQL `CREATE INDEX CONCURRENTLY` (cannot run inside a transaction). |
| `migrate(db: &Connection)` + `.online()` | Adding indexes to live tables like `parcels` with millions of rows without locking. | Creating small new tables (you lose transaction rollback benefits here). |
| `laravel migrate:fresh --seed` | Local development and test databases. | Production servers (it drops all tables!). |
| `laravel schema:dump --prune` | When 50-100+ migrations accumulate and slow down tests. | Small, early-stage projects. |

## Step-by-Step Implementation: DeshCourier Database

### Step 1: Register Migrations and Schema in `src/app.rs` (v0.2.0+ Rules)

The `migrations!` macro must be declared at the module level (outside of any function):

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
> The `database/migrations` folder must remain **flat**. If you place files in subfolders like `database/migrations/archive/`, the `migrations!` macro will not compile them, and they will never run.

### Step 2: Create and Run Transactional Table Migrations

```bash
laravel make:migration create_parcels_table
```

Next, define the schema for the DeshCourier `parcels` table:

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

In PostgreSQL and SQLite, `&mut Transaction<'_>` wraps the entire migration and the `migrations` table entry in a single transaction, ensuring no partial changes remain if an error occurs. However, MySQL/MariaDB performs an implicit commit on DDL statements, so when using MySQL, it is best to keep only one table change per migration file.

### Step 3: Online Indexes for Large Tables Without Downtime (`&Connection`)

Suppose the DeshCourier `parcels` table has 5 million rows and you want to add an index to `recipient_phone`. Use `&Connection` instead of a transaction and keep the file idempotent:

```rust
// database/migrations/2026_12_28_110000_index_parcels_recipient_phone.rs
use laravel::db::Connection;

pub async fn migrate(db: &Connection) -> laravel::Result<()> {
    // Clean up invalid indexes if a previous concurrent build failed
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

### Step 4: Framework Table Macros and Seeders (`#[seeder]`)

Instead of writing schemas for cache, queue, or session tables by hand, use the official macros:

```rust
// database/migrations/0001_01_01_000001_create_cache_table.rs
laravel::cache::tables!();
```

Other official table macros include: `laravel::queue::tables!()`, `laravel::session::table!()`, `laravel::auth::tokens_table!()`, `laravel::feature::table!()`, and `laravel::workflow::tables!()`.

Now, write a seeder in `database/seeders/` to seed hubs for Dhaka, Chattogram, and Sylhet:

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

Execution commands:

```bash
laravel migrate
laravel migrate:status
laravel db:seed hubs
laravel migrate:fresh --seed
laravel schema:dump --prune
```

> [!TIP]
> Running `laravel migrate:status` allows you to see more than just `ran` and `pending`. You can also clearly identify `pending, out of order` migrations from other Git branches or `ran, not registered` statuses for files that have been deleted.

## Production Gotchas and Debugging

1. **`error[E0432]: unresolved import laravel::db::AnyTransaction`:**
   - **Cause:** You imported `AnyTransaction` or `db::sqlx` based on an old guide from before v0.3.0.
   - **Solution:** Use `use laravel::db::Transaction;` (or `Connection` for non-transactional migrations).

2. **SQLite `unable to open database file` error:**
   - **Cause:** The `?mode=rwc` flag is missing from the SQLite URL in your `.env`.
   - **Solution:** Set `DATABASE_URL=sqlite://storage/app/desh_courier.sqlite?mode=rwc` so the file is created on the first connection.

3. **v0.6.0 `.constrained()` looking for the wrong table (e.g., `feedback` vs `feedbacks`):**
   - **Cause:** English pluralization rules were updated in v0.6.0.
   - **Solution:** For irregular or legacy tables, explicitly define the table name using `.references("feedbacks")`.

## Try It Yourself

Create a migration named `create_shipment_events_table` for DeshCourier containing `id`, `parcel_id` (foreign key + `cascade_on_delete`), `hub_code` (`string`), `note` (`text().nullable()`), `created_at`, and `updated_at`, along with a composite index on `["parcel_id", "created_at"]`.

<details>
<summary>View Solution Hint</summary>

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

## Next Steps

Once you have mastered migrations and databases, bookmark the full PHP-to-Rust mapping on one page: [PHP to Laravel Rust Cheat Sheet](/content/cheat-sheet/php-to-laravel-rust-cheat-sheet.md).
