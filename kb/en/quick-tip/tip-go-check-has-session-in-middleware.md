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
locale: "en"
summary_en: "Calling r.Session() on a stateless API route without StartSession panics. Always guard shared middleware with r.HasSession() first."
---

Calling `r.Session()` on a route that does not run `StartSession` (such as the `api` group) panics. Always check `r.HasSession()` first in shared middleware:

```go
func DetectLocale(r *web.Request, next web.Handler) *web.Response {
	if r.HasSession() {
		locale := r.Session().ValueOr("locale", "bn")
		_ = locale
	}
	return next(r)
}
```

This keeps shared middleware safe on both stateful web routes and stateless API routes.

> [!TIP]
> Use `r.Session().ValueOr("theme", "light")` when you want a fallback default value in one line.

**Official Docs:** [Session](https://laravel.com/go/docs/session)
