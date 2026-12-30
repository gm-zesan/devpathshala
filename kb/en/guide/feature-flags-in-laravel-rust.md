---
id: "feature-flags-in-laravel-rust"
slug: "feature-flags-in-laravel-rust"
locale: "en"
translation_key: "feature-flags-in-laravel-rust"
title_bn: "Laravel Rust-এ ফিচার ফ্ল্যাগ: #[flag], স্কোপড রোলআউট ও Lottery পার্সেন্টেজ"
title_en: "Feature Flags in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::feature::table!(), #[flag] ম্যাক্রো, মার্চেন্ট-স্কোপড রোলআউট, Lottery::odds() পার্সেন্টেজ এবং টেস্টে ফ্ল্যাগ ওভাররাইড শেখো।"
summary_en: "Roll out features safely in Laravel Rust (v0.7.0) with laravel::feature::table!(), the #[flag] attribute, per-user scoped storage, and Lottery::odds() percentage rollouts."
content_type: "guide"
track: "laravel-rust"
category: "tooling"
tags: ["feature-flags", "pennant", "rollout", "lottery", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["migrations-and-the-database-in-laravel-rust", "typed-models-for-eloquent-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Feature Flags"
    url: "https://laravel.com/rust/docs/feature-flags"
    kind: "official-docs"
---

## What You Will Learn

- Creating the persistent `features` table in one line with `laravel::feature::table!()`.
- Defining scoped flags with `#[flag]` and gradual percentage rollouts via `Lottery::odds(1, 10).draw()` so each merchant stays consistently in or out.
- Managing flags safely across deployments without breaking existing stored rows.

## Quick Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP (Pennant) | Laravel Rust (v0.7.0 Built-in) |
|---|---|---|
| Table migration | `vendor:publish --tag=pennant-migrations` | `laravel::feature::table!();` |
| Define flag | `Feature::define('same-day', fn (User $u) => ...)` | `#[flag] pub fn same_day(user: &User) -> bool { ... }` |
| Percentage rollout | `Lottery::odds(1, 10)` | `Lottery::odds(1, 10).draw()` |

## Feature Flag Resolution Flow

```mermaid
flowchart LR
    A["Check flag for Merchant"] --> B{"Stored (name, scope) in features table?"}
    B -->|"Yes"| C["Return stored value (sticky)"]
    B -->|"No"| D["Evaluate #[flag] function (e.g. Lottery::odds)"]
    D --> E["Persist to DB and return"]
```

## When to Use Feature Flags

| Use Case | Good Fit? | Why |
|---|---|---|
| Rolling out Same-Day Delivery beta to 10% of merchants | Yes | Sticky DB storage ensures each merchant sees a consistent UI |
| Toggling premium add-ons per merchant without redeploying | Yes | Instant runtime control |
| Permanent role-based access control (RBAC) | No | Use `#[policy]` and authorization instead |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Create the `features` Table

```rust
// database/migrations/2026_12_29_000000_create_features_table.rs
laravel::feature::table!();
```

### Step 2: Define a Scoped `#[flag]`

In `src/features.rs`, roll out DeshCourier's instant COD settlement to staff and 10% of merchants:

```rust
// src/features.rs
use laravel::feature::flag;
use laravel::lottery::Lottery;

use crate::models::User;

#[flag]
pub fn instant_cod_settlement(user: &User) -> bool {
    user.is_staff || Lottery::odds(1, 10).draw()
}
```

## Production Gotchas & Debugging

- **Renaming flag functions:** Renaming a `#[flag]` function changes its lookup name unless you pin the stored name explicitly.
- **Declaring `pub mod features;`:** Declare the module in `src/lib.rs` so Laravel discovers every `#[flag]`.

## Mini Challenge

Add `#[flag] pub fn ai_parcel_support(user: &User) -> bool` for DeshCourier that enables the feature for staff and 1-in-20 merchants via `Lottery::odds(1, 20).draw()`.

## Next Steps

- Run concurrent tasks and external OS processes: [Concurrency, Tasks, and Processes in Laravel Rust](/laravel-rust/concurrency-tasks-and-processes-in-laravel-rust)
- Explore Time, Strings, and Lottery utilities: [Utilities: Time, Strings, and Lottery in Laravel Rust](/laravel-rust/utilities-time-strings-and-lottery-in-laravel-rust)
