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
locale: "bn"
---

HTTP রেসপন্স পাঠানোর পর কোনো কাজ চালাতে চাইলে কাঁচা `go func()` নয়, `r.Background` ব্যবহার করো:

```go
r.Background(func(ctx context.Context) {
	// এই ctx রেসপন্স শেষেও ক্যানসেল হয় না এবং অ্যাপ্লিকেশন ক্যারি করে
	_ = cache.Forget(ctx, "hub:1:stats")
})
```

কাঁচা goroutine-এ `r` ব্যবহার করলে রেসপন্স শেষেই কনটেক্সট ক্যানসেল হয়ে যায়।

> [!WARNING]
> যে কাজ হারানো যাবে না (যেমন পেমেন্ট বা ইনভয়েস মেইল), সেটির জন্য `r.Background` নয় বরং ডুরেবল `queue` জব ব্যবহার করো।

**অফিশিয়াল ডক্স:** [The Context](https://laravel.com/go/docs/context)
