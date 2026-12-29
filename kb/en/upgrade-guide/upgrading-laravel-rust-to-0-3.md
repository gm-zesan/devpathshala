---
id: "upgrading-laravel-rust-to-0-3"
slug: "upgrading-laravel-rust-to-0-3"
locale: "en"
translation_key: "upgrading-laravel-rust-to-0-3"
title_bn: "Laravel Rust 0.3 আপগ্রেড গাইড: sqlx অপসারণ, ইউনিফায়েড DB API ও 403 TokenMismatch"
title_en: "Upgrading Laravel Rust to 0.3: Every Breaking Change and Its Fix"
summary_bn: "Laravel Rust v0.3.0-এর প্রতিটি ব্রেকিং চেঞ্জ ও ফিক্স: AnyTransaction থেকে Transaction, laravel::db::sqlx অপসারণ এবং CSRF মিসম্যাচে 419-এর বদলে 403 TokenMismatch হ্যান্ডলিং।"
summary_en: "Every breaking change in Laravel Rust v0.3.0 and its exact fix: replacing laravel::db::sqlx and Any* types with unified concrete DB types, and migrating CSRF mismatches from 419 to 403 TokenMismatch."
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

## What You'll Learn

- Why `v0.3.0` replaced `419 Page Expired` with `403 Forbidden`, `TokenMismatch`, and the `X-CSRF-Error: token-mismatch` header.
- How removing `sqlx` in favor of Laravel's unified `laravel::db` driver layer (`tokio-postgres`, `mysql_async`, `rusqlite`) changes database and migration types.
- Exact search terms to update your codebase cleanly in minutes.

## Breaking Change 1: Unified `laravel::db` API and Removal of `sqlx`

In `v0.3.0`, Laravel Rust collapsed the dual `Any*` and generic `Connection<DB>` APIs into one concrete set of types under `laravel::db` and removed `laravel::db::sqlx`.

| Before (`v0.2`) | After (`v0.3+`) |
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

Update migration signatures to take `&mut Transaction<'_>`:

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

## Breaking Change 2: CSRF Mismatches Return `403` with `TokenMismatch`

`PreventRequestForgery` now responds with `403 Forbidden`, the `laravel::http::middleware::TokenMismatch` error, and an `X-CSRF-Error: token-mismatch` header instead of non-standard `419 Page Expired`.

Match `TokenMismatch` in `errors.render` instead of inspecting status `419`:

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

In frontend JavaScript/Inertia listeners, replace `status === 419` checks with `headers["x-csrf-error"] === "token-mismatch"`.

## Upgrade Checklist (What to Search For)

1. Search `src/`, `database/`, and `tests/` for: `AnyConnection`, `AnyTransaction`, `AnyQuery`, `db::sqlx`, `sqlx::`, `connection_for`, `Backend`.
2. Search for: `419` and `Page Expired`.
3. Run `cargo test` to verify every handler and migration compiles cleanly.

> [!NOTE]
> When jumping from `v0.2` directly to `v0.7.0`, apply each version section in order: `v0.3.0` -> `v0.4.0` -> `v0.5.0` -> `v0.6.0` -> `v0.7.0`.

## Next Steps

- Continue to the next release's breaking changes: [Upgrading Laravel Rust to 0.4](/laravel-rust/upgrading-laravel-rust-to-0-4)
