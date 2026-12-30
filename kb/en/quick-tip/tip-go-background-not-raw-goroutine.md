---
id: "tip-go-background-not-raw-goroutine"
slug: "tip-go-background-not-raw-goroutine"
translation_key: "tip-go-background-not-raw-goroutine"
title_bn: "হ্যান্ডলারে কাঁচা go func() নয়, r.Background ব্যবহার করো"
title_en: "Use r.Background instead of a raw go func() inside HTTP handlers"
summary_bn: "হ্যান্ডলারে কাঁচা go func() চালালে রেসপন্স শেষে r কনটেক্সট ক্যানসেল হয়ে DB ও cache কল ফেইল হয়; r.Background নিরাপদ অ্যাপ কনটেক্সট দেয়।"
content_type: "quick-tip"
track: "laravel-go"
category: "getting-started"
tags: ["context","concurrency","goroutines","quick-tip","laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Cache & Context"
    url: "https://laravel.com/go/docs/context"
    kind: "official-docs"
locale: "en"
summary_en: "A raw go func() inside an HTTP handler loses its request context as soon as the response finishes, breaking DB and cache calls. Use r.Background for safe post-response work."
---

When work must outlive an HTTP response, use `r.Background` instead of spawning a raw `go func()`:

```go
r.Background(func(ctx context.Context) {
	// This ctx survives after the response ends and still carries the app
	_ = cache.Forget(ctx, "hub:1:stats")
})
```

Using `r` inside a raw goroutine cancels the context the moment the HTTP handler returns.

> [!WARNING]
> For work that must never be lost on crash or restart (like payments or invoices), dispatch a durable `queue` job instead of `r.Background`.

**Official Docs:** [The Context](https://laravel.com/go/docs/context)
