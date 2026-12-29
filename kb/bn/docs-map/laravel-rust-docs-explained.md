---
id: "laravel-rust-docs-explained"
slug: "laravel-rust-docs-explained"
locale: "bn"
translation_key: "laravel-rust-docs-explained"
title_bn: "Laravel Rust ডকুমেন্টেশন ম্যাপ: 70+ অফিসিয়াল পেজের মধ্যে কী কোথায় খুঁজবে"
title_en: "Laravel Rust Docs Explained: A Map for Laravel Developers"
summary_bn: "laravel.com/rust/docs-এর 74টি অফিসিয়াল ডক পেজকে Laravel PHP ডেভেলপারদের জন্য ৭টি পরিষ্কার লার্নিং ধাপে সাজানো হয়েছে, সাথে ভার্সন-ম্যাচড অফলাইন ডকস পড়ার টিপস।"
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

## কী শিখবে

- `laravel/rust-framework` `v0.7.0`-এর 74টি অফিসিয়াল ডক ফাইল কীভাবে ৭টি লজিক্যাল গ্রুপে সাজানো আছে।
- PHP-র কোন কনসেপ্টের জন্য Laravel Rust ডক্সের কোন পেজ খুলবে (দ্রুত লুকআপ টেবিল)।
- কীভাবে তোমার ইনস্টল করা ক্রেটের ভেতর থেকেই ভার্সন-ম্যাচড অফলাইন ডকস পড়া যায়।

## সহজ তুলনা (Laravel PHP কনসেপ্ট -> Laravel Rust অফিসিয়াল ডক পেজ)

| তুমি যা খুঁজছ (Laravel PHP) | Laravel Rust ডক পেজ (`v0.7.0`) | DevPathshala বাংলা গাইড |
| --- | --- | --- |
| ইনস্টলেশন ও ফোল্ডার স্ট্রাকচার | `installation.md`, `structure.md`, `development.md` | [শুরু করা](/laravel-rust/getting-started-with-laravel-rust) |
| রাউট, কন্ট্রোলার, মিডলওয়্যার | `routing.md`, `handlers.md`, `middleware.md`, `requests.md` | [রাউটিং](/laravel-rust/routing-for-laravel-developers) |
| Eloquent ও মাইগ্রেশন | `models.md`, `model-relationships.md`, `migrations.md`, `queries.md` | [টাইপড মডেল](/laravel-rust/typed-models-for-eloquent-developers) |
| FormRequest ভ্যালিডেশন | `validation.md` | [ভ্যালিডেশন](/laravel-rust/validation-and-form-requests-in-laravel-rust) |
| Auth, Sanctum ও Policy | `authentication.md`, `api-authentication.md`, `authorization.md` | [অথেনটিকেশন](/laravel-rust/authentication-in-laravel-rust) |
| Queue, Cron ও Workflows | `queues.md`, `scheduling.md`, `workflows.md` | [কিউ ও জব](/laravel-rust/queues-and-jobs-in-laravel-rust) |
| Mail, Notifications, S3, Reverb | `mail.md`, `notifications.md`, `filesystem.md`, `broadcasting.md` | [ফাইল স্টোরেজ](/laravel-rust/file-storage-and-uploads-in-laravel-rust) |
| Testing ও Deployment | `testing.md`, `factories.md`, `deployment.md`, `upgrade.md` | [টেস্টিং](/laravel-rust/testing-in-laravel-rust) |

```mermaid
flowchart LR
    A["1. Setup & Structure"] --> B["2. Routing, Handlers & Validation"]
    B --> C["3. Migrations, Models & Relations"]
    C --> D["4. Auth, Policies & Sessions"]
    D --> E["5. Queues, Events, Scheduler & Workflows"]
    E --> F["6. Inertia, Storage, Mail & Notifications"]
    F --> G["7. Testing & Deployment"]
```

## ভার্সন-ম্যাচড অফলাইন ডকুমেন্টেশন

`laravel-rust` ক্রেটটি নিজের `docs/` ফোল্ডার প্যাকেজের সাথেই শিপ করে। ফলে তোমার প্রোজেক্ট যে ভার্সনে পিন করা, ঠিক সেই ভার্সনের Markdown ডক ফাইল তুমি বা তোমার AI কোডিং এজেন্ট সরাসরি লোকালি পড়তে পারো:

```bash
# Print the exact local path to your installed laravel-rust docs/
node .agents/skills/writing-laravel-rust-apps/scripts/docs-path.mjs
```

> [!TIP]
> `laravel/rust-framework`-এ কিছু নতুন প্রথম-পার্টি মডিউল আছে যেগুলো সাধারণ Laravel PHP কোর-এ আলাদা প্যাকেজ হিসেবে থাকে: যেমন `workflows.md` (Durable Workflows), `ai.md` (AI SDK), `search.md` (Typesense/Scout-স্টাইল সার্চ), `feature-flags.md`, এবং `tracing.md`।

## কখন কোন পেজ পড়বে

| তোমার অভিজ্ঞতা | প্রথমে যে ৫টি ডক পড়বে |
| --- | --- |
| প্রথম দিন (Laravel PHP ডেভ) | `installation.md`, `structure.md`, `routing.md`, `models.md`, `validation.md` |
| প্রথম API বা অ্যাপ বানাচ্ছ | `migrations.md`, `model-relationships.md`, `authentication.md`, `authorization.md`, `testing.md` |
| প্রোডাকশনে যাচ্ছ | `errors.md`, `logging.md`, `queues.md`, `scheduling.md`, `deployment.md`, `upgrade.md` |

## সাধারণ ভুল ও প্রোডাকশন গটচা

- **পুরনো ব্লগ পোস্ট দেখে কোড লেখা:** `0.x` ভার্সনে API দ্রুত উন্নত হয়েছে। যেমন `v0.3.0`-তে `sqlx` সরে গেছে এবং `v0.4.0`-তে ভ্যালিডেশন অ্যারে সিনট্যাক্স এসেছে। সবসময় তোমার ইনস্টল করা ভার্সনের `docs/` এবং `upgrade.md` মিলিয়ে দেখো।

## নিজে চেষ্টা করো (Mini Challenge)

`laravel.com/rust/docs` বা লোকাল `docs/` ফোল্ডারে গিয়ে `prelude.md` পেজটি ৫ মিনিট পড়ে দেখো `use laravel::prelude::*;` কী কী টাইপ ও ট্রেইট অটোমেটিক ইমপোর্ট করে।

## পরবর্তী ধাপ

- Laravel Rust নিয়ে সবচেয়ে সাধারণ প্রশ্নোত্তর পড়ো: [Laravel Rust FAQ](/laravel-rust/laravel-rust-faq)
- GitHub-এ কোন রিপো কোন কাজের জানতে পড়ো: [GitHub-এ Laravel Rust ও Go রিপো ম্যাপ](/shared/laravel-rust-on-github)
