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
locale: "bn"
---

`cache.Flexible`-এর ব্যাকগ্রাউন্ড রিফ্রেশ HTTP রেসপন্স শেষ হওয়ার পরও চলতে পারে। তাই কলব্যাকের ভেতর কখনোই হ্যান্ডলারের `r` ব্যবহার কোরো না:

```go
stats, err := cache.Flexible(r, "hub:1:stats", 5*time.Minute, 10*time.Minute,
	func(ctx context.Context) (int, error) {
		// সঠিক: ব্যাকগ্রাউন্ড কনটেক্সট (রিকোয়েস্ট শেষে ক্যানসেল হয় না)
		return db.Table("parcels").Where("hub_id", 1).Count(ctx)
	},
)
```

কলব্যাকের `ctx` এমনভাবে তৈরি যাতে HTTP রিকোয়েস্ট শেষ হলেও ব্যাকগ্রাউন্ড রিফ্রেশ নিরাপদে শেষ হতে পারে।

> [!WARNING]
> ব্যাকগ্রাউন্ড রিফ্রেশ ফেইল হলে Laravel এরর লগ করে এবং পুরনো stale ভ্যালুই সার্ভ করতে থাকে।

**অফিশিয়াল ডক্স:** [Cache - Stale while revalidate](https://laravel.com/go/docs/cache)
