---
id: "tip-cargo-run-commands"
slug: "tip-cargo-run-commands"
locale: "en"
translation_key: "tip-cargo-run-commands"
title_bn: "CI বা সার্ভারে laravel CLI না থাকলে cargo run -- ব্যবহার করো"
title_en: "No laravel CLI? Use cargo run --"
summary_bn: "GitHub Actions বা Docker কনটেইনারে laravel CLI ইনস্টল না থাকলেও cargo run -- দিয়ে একই অ্যাপ কমান্ড চালানোর উপায়।"
summary_en: "How to run your app commands using cargo run -- even if the laravel CLI is not installed in your GitHub Actions or Docker containers."
content_type: "quick-tip"
track: "laravel-rust"
category: "cli"
tags: ["cli","cargo","ci","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Development"
    url: "https://laravel.com/rust/docs/development"
    kind: "official-docs"
---

# No laravel CLI? Use cargo run --

**Problem:** When running `laravel route:list` or `laravel migrate` in a CI pipeline or a fresh Docker image, you get a `laravel: command not found` error.

**Solution:** Use the `cargo run --` command to execute your application commands directly through the Rust toolchain:

```bash
cargo run -- route:list
cargo run -- migrate --force
```

**Why this works:** The `laravel` CLI is essentially a wrapper that runs your application commands via Cargo. By using `--`, you tell Cargo to pass any subsequent commands and flags directly into your compiled binary.

> [!TIP]
> You do not need to keep Cargo on your production servers. Simply run `cargo build --release` once, and then execute the resulting binary directly using `./desh-courier migrate --force`.

**Official Docs:** [Development - Running your application locally](https://laravel.com/rust/docs/development)
