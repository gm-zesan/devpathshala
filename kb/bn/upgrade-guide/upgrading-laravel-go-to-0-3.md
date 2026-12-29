---
id: "upgrading-laravel-go-to-0-3"
slug: "upgrading-laravel-go-to-0-3"
locale: "bn"
translation_key: "upgrading-laravel-go-to-0-3"
title_bn: "Laravel Go 0.3 আপগ্রেড গাইড: 403 CSRF এরর, Maintenance Mode অপসারণ ও auth.Authenticatable"
title_en: "Upgrading Laravel Go to 0.3: Every Breaking Change and Its Fix"
summary_bn: "Laravel Go v0.3.0-এর তিনটি মূল ব্রেকিং চেঞ্জ ও ফিক্স: middleware.ErrCSRFTokenMismatch (403), Maintenance Mode (up/down) অপসারণ এবং ইউজার মডেলে auth.Authenticatable ইন্টারফেস।"
content_type: "upgrade-guide"
track: "laravel-go"
category: "upgrading"
tags: ["upgrading", "breaking-changes", "v0.3.0", "csrf", "authentication", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["authentication-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "laravel/go-framework v0.7.0 - docs/upgrade.md (v0.3.0)"
    url: "https://github.com/laravel/go-framework/blob/v0.7.0/docs/upgrade.md#v0-3-0"
    kind: "release-notes"
---

## কী শিখবে

- `v0.3.0`-এ CSRF টোকেন মিসম্যাচে `419 Page Expired`-এর বদলে `403 Forbidden` + `middleware.ErrCSRFTokenMismatch` হ্যান্ডল করা।
- Maintenance Mode (`up`/`down`, `IsDownForMaintenance`, `PreventRequestsDuringMaintenance`) অপসারণের পর ডিপ্লয় স্ক্রিপ্ট ক্লিনআপ।
- রিফ্লেকশন-ভিত্তিক ফিল্ড লুকআপের বদলে ইউজার স্ট্রাক্টে `auth.Authenticatable` ইন্টারফেস ইমপ্লিমেন্ট করা।

## সব ৩টি ব্রেকিং চেঞ্জ এক নজরে

| # | পরিবর্তিত অংশ | কী বদলেছে (`v0.3.0+`) | সমাধান |
| --- | --- | --- | --- |
| ১ | CSRF টোকেন মিসম্যাচ | `419` সরিয়ে `403 Forbidden` + `middleware.ErrCSRFTokenMismatch` + `X-CSRF-Error: token-mismatch` | `errors.Is(err, middleware.ErrCSRFTokenMismatch)` দিয়ে ম্যাচ করো |
| ২ | Maintenance Mode | `down`/`up` কমান্ড, `laravel.IsDownForMaintenance`, `PreventRequestsDuringMaintenance` সরানো হয়েছে | মিডলওয়্যার স্ট্যাক ও ডিপ্লয় স্ক্রিপ্ট থেকে সরাও; লোড ব্যালেন্সার ব্যবহার করো |
| ৩ | ইউজার অথেনটিকেশন | ফিল্ড নাম রিফ্লেকশন বন্ধ; `auth.Authenticatable` ও `auth.MustVerifyEmail` ইন্টারফেস বাধ্যতামূলক | `models.User`-এ `auth.Authenticatable` মেথড ইমপ্লিমেন্ট করো |

## কোড ফিক্স উদাহরণ

### ১. Inertia-তে `ErrCSRFTokenMismatch` হ্যান্ডল করা

```go
package bootstrap

import (
	"errors"
	"net/http"

	"go.laravel.com/laravel/middleware"
	"go.laravel.com/laravel/web"
)

func renderError(r *web.Request, err error) *web.Response {
	if errors.Is(err, middleware.ErrCSRFTokenMismatch) && r.Header.Get("X-Inertia") != "" {
		return web.Back().
			WithStatus(http.StatusSeeOther).
			With("status", "The page expired. Please try again.")
	}

	return nil
}
```

> [!NOTE]
> রেসপন্স স্ট্যাটাস বদলাতে Laravel Go `v0.7.0`-এ `.WithStatus(...)` ব্যবহার হয় (`.Status(...)` নয়)।

## আপগ্রেড চেকলিস্ট (কী সার্চ করবে)

1. `bootstrap/`, `handlers/`, `tests/`-এ সার্চ করো: `419`, `Page Expired`।
2. ডিপ্লয় স্ক্রিপ্ট ও কোডে সার্চ করো: `IsDownForMaintenance`, `PreventRequestsDuringMaintenance`।
3. `go test ./...` চালিয়ে `models.User`-এ `auth.Authenticatable` কম্পাইল হচ্ছে কিনা যাচাই করো।

## পরবর্তী ধাপ

- পরের ভার্সনের ব্রেকিং চেঞ্জ দেখতে পড়ো: [Laravel Go 0.4 আপগ্রেড গাইড](/laravel-go/upgrading-laravel-go-to-0-4)
