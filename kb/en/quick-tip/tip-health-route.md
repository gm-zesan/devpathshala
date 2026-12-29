---
id: "tip-health-route"
slug: "tip-health-route"
locale: "en"
translation_key: "tip-health-route"
title_bn: "লোড ব্যালেন্সার ও আপটাইম মনিটরের Health Check /up-এ পয়েন্ট করো"
title_en: "Point health checks at /up"
summary_bn: "Laravel Rust-এ /up রুট বিল্ট-ইন থাকে এবং অ্যাপ বুট হলেই HTTP 200 দেয়; প্রয়োজনে src/app.rs থেকে পাথ বদলানো বা রিমুভ করা যায়।"
summary_en: "Laravel Rust includes a built-in /up route that returns HTTP 200 as soon as the app boots. You can change or remove this path in src/app.rs if needed."
content_type: "quick-tip"
track: "laravel-rust"
category: "deployment"
tags: ["deployment", "health-check", "docker", "laravel-rust", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Deployment (Health checks)"
    url: "https://laravel.com/rust/docs/deployment#health-checks"
    kind: "official-docs"
---

# Point health checks at /up

**Problem:** You are wondering if you need to write a custom health check controller for Caddy, Nginx, Docker, or Uptime Kuma.

```bash
# Verify health after container or VPS boot
curl -fsS http://127.0.0.1:8000/up
```

**Why this works:** In Laravel Rust, the `GET /up` route is built-in by default. It returns an HTTP `200` response as soon as the application has finished booting. It provides a quick way to check service liveness without triggering database queries or heavy middleware.

> [!TIP]
> If your application has a route conflict with `/up`, or if your load balancer requires a different path (such as `/healthz`), you can easily change or remove the path in `src/app.rs`.

**Official Docs:** [Deployment - Health checks](https://laravel.com/rust/docs/deployment#health-checks)
