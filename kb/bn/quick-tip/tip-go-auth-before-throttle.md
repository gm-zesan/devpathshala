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
locale: "bn"
---

অফিস Wi-Fi বা মোবাইল ক্যারিয়ার NAT-এর পেছনে অনেক ইউজার একই IP শেয়ার করে। লগইন করা ইউজারদের আলাদা user ID অনুযায়ী রেট-লিমিট করতে `auth.Via`-কে `ThrottlePerMinute`-এর আগে বসাও:

```go
route.Middleware(auth.Via(apitokens.User), middleware.ThrottlePerMinute(60)).
	Group(func(route *routing.Router) {
		route.Get("/api/parcels", parcels.Index)
	})
```

অথেনটিকেটেড ইউজার না থাকলে Laravel Go অটোমেটিক IPv4 অ্যাড্রেস বা IPv6 `/64` নেটওয়ার্কে ফলব্যাক করে।

> [!TIP]
> হেলথ-চেক রাউট থ্রটল থেকে বাদ দিতে `.Without(middleware.Throttle{})` ব্যবহার করো।

**অফিশিয়াল ডক্স:** [Rate Limiting](https://laravel.com/go/docs/rate-limiting)
