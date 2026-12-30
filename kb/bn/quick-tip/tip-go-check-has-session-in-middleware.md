---
id: "tip-go-check-has-session-in-middleware"
slug: "tip-go-check-has-session-in-middleware"
translation_key: "tip-go-check-has-session-in-middleware"
title_bn: "শেয়ার্ড মিডলওয়্যারে r.Session() কল করার আগে r.HasSession() চেক করো"
title_en: "Check r.HasSession() before calling r.Session() in shared middleware"
summary_bn: "StartSession মিডলওয়্যার ছাড়া API রাউটে r.Session() কল করলে প্যানিক হয়। শেয়ার্ড মিডলওয়্যারে সবসময় r.HasSession() আগে যাচাই করো।"
content_type: "quick-tip"
track: "laravel-go"
category: "sessions"
tags: ["session","middleware","api","quick-tip","laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Session"
    url: "https://laravel.com/go/docs/session"
    kind: "official-docs"
locale: "bn"
---

যে রাউটে `StartSession` চলে না (যেমন `api` গ্রুপ), সেখানে `r.Session()` কল করলে সরাসরি প্যানিক হয়। শেয়ার্ড মিডলওয়্যারে সবসময় `r.HasSession()` চেক করো:

```go
func DetectLocale(r *web.Request, next web.Handler) *web.Response {
	if r.HasSession() {
		locale := r.Session().ValueOr("locale", "bn")
		_ = locale
	}
	return next(r)
}
```

এতে একই মিডলওয়্যার ওয়েব ও API উভয় রাউটেই নিরাপদে চলবে।

> [!TIP]
> সেশন ভ্যালু ডিফল্টসহ পড়তে `r.Session().ValueOr("theme", "light")` ব্যবহার করো।

**অফিশিয়াল ডক্স:** [Session](https://laravel.com/go/docs/session)
