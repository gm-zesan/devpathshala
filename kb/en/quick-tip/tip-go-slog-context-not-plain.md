---
id: "tip-go-slog-context-not-plain"
slug: "tip-go-slog-context-not-plain"
translation_key: "tip-go-slog-context-not-plain"
title_bn: "slog.Info নয়, সবসময় slog.InfoContext(r, ...) ব্যবহার করো"
title_en: "Always use slog.InfoContext(r, ...) instead of plain slog.Info"
summary_bn: "Laravel Go-তে slog.InfoContext(r, ...) বা ctx পাস করলে প্রতিটি লগে অটোমেটিক request_id ও রিকোয়েস্ট কনটেক্সট যুক্ত হয়, যা সাধারণ slog.Info-তে হয় না।"
content_type: "quick-tip"
track: "laravel-go"
category: "errors-logging"
tags: ["logging","slog","context","quick-tip","laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Logging"
    url: "https://laravel.com/go/docs/logging"
    kind: "official-docs"
locale: "en"
summary_en: "Passing r or ctx to slog.InfoContext automatically attaches request_id and scoped request context to every log entry, whereas plain slog.Info drops them."
---

Laravel Go builds on Go's standard `log/slog`. Always call the `Context`-suffixed functions so `request_id` and scoped context attach automatically:

```go
// Good: automatically attaches request_id and scoped context
slog.InfoContext(r, "Parcel booked.", "parcel_id", parcel.ID)

// Avoid: emits an orphan log line without request_id
slog.Info("Parcel booked.", "parcel_id", parcel.ID)
```

Pass `r` in HTTP handlers and `ctx` in queue jobs, listeners, or console commands so the same logging pattern works everywhere.

> [!TIP]
> Enable debug logs for just one package in `.env` using `LOG_LEVEL=info,app/parcels=debug`.

**Official Docs:** [Logging](https://laravel.com/go/docs/logging)
