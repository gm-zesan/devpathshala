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
locale: "en"
summary_en: "In Laravel Go, web.Abort only accepts a status code. Use web.Abortf in handlers and web.Errorf in services whenever you want to send a custom client-safe message."
---

In Laravel Go, `web.Abort` accepts only an HTTP status code. Whenever you need a custom message, call `web.Abortf`:

```go
// Standard status text only ("Forbidden")
return web.Abort(http.StatusForbidden)

// Custom client-safe message (included in JSON even when APP_DEBUG=false)
return web.Abortf(http.StatusConflict, "Settlement #%d is already running.", merchantID)
```

Service and domain functions below handlers return `error` instead of `*web.Response`, so return `web.Errorf(http.StatusConflict, "...")` there and pass it to `web.Fail(err)` in the handler.

> [!TIP]
> When `APP_DEBUG=false`, plain `web.Fail(err)` hides internal error strings, while messages from `web.Abortf` and `web.Errorf` are intentionally included in JSON responses.

**Official Docs:** [Error Handling](https://laravel.com/go/docs/errors)
