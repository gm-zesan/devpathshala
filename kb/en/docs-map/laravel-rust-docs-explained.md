---
id: "laravel-rust-docs-explained"
slug: "laravel-rust-docs-explained"
locale: "en"
translation_key: "laravel-rust-docs-explained"
title_bn: "Laravel Rust ডকুমেন্টেশন ম্যাপ: 70+ অফিসিয়াল পেজের মধ্যে কী কোথায় খুঁজবে"
title_en: "Laravel Rust Docs Explained: A Map for Laravel Developers"
summary_bn: "laravel.com/rust/docs-এর 74টি অফিসিয়াল ডক পেজকে Laravel PHP ডেভেলপারদের জন্য ৭টি পরিষ্কার লার্নিং ধাপে সাজানো হয়েছে, সাথে ভার্সন-ম্যাচড অফলাইন ডকস পড়ার টিপস।"
summary_en: "A structured map of all 74 official Laravel Rust (v0.7.0) documentation pages organized for Laravel PHP developers, plus how to read version-matched offline docs."
content_type: "docs-map"
track: "laravel-rust"
category: "reference"
tags: ["docs", "reference", "roadmap", "learning-path", "laravel-rust"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["getting-started-with-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Documentation"
    url: "https://laravel.com/rust/docs"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/"
    url: "https://github.com/laravel/rust-framework/tree/v0.7.0/docs"
    kind: "github"
---

## What You'll Learn

- How the 74 official documentation files in `laravel/rust-framework` `v0.7.0` group into 7 logical learning stages.
- A fast PHP-to-Rust docs lookup table so you find the exact page in seconds.
- How to read version-matched Markdown docs bundled directly inside your installed crate.

## Side-by-Side Comparison (Laravel PHP Concept -> Official Laravel Rust Doc)

| What You're Looking For (Laravel PHP) | Laravel Rust Doc (`v0.7.0`) | DevPathshala Guide |
| --- | --- | --- |
| Installation & project layout | `installation.md`, `structure.md`, `development.md` | [Getting Started](/laravel-rust/getting-started-with-laravel-rust) |
| Routes, controllers, middleware | `routing.md`, `handlers.md`, `middleware.md`, `requests.md` | [Routing](/laravel-rust/routing-for-laravel-developers) |
| Eloquent & migrations | `models.md`, `model-relationships.md`, `migrations.md`, `queries.md` | [Typed Models](/laravel-rust/typed-models-for-eloquent-developers) |
| FormRequest validation | `validation.md` | [Validation](/laravel-rust/validation-and-form-requests-in-laravel-rust) |
| Auth, Sanctum & policies | `authentication.md`, `api-authentication.md`, `authorization.md` | [Authentication](/laravel-rust/authentication-in-laravel-rust) |
| Queues, cron & workflows | `queues.md`, `scheduling.md`, `workflows.md` | [Queues and Jobs](/laravel-rust/queues-and-jobs-in-laravel-rust) |
| Mail, notifications, S3, Reverb | `mail.md`, `notifications.md`, `filesystem.md`, `broadcasting.md` | [File Storage](/laravel-rust/file-storage-and-uploads-in-laravel-rust) |
| Testing & deployment | `testing.md`, `factories.md`, `deployment.md`, `upgrade.md` | [Testing](/laravel-rust/testing-in-laravel-rust) |

```mermaid
flowchart LR
    A["1. Setup & Structure"] --> B["2. Routing, Handlers & Validation"]
    B --> C["3. Migrations, Models & Relations"]
    C --> D["4. Auth, Policies & Sessions"]
    D --> E["5. Queues, Events, Scheduler & Workflows"]
    E --> F["6. Inertia, Storage, Mail & Notifications"]
    F --> G["7. Testing & Deployment"]
```

## Version-Matched Offline Docs

The `laravel-rust` crate bundles its `docs/` directory inside the published package so both you and your AI coding agents can read docs matching your exact pinned version:

```bash
# Print the exact local path to your installed laravel-rust docs/
node .agents/skills/writing-laravel-rust-apps/scripts/docs-path.mjs
```

> [!TIP]
> Several first-party modules live directly inside `laravel-rust` that are separate packages in PHP: `workflows.md` (Durable Workflows), `ai.md` (AI SDK), `search.md`, `feature-flags.md`, and `tracing.md`.

## Where to Start Based on Your Goal

| Stage | First 5 Docs to Read |
| --- | --- |
| Day 1 (Laravel PHP dev) | `installation.md`, `structure.md`, `routing.md`, `models.md`, `validation.md` |
| Building your first API/app | `migrations.md`, `model-relationships.md`, `authentication.md`, `authorization.md`, `testing.md` |
| Shipping to production | `errors.md`, `logging.md`, `queues.md`, `scheduling.md`, `deployment.md`, `upgrade.md` |

## Common Mistakes & Production Gotchas

- **Copying outdated blog snippets:** APIs evolved across `0.x` (such as removing `sqlx` in `v0.3.0` and bracket validation arrays in `v0.4.0`). Always cross-check against your installed `docs/` and `upgrade.md`.

## Try It Yourself (Mini Challenge)

Open `prelude.md` in the official docs (or your local crate docs) and spend 5 minutes reviewing everything `use laravel::prelude::*;` brings into scope automatically.

## Next Steps

- Read answers to the most common questions: [Laravel Rust FAQ](/laravel-rust/laravel-rust-faq)
- Navigate the official GitHub repositories: [Laravel Rust and Go on GitHub](/shared/laravel-rust-on-github)
