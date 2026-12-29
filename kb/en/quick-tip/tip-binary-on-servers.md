---
id: "tip-binary-on-servers"
slug: "tip-binary-on-servers"
locale: "en"
translation_key: "tip-binary-on-servers"
title_bn: "প্রোডাকশন সার্ভারে laravel CLI নয়, সরাসরি কম্পাইলড বাইনারি চালাও"
title_en: "On a server, run the compiled binary directly"
summary_bn: "সার্ভারে Cargo বা laravel CLI ইনস্টল করার দরকার নেই; ./deshcourier বাইনারিই HTTP সার্ভার ও migrate/queue:work/schedule:run সব কমান্ড চালায়।"
summary_en: "You do not need to install Cargo or the laravel CLI on your server; the ./deshcourier binary handles the HTTP server and all commands like migrate, queue:work, and schedule:run."
content_type: "quick-tip"
track: "laravel-rust"
category: "deployment"
tags: ["deployment", "cli", "binary", "vps", "laravel-rust", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Deployment (Running the server)"
    url: "https://laravel.com/rust/docs/deployment#running-the-server"
    kind: "official-docs"
---

# On a server, run the compiled binary directly

**The Problem:** Do you need to install Rust, Cargo, and the `laravel` CLI on your Ubuntu VPS just to run migrations and queue workers?

```bash
# Starts the HTTP server by default
./deshcourier

# The same binary handles migrations, workers, and the scheduler
./deshcourier migrate --force
./deshcourier queue:work --queue=labels,default
./deshcourier schedule:run
```

**Why this works:** `cargo build --release` bundles all your routes, migrations, and console commands into a single, standalone binary. This keeps your production server or Docker runtime image lightweight, secure, and fast.

> [!TIP]
> You only need to keep the `public/` directory, `resources/views/` directory, and your `.env` file (or environment variables) alongside the binary to run your server.

**Official Docs:** [Deployment - Running the server](https://laravel.com/rust/docs/deployment#running-the-server)
