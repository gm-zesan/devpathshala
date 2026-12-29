---
id: "tip-fake-the-network"
slug: "tip-fake-the-network"
locale: "bn"
translation_key: "tip-fake-the-network"
title_bn: "client::fake() হ্যান্ডল ভেরিয়েবলে ধরে রাখো, নইলে আসল নেটওয়ার্ক চালু হবে"
title_en: "Bind client::fake() to a variable to keep HTTP calls faked"
summary_bn: "client::fake() থেকে পাওয়া হ্যান্ডল ড্রপ হলেই আসল HTTP রিকোয়েস্ট আবার বাইরে যেতে শুরু করে, তাই let _http = client::fake()... লেখো।"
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

# client::fake() হ্যান্ডল ভেরিয়েবলে ধরে রাখো, নইলে আসল নেটওয়ার্ক চালু হবে

**সমস্যা:** টেস্টে `client::fake().with("sms.deshgateway.test*", 503);` লিখেছ, তবুও টেস্ট আসল ইন্টারনেটে রিকোয়েস্ট পাঠাচ্ছে!

```rust
use laravel::http::client;
use laravel::testing::prelude::*;

#[laravel::test]
async fn fakes_sms_gateway_outage(app: Application) {
    // let _http (বা let http) দিয়ে স্কোপের শেষ পর্যন্ত ধরে রাখো
    let http = client::fake().with("sms.deshgateway.test*", 503);

    app.post("/parcels/DC-1001/notify").await.assert_ok();

    http.assert_sent_count(1);
}
```

**কেন এটি কাজ করে:** `client::fake()` একটি RAII গার্ড হ্যান্ডল রিটার্ন করে। ভেরিয়েবলে বাইন্ড না করলে সেই লাইনেই হ্যান্ডলটি ড্রপ হয়ে যায় এবং আসল নেটওয়ার্ক আবার সচল হয়ে ওঠে।

> [!WARNING]
> `let _ = client::fake();` লিখলেও Rust সেটি সাথে সাথে ড্রপ করে দেয়! সবসময় নামসহ `let _http = ...` অথবা `let http = ...` লেখো।

**অফিশিয়াল ডক্স:** [HTTP Client - Testing](https://laravel.com/rust/docs/http-client#testing)
