---
id: "sessions-cookies-csrf-and-urls-in-laravel-go"
slug: "sessions-cookies-csrf-and-urls-in-laravel-go"
translation_key: "sessions-cookies-csrf-and-urls-in-laravel-go"
title_bn: "Laravel Go-তে সেশন, কুকি, CSRF সুরক্ষা ও Signed URLs"
title_en: "Sessions, Cookies, CSRF Protection and Signed URLs in Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ r.Session().Value[T], এনক্রিপ্টেড কুকি (cookie.New/WithCookie), ValidateCSRFToken (Sec-Fetch-Site ও XSRF-TOKEN), এবং urls.TemporarySignedRoute ও middleware.ValidateSignature শেখো।"
content_type: "guide"
track: "laravel-go"
category: "sessions"
tags: ["session", "cookies", "csrf", "urls", "signed-urls", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["routing-and-handlers-in-laravel-go", "authentication-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Session"
    url: "https://laravel.com/go/docs/session"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Cookies"
    url: "https://laravel.com/go/docs/cookies"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - CSRF Protection"
    url: "https://laravel.com/go/docs/csrf"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - URL Generation"
    url: "https://laravel.com/go/docs/urls"
    kind: "official-docs"
locale: "bn"
---

## কী শিখবে

- `r.Session().Value[T]`, `ValueOr` ও `r.HasSession()` দিয়ে টাইপ-সেফ সেশন ম্যানেজমেন্ট (এবং API রাউটে প্যানিক এড়ানো)।
- `cookie.New`, `cookie.Forever` ও `WithCookie` দিয়ে অটো-এনক্রিপ্টেড কুকি তৈরি ও পড়া।
- `ValidateCSRFToken` কীভাবে `Sec-Fetch-Site` ও `XSRF-TOKEN` দিয়ে ব্রাউজার ফর্ম ও Inertia/fetch রিকোয়েস্ট সুরক্ষিত রাখে।
- `urls.Route`, `urls.SignedRoute`, `urls.TemporarySignedRoute` এবং `middleware.ValidateSignature{}` দিয়ে নিরাপদ ইনভয়েস ডাউনলোড ও আনসাবস্ক্রাইব লিংক বানানো।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কাজের ধরন | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| সেশন পড়া | `session('hub_id')` | `r.Session().Value[int64]("hub_id")` |
| ডিফল্টসহ সেশন | `session('theme', 'light')` | `r.Session().ValueOr("theme", "light")` |
| কুকি সেট করা | `cookie('theme', 'dark', 43200)` | `res.WithCookie(cookie.New("theme", "dark", 30*24*time.Hour))` |
| কুকি পড়া | `$request->cookie('theme')` | `c, err := r.Cookie("theme")` |
| নেমড রাউট URL | `route('parcels.show', $id)` | `urls.Route(r, "parcels.show", id)` |
| টেম্পোরারি সাইন্ড URL | `URL::temporarySignedRoute(...)` | `urls.TemporarySignedRoute(r, "invoices.download", 30*time.Minute, id)` |
| সিগনেচার মিডলওয়্যার | `->middleware('signed')` | `.Middleware(middleware.ValidateSignature{})` |

## Signed URL ও CSRF ভেরিফিকেশন ফ্লো

```mermaid
flowchart TD
    A["Request আসে"] --> B{"Web রাউট (POST/PUT/DELETE)?"}
    B -->|"হ্যাঁ"| C["ValidateCSRFToken: Sec-Fetch-Site বা XSRF-TOKEN চেক"]
    C -->|"ফেইল"| D["403 + X-CSRF-Error: token-mismatch"]
    C -->|"পাস"| E["Handler চলে"]
    B -->|"GET Signed Link"| F["middleware.ValidateSignature{}"]
    F -->|"মেয়াদ শেষ বা টেম্পার্ড"| G["403 Forbidden"]
    F -->|"বৈধ"| E
```

## কখন ব্যবহার করবে, কখন করবে না

| ফিচার | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| Session (`r.Session()`) | ওয়েব ইউজার লগইন, ফ্ল্যাশ মেসেজ, ড্যাশবোর্ড প্রিফারেন্স | স্ট্যাটলেস `api` রাউটে (সেশন না থাকলে প্যানিক করে) |
| Encrypted Cookie | থিম, ভাষা বা কনসেন্ট প্রিফারেন্স ক্লায়েন্টে রাখতে | বড় ডেটা বা টোকেন লিস্টে (প্রতি রিকোয়েস্টে হেডার ভারী হয়) |
| Signed URL | ইনভয়েস ডাউনলোড, ইমেইল আনসাবস্ক্রাইব, পেমেন্ট লিংক | স্থায়ী পাবলিক পার্সেল ট্র্যাকিং পেজে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. টাইপ-সেফ সেশন রিড ও `r.HasSession()` গার্ড

ওয়েব মিডলওয়্যার গ্রুপে `r.Session()` চালু থাকে। শেয়ার্ড মিডলওয়্যারে সেশন ব্যবহার করার আগে সবসময় `r.HasSession()` চেক করো:

```go
func SwitchHub(r *web.Request) *web.Response {
	theme := r.Session().ValueOr("theme", "light")
	locale, ok := r.Session().Value[string]("settings.locale")
	if !ok {
		locale = "bn"
	}

	return web.JSON(map[string]string{
		"theme":  theme,
		"locale": locale,
	})
}
```

### ২. অটো-এনক্রিপ্টেড কুকি রিড ও অ্যাটাচ করা

`web` গ্রুপে প্রতিটি কুকি অটো এনক্রিপ্ট ও ডিক্রিপ্ট হয়। কেউ ব্রাউজারে কুকি বদলে দিলে ডিক্রিপশন ফেইল হয়ে `http.ErrNoCookie` আসে:

```go
func SavePreferences(r *web.Request) *web.Response {
	current := "light"
	if c, err := r.Cookie("theme"); err == nil {
		current = c.Value
	}

	nextTheme := "dark"
	if current == "dark" {
		nextTheme = "light"
	}

	return web.Redirect("/settings").
		WithCookie(cookie.New("theme", nextTheme, 30*24*time.Hour)).
		WithCookie(cookie.Forever("cookie_consent", "accepted"))
}
```

### ৩. CSRF সুরক্ষা ও `fetch` হেডার

`ValidateCSRFToken` প্রথমে আধুনিক ব্রাউজারের `Sec-Fetch-Site` চেক করে এবং ব্যাকআপ হিসেবে সেশন টোকেন যাচাই করে। Axios ও Inertia নিজে থেকেই `XSRF-TOKEN` কুকি পড়ে `X-XSRF-TOKEN` হেডারে পাঠায়। কাঁচা `fetch` ব্যবহার করলে লেআউটের `<meta name="csrf-token">` থেকে `X-CSRF-TOKEN` হেডার পাঠাও।

### ৪. DeshCourier ইনভয়েস ডাউনলোডে Temporary Signed URL

মার্চেন্টের COD ইনভয়েস ৩০ মিনিটের জন্য নিরাপদ ডাউনলোড লিংক হিসেবে পাঠাতে `urls.TemporarySignedRoute` ও `middleware.ValidateSignature{}` ব্যবহার করো:

```go
// রাউট রেজিস্ট্রেশন (routes/web.go)
route.Get("/invoices/{invoice}/download", invoices.Download).
	Name("invoices.download").
	Middleware(middleware.ValidateSignature{})

// হ্যান্ডলারে লিংক তৈরি
link, err := urls.TemporarySignedRoute(r, "invoices.download", 30*time.Minute, invoice.ID)
if err != nil {
	return web.Fail(err)
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **API রাউটে `r.Session()` কল করা:** `StartSession` না চলা রাউটে `r.Session()` প্যানিক করে। মিডলওয়্যারে সবসময় `r.HasSession()` আগে চেক করো।
- **প্লেইন HTTP-তে `Sec-Fetch-Site` না আসা:** কোনো ব্রাউজারই প্লেইন HTTP-তে `Sec-Fetch-Site` পাঠায় না, তাই সব ফর্ম ও JS কল থেকে CSRF টোকেন পাঠানো বাধ্যতামূলক।
- **Signed URL-এ `APP_KEY` বদলে ফেলা:** `APP_KEY` রোটেট করলে পুরনো Signed URL-গুলো অবৈধ হয়ে যাবে; রোটেশনের সময় `APP_PREVIOUS_KEYS` ব্যবহার করো।

> [!TIP]
> কোনো নির্দিষ্ট ডেডলাইন পর্যন্ত লিংক চালু রাখতে চাইলে `urls.TemporarySignedRouteUntil(r, "invoices.pay", invoice.DueAt, &invoice)` ব্যবহার করো।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য একটি `/merchants/{merchant}/unsubscribe` রাউট বানাও যেটি `middleware.ValidateSignature{}` দিয়ে প্রোটেক্টেড থাকবে, এবং একটি হেল্পার লেখো যা `urls.SignedRoute(r, "merchants.unsubscribe", merchant.ID)` দিয়ে স্থায়ী সাইন্ড লিংক তৈরি করবে।

## পরবর্তী ধাপ

- কাস্টম মিডলওয়্যার ও রেট লিমিটিং শিখতে পড়ো: [Laravel Go-তে মিডলওয়্যার, রিকোয়েস্ট, রেসপন্স ও রেট লিমিটিং](/laravel-go/middleware-requests-and-responses-in-laravel-go)
- হ্যাশিং ও এনক্রিপশন গভীরভাবে জানতে পড়ো: [Laravel Go সিকিউরিটি টুলকিট](/laravel-go/security-hashing-encryption-2fa-and-social-login-in-laravel-go)
