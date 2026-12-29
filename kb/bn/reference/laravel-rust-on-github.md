---
id: "laravel-rust-on-github"
slug: "laravel-rust-on-github"
locale: "bn"
translation_key: "laravel-rust-on-github"
title_bn: "GitHub-এ Laravel Rust ও Laravel Go: কোন রিপো কোন কাজের (অফিশিয়াল ম্যাপ)"
title_en: "Laravel Rust and Laravel Go on GitHub: Which Repo Is Which"
summary_bn: "অফিশিয়াল Laravel অর্গানাইজেশনের অধীনে laravel/rust, laravel/rust-framework, laravel/go ও laravel/go-framework রিপোগুলোর পার্থক্য, কোনটিতে ইস্যু খুলবে এবং কোথা থেকে সোর্স কোড ও রিলিজ নোট পড়বে।"
content_type: "reference"
track: "shared"
category: "ecosystem"
tags: ["github", "repositories", "open-source", "laravel-rust", "laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 5
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "laravel/rust-framework on GitHub"
    url: "https://github.com/laravel/rust-framework"
    kind: "github"
  - label: "laravel/go-framework on GitHub"
    url: "https://github.com/laravel/go-framework"
    kind: "github"
---

## কী শিখবে

- Laravel PHP-র `laravel/laravel` বনাম `laravel/framework` বিভাজনের মতোই Rust ও Go-তেও কেন দুটি করে প্রধান রিপো আছে।
- সোর্স কোড, `docs/upgrade.md`, রিলিজ ট্যাগ এবং বাগ রিপোর্টের জন্য ঠিক কোন GitHub রিপোতে যাবে।

## সহজ তুলনা (অফিশিয়াল GitHub রিপোজিটরি ম্যাপ)

| রিপোজিটরি | PHP সমমান | এতে কী থাকে | কখন খুলবে |
| --- | --- | --- | --- |
| `github.com/laravel/rust` | `laravel/laravel` | অ্যাপ্লিকেশন স্কেলেটন ও স্টার্টার টেমপ্লেট | নতুন Laravel Rust অ্যাপের ফোল্ডার স্ট্রাকচার দেখতে |
| `github.com/laravel/rust-framework` | `laravel/framework` | `laravel-rust` কোর ক্রেট, ম্যাক্রো, `docs/`, `docs/upgrade.md` | API ভেরিফাই, সোর্স কোড পড়া, রিলিজ ও ইস্যু রিপোর্ট |
| `github.com/laravel/go` | `laravel/laravel` | Laravel Go অ্যাপ্লিকেশন স্কেলেটন ও স্টার্টার | নতুন Laravel Go অ্যাপের স্ট্রাকচার দেখতে |
| `github.com/laravel/go-framework` | `laravel/framework` | `go.laravel.com/laravel` কোর মডিউল, `docs/`, `docs/upgrade.md` | Go সোর্স পড়া, ব্রেকিং চেঞ্জ ও রিলিজ ট্র্যাকিং |

```mermaid
flowchart LR
    A["github.com/laravel"] --> B["App Skeletons: laravel/rust & laravel/go"]
    A --> C["Core Frameworks: laravel/rust-framework & laravel/go-framework"]
    C --> D["docs/ + docs/upgrade.md + Release Tags (v0.7.0)"]
```

## সোর্স কোড ও রিলিজ যাচাইয়ের দ্রুত কমান্ড

যেকোনো API বা ব্রেকিং চেঞ্জ ১০০% নিশ্চিত হতে সরাসরি অফিসিয়াল ট্যাগ (`v0.7.0`) ক্লোন করে `docs/` দেখে নেওয়া সবচেয়ে নির্ভরযোগ্য উপায়:

```bash
# Shallow-clone the exact v0.7.0 release tag for offline reference
git clone --depth 1 --branch v0.7.0 https://github.com/laravel/rust-framework.git
git clone --depth 1 --branch v0.7.0 https://github.com/laravel/go-framework.git
```

> [!TIP]
> কোনো কনফিগারেশন বা API নিয়ে সন্দেহ হলে থার্ড-পার্টি টিউটোরিয়াল নয়, সরাসরি `rust-framework/docs/` বা `go-framework/docs/` ফোল্ডার ও `docs/upgrade.md` মিলিয়ে দেখো।

## পরবর্তী ধাপ

- Laravel Rust ডকুমেন্টেশন ম্যাপ পড়ো: [Laravel Rust ডকুমেন্টেশন ম্যাপ](/laravel-rust/laravel-rust-docs-explained)
- Laravel Go ডকুমেন্টেশন ম্যাপ পড়ো: [Laravel Go ডকুমেন্টেশন ম্যাপ](/laravel-go/laravel-go-docs-explained)
