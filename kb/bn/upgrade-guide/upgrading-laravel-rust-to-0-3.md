---
id: "upgrading-laravel-rust-to-0-3"
slug: "upgrading-laravel-rust-to-0-3"
locale: "bn"
translation_key: "upgrading-laravel-rust-to-0-3"
title_bn: "Laravel Rust 0.3 আপগ্রেড গাইড: sqlx অপসারণ, ইউনিফায়েড DB API ও 403 TokenMismatch"
title_en: "Upgrading Laravel Rust to 0.3: Every Breaking Change and Its Fix"
summary_bn: "Laravel Rust v0.3.0-এর প্রতিটি ব্রেকিং চেঞ্জ ও ফিক্স: AnyTransaction থেকে Transaction, laravel::db::sqlx অপসারণ এবং CSRF মিসম্যাচে 419-এর বদলে 403 TokenMismatch হ্যান্ডলিং।"
content_type: "upgrade-guide"
track: "laravel-rust"
category: "upgrading"
tags: ["upgrading", "breaking-changes", "v0.3.0", "database", "csrf", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "laravel/rust-framework v0.7.0 - docs/upgrade.md (v0.3.0)"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/upgrade.md#v0-3-0"
    kind: "release-notes"
---

## কী শিখবে

- কেন `v0.3.0`-তে CSRF টোকেন মিসম্যাচ `419 Page Expired`-এর বদলে `403 Forbidden` + `TokenMismatch` + `X-CSRF-Error: token-mismatch` হেডার রিটার্ন করে।
- `sqlx` অপসারণ করে ইউনিফায়েড `laravel::db` ড্রাইভার লেয়ার (`tokio-postgres`, `mysql_async`, `rusqlite`) আসায় কোন কোন টাইপ বদলাতে হবে।
- তোমার কোডবেসে কী কী সার্চ করে ১-২ মিনিটে মাইগ্রেশন ও এরর হ্যান্ডলার আপডেট করবে।

## ব্রেকিং চেঞ্জ ১: ইউনিফায়েড `laravel::db` API এবং `sqlx` অপসারণ

`v0.3.0`-এ Laravel Rust আলাদা `Any*` এবং জেনেরিক `Connection<DB>` টাইপগুলো ভেঙে একটি একক কংক্রিট সেট তৈরি করেছে এবং `laravel::db::sqlx` সরিয়ে দিয়েছে।

| পুরনো (`v0.2`) | নতুন (`v0.3+`) |
| --- | --- |
| `laravel::db::AnyConnection` | `laravel::db::Connection` |
| `laravel::db::AnyTransaction<'_>` | `laravel::db::Transaction<'_>` |
| `laravel::db::AnyQuery<'_>` | `laravel::db::Query<'_>` |
| `laravel::db::AnyRow` | `laravel::db::Row` |
| `laravel::db::AnyQueryResult` | `laravel::db::QueryResult` |
| `laravel::db::connection_for::<DB>(name)` | `laravel::db::connection(name)` |
| `laravel::db::sqlx::AssertSqlSafe` | `laravel::db::AssertSqlSafe` |
| `laravel::db::sqlx::Error` | `laravel::db::DatabaseError` |
| `sqlx::postgres::PgConnectOptions` | `laravel::config::database::PostgresOptions` |

মাইগ্রেশন ফাইলের সিগনেচার আপডেট করো:

```rust
// Before (v0.2)
// use laravel::db::AnyTransaction;
// pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()>

// After (v0.3+ / v0.7.0)
use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("parcels", |table| {
            table.id();
            table.string("tracking_code").unique();
            table.timestamps();
        })
        .await
}
```

## ব্রেকিং চেঞ্জ ২: CSRF মিসম্যাচে `419`-এর বদলে `403` ও `TokenMismatch`

নন-স্ট্যান্ডার্ড `419 Page Expired` সরিয়ে `PreventRequestForgery` এখন `403 Forbidden`, `laravel::http::middleware::TokenMismatch` এরর, এবং `X-CSRF-Error: token-mismatch` হেডার পাঠায়।

Inertia ফর্ম এক্সপায়ার হ্যান্ডল করতে `src/app.rs`-এ `status == 419` না দেখে `TokenMismatch` ম্যাচ করো:

```rust
// src/app.rs
use laravel::http::middleware::TokenMismatch;
use laravel::prelude::*;

Application::configure()
    .with_errors(|errors, _| {
        errors.render(|_: &TokenMismatch, request, _| {
            if request.header("X-Inertia").is_some() {
                return Some(
                    Redirect::back()
                        .status(303)
                        .with("status", "The page expired. Please try again."),
                );
            }

            None
        });
    })
```

ফ্রন্টএন্ডে যেখানে `response.status === 419` চেক ছিল, সেখানে `headers["x-csrf-error"] === "token-mismatch"` চেক করো।

## আপগ্রেড চেকলিস্ট (কী সার্চ করবে)

1. `src/`, `database/`, এবং `tests/`-এ সার্চ করো: `AnyConnection`, `AnyTransaction`, `AnyQuery`, `db::sqlx`, `sqlx::`, `connection_for`, `Backend`।
2. সার্চ করো: `419` এবং `Page Expired`।
3. শেষে `cargo test` চালিয়ে সব কম্পাইল ও পাস করছে কিনা নিশ্চিত করো।

> [!NOTE]
> তুমি যদি সরাসরি `v0.2` থেকে `v0.7.0`-এ আপগ্রেড করছ, তবে `v0.3.0` -> `v0.4.0` -> `v0.5.0` -> `v0.6.0` -> `v0.7.0` ক্রমানুসারে প্রতিটি ধাপ প্রয়োগ করো।

## পরবর্তী ধাপ

- পরের ধাপের ব্রেকিং চেঞ্জ দেখতে পড়ো: [Laravel Rust 0.4 আপগ্রেড গাইড](/laravel-rust/upgrading-laravel-rust-to-0-4)
