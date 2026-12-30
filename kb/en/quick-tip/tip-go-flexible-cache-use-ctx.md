---
id: "tip-go-flexible-cache-use-ctx"
slug: "tip-go-flexible-cache-use-ctx"
translation_key: "tip-go-flexible-cache-use-ctx"
title_bn: "cache.Flexible কলব্যাকের ভেতর r নয়, ctx ব্যবহার করো"
title_en: "Inside a cache.Flexible callback, always use ctx instead of r"
summary_bn: "cache.Flexible stale ডেটা সার্ভ করে ব্যাকগ্রাউন্ড goroutine-এ রিফ্রেশ চালায়। কলব্যাকে r ব্যবহার করলে রেসপন্স শেষে কনটেক্সট ক্যানসেল হয়ে কুয়েরি ফেইল হবে।"
content_type: "quick-tip"
track: "laravel-go"
category: "cache"
tags: ["cache","flexible","context","quick-tip","laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Cache"
    url: "https://laravel.com/go/docs/cache"
    kind: "official-docs"
locale: "en"
summary_en: "cache.Flexible serves stale data and refreshes in a background goroutine. Using the handler's r instead of the callback's ctx cancels the refresh as soon as the HTTP response finishes."
---

A `cache.Flexible` background refresh may finish after the HTTP response is already sent. Never pass the handler's `r` inside the callback:

```go
stats, err := cache.Flexible(r, "hub:1:stats", 5*time.Minute, 10*time.Minute,
	func(ctx context.Context) (int, error) {
		// Correct: background context survives after the request ends
		return db.Table("parcels").Where("hub_id", 1).Count(ctx)
	},
)
```

The callback's `ctx` is detached from request cancellation so the refresh completes cleanly without aborting the DB query.

> [!WARNING]
> If the background refresh fails, Laravel logs the error and continues serving the stale value until expiry.

**Official Docs:** [Cache - Stale while revalidate](https://laravel.com/go/docs/cache)
