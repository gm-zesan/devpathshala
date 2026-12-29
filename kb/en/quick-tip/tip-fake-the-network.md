---
id: "tip-fake-the-network"
slug: "tip-fake-the-network"
locale: "en"
translation_key: "tip-fake-the-network"
title_bn: "client::fake() হ্যান্ডল ভেরিয়েবলে ধরে রাখো, নইলে আসল নেটওয়ার্ক চালু হবে"
title_en: "Bind client::fake() to a variable to keep HTTP calls faked"
summary_bn: "client::fake() থেকে পাওয়া হ্যান্ডল ড্রপ হলেই আসল HTTP রিকোয়েস্ট আবার বাইরে যেতে শুরু করে, তাই let _http = client::fake()... লেখো।"
summary_en: "As soon as the handle returned by client::fake() is dropped, real HTTP requests start going out again, so write let _http = client::fake()..."
content_type: "quick-tip"
track: "laravel-rust"
category: "testing"
tags: ["testing", "http-client", "fakes", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - HTTP Client Testing"
    url: "https://laravel.com/rust/docs/http-client#testing"
    kind: "official-docs"
---

# Bind client::fake() to a variable to keep HTTP calls faked

**Problem:** You wrote `client::fake().with("sms.deshgateway.test*", 503);` in your test, but the test is still sending requests to the real internet!

```rust
use laravel::http::client;
use laravel::testing::prelude::*;

#[laravel::test]
async fn fakes_sms_gateway_outage(app: Application) {
    // Keep it bound until the end of the scope using let _http (or let http)
    let http = client::fake().with("sms.deshgateway.test*", 503);

    app.post("/parcels/DC-1001/notify").await.assert_ok();

    http.assert_sent_count(1);
}
```

**Why it works:** `client::fake()` returns an RAII guard handle. If you do not bind it to a variable, the handle is dropped immediately on that line, and real network calls become active again.

> [!WARNING]
> Writing `let _ = client::fake();` also causes Rust to drop it immediately! Always use a named variable like `let _http = ...` or `let http = ...`.

**Official Docs:** [HTTP Client - Testing](https://laravel.com/rust/docs/http-client#testing)
