---
id: "laravel-go-faq"
slug: "laravel-go-faq"
locale: "en"
translation_key: "laravel-go-faq"
title_bn: "Laravel Go FAQ: নতুনদের সবচেয়ে সাধারণ প্রশ্ন ও সরাসরি উত্তর"
title_en: "Laravel Go FAQ"
summary_bn: "Laravel Go (v0.7.0) নিয়ে Laravel PHP ও Go ডেভেলপারদের সবচেয়ে সাধারণ প্রশ্নগুলোর যাচাইকৃত উত্তর: Go ভার্সন, মডেল/রিলেশনশিপ, ভ্যালিডেশন, Inertia, goroutines ও Laravel Rust-এর সাথে পার্থক্য।"
summary_en: "Verified answers to the most common questions about Laravel Go (v0.7.0): Go 1.27+, laravel dev, model.Model, r.Background, numeric.Decimal, and choosing between Go and Rust."
content_type: "faq"
track: "laravel-go"
category: "reference"
tags: ["faq", "reference", "beginners", "laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs"
    url: "https://laravel.com/go/docs"
    kind: "official-docs"
  - label: "laravel/go-framework v0.7.0"
    url: "https://github.com/laravel/go-framework/tree/v0.7.0"
    kind: "github"
---

## What You'll Learn

- Direct, verified answers to the questions Laravel PHP developers ask most often before adopting Laravel Go.
- Key `v0.7.0` details covering Go 1.27+, `laravel dev`, `model.Model`, `r.Background(...)`, and `numeric.Decimal`.

## Frequently Asked Questions

### 1. Is Laravel Go an official Laravel project?
Yes. It lives under `github.com/laravel/go` (starter) and `github.com/laravel/go-framework` (core), with official docs at `laravel.com/go/docs`.

### 2. Which Go version is required?
Laravel Go `v0.7.0` targets `Go 1.27+`.

### 3. How does auto-rebuild work locally?
Run `laravel dev` for automatic rebuilds on file save (`laravel serve` does not auto-rebuild).

### 4. Should I spawn raw `go func()` inside HTTP handlers?
Prefer `r.Background(func(ctx context.Context) error { ... })` or `r.AfterResponse(...)` for post-response work so panic recovery, tracing, and graceful shutdown stay intact.

### 5. Does Laravel Go support Eloquent-style lazy loading?
No. Relationships are eager-loaded explicitly with `With(...)` or `Load(...)`. Embedding `model.Model` (`v0.4.0+`) lets the framework track loaded relation state cleanly.

### 6. Can I compare `numeric.Decimal` values with `==`?
Not since `v0.7.0`. Always use `a.Equal(b)` or `a.Cmp(b)` instead of `==`.

### 7. Laravel Go vs Laravel Rust: which should I pick?
Choose **Laravel Go** for the fastest compile times and gentlest onboarding; choose **Laravel Rust** for zero-GC predictability and maximum compile-time guarantees.

## Quick Reference Table

| Question | Short Answer |
| --- | --- |
| Current latest version | `v0.7.0` (December 2026) |
| Go module path | `go.laravel.com/laravel` |
| Auto-rebuild dev command | `laravel dev` |
| Test command | `go test ./...` |

## Next Steps

- Review `v0.3.0` breaking changes: [Upgrading Laravel Go to 0.3](/laravel-go/upgrading-laravel-go-to-0-3)
- Review `v0.4.0` breaking changes: [Upgrading Laravel Go to 0.4](/laravel-go/upgrading-laravel-go-to-0-4)
