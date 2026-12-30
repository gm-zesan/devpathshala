---
id: "tip-go-abort-vs-abortf"
slug: "tip-go-abort-vs-abortf"
translation_key: "tip-go-abort-vs-abortf"
title_bn: "কাস্টম মেসেজ দিতে web.Abort নয়, web.Abortf ব্যবহার করো"
title_en: "Use web.Abortf instead of web.Abort when returning a custom error message"
summary_bn: "Laravel Go-তে web.Abort শুধু স্ট্যাটাস কোড নেয়; কাস্টম মেসেজ পাঠাতে হ্যান্ডলারে web.Abortf এবং সার্ভিসে web.Errorf ব্যবহার করতে হয়।"
content_type: "quick-tip"
track: "laravel-go"
category: "errors-logging"
tags: ["errors","web","abort","quick-tip","laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Error Handling"
    url: "https://laravel.com/go/docs/errors"
    kind: "official-docs"
locale: "bn"
---

Laravel Go-তে `web.Abort` শুধু HTTP স্ট্যাটাস কোড নেয়। কাস্টম মেসেজ পাঠাতে `web.Abortf` ব্যবহার করো:

```go
// শুধু স্ট্যান্ডার্ড স্ট্যাটাস টেক্সট ("Forbidden")
return web.Abort(http.StatusForbidden)

// কাস্টম ক্লায়েন্ট-সেফ মেসেজসহ (APP_DEBUG=false হলেও JSON-এ যাবে)
return web.Abortf(http.StatusConflict, "Settlement #%d is already running.", merchantID)
```

হ্যান্ডলারের নিচের সার্ভিস বা ডোমেইন ফাংশন থেকে `*web.Response` রিটার্ন করা যায় না, তাই সেখানে `web.Errorf(http.StatusConflict, "...")` রিটার্ন করে হ্যান্ডলারে `web.Fail(err)` দাও।

> [!TIP]
> `APP_DEBUG=false` অবস্থায় সাধারণ `web.Fail(err)` মেসেজ লুকিয়ে রাখে, কিন্তু `web.Abortf` ও `web.Errorf`-এর মেসেজ JSON রেসপন্সে নিরাপদে দেখায়।

**অফিশিয়াল ডক্স:** [Error Handling](https://laravel.com/go/docs/errors)
