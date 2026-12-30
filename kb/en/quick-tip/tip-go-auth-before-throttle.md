---
id: "tip-go-auth-before-throttle"
slug: "tip-go-auth-before-throttle"
translation_key: "tip-go-auth-before-throttle"
title_bn: "API-তে auth.Via-কে ThrottlePerMinute-এর আগে বসাও"
title_en: "Place auth.Via before ThrottlePerMinute so logged-in users are limited by user ID"
summary_bn: "Laravel Go-তে Throttle মিডলওয়্যার auth-এর পরে বসলে লগইন করা ইউজারকে user ID দিয়ে, আর আগে বসলে IP দিয়ে রেট লিমিট করে।"
content_type: "quick-tip"
track: "laravel-go"
category: "middleware"
tags: ["rate-limiting","middleware","auth","quick-tip","laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Rate Limiting"
    url: "https://laravel.com/go/docs/rate-limiting"
    kind: "official-docs"
locale: "en"
summary_en: "Placing ThrottlePerMinute after auth.Via rate-limits authenticated clients by user ID across devices instead of falling back to shared office or mobile carrier IPs."
---

Many users behind office Wi-Fi or mobile carrier NAT share one IP. Put `auth.Via` before `ThrottlePerMinute` so authenticated requests are counted per user ID:

```go
route.Middleware(auth.Via(apitokens.User), middleware.ThrottlePerMinute(60)).
	Group(func(route *routing.Router) {
		route.Get("/api/parcels", parcels.Index)
	})
```

When no user is authenticated, Laravel Go automatically falls back to the client IPv4 address or IPv6 `/64` network.

> [!TIP]
> Exempt health-check routes from a group throttle with `.Without(middleware.Throttle{})`.

**Official Docs:** [Rate Limiting](https://laravel.com/go/docs/rate-limiting)
