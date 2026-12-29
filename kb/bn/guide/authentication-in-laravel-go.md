---
id: "authentication-in-laravel-go"
slug: "authentication-in-laravel-go"
locale: "bn"
translation_key: "authentication-in-laravel-go"
title_bn: "Laravel Go-তে অথেনটিকেশন: সেশন লগইন, অটো থ্রটলিং ও Personal Access Tokens"
title_en: "Authentication in Laravel Go: Sessions, Guards and Personal Access Tokens"
summary_bn: "Laravel Go (v0.7.0)-এ auth.Session, v0.6.0-এর বিল্ট-ইন ৫/মিনিট লগইন থ্রটলিং, auth.AttemptThrottled, r.User[T](), বিল্ট-ইন Personal Access Tokens (m.Tokens + auth.CreateToken) এবং v0.7.0 কাস্টম রিকোয়েস্ট গার্ড শেখো।"
content_type: "guide"
track: "laravel-go"
category: "authentication"
tags: ["authentication", "sessions", "api-tokens", "security", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 11
prerequisites: ["routing-and-handlers-in-laravel-go", "validation-in-laravel-go", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Authentication"
    url: "https://laravel.com/go/docs/authentication"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - API Authentication"
    url: "https://laravel.com/go/docs/api-authentication"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide (v0.6.0 & v0.7.0)"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Go-তে অথেনটিকেশন: সেশন লগইন, অটো থ্রটলিং ও Personal Access Tokens

যেকোনো বাস্তব SaaS বা লজিস্টিকস প্ল্যাটফর্মে দুধরনের অথেনটিকেশন লাগে: ওয়েব পোর্টালের জন্য **সেশন-ভিত্তিক লগইন**, আর মোবাইল অ্যাপ বা মার্চেন্ট ইন্টিগ্রেশনের জন্য **Bearer API টোকেন**।

Laravel Go-তে এই দুটোই ফ্রেমওয়ার্কের ভেতরে বিল্ট-ইন আছে! আলাদা Sanctum প্যাকেজ ইনস্টল করতে হয় না, আবার `v0.6.0` থেকে ব্রুট-ফোর্স ঠেকাতে লগইন থ্রটলিংও ডিফল্টভাবে চালু থাকে।

## কী শিখবে

- `bootstrap/app.go`-এ `auth.Session[models.User]{}` এবং `m.Tokens = true` + `m.TokenPrefix` সেটআপ করা।
- `auth.Attempt` (ডিফল্ট ৫/মিনিট থ্রটলিং), `auth.AttemptThrottled`, `auth.Login` ও `auth.Logout` + `inertia.ClearHistory`।
- `r.User[models.User]()` দিয়ে টাইপড লগইন ইউজার পড়া এবং `auth.Authenticate{}` / `auth.Guest{}` মিডলওয়্যার দিয়ে রাউট প্রোটেক্ট করা।
- `auth.CreateToken` দিয়ে স্কোপড Personal Access Token তৈরি এবং `v0.7.0` স্ট্যাটলেস কাস্টম রিকোয়েস্ট গার্ড লেখা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| Laravel PHP (+ Sanctum) | Laravel Go (`v0.7.0`) |
| --- | --- |
| `Auth::attempt($creds, $remember)` | `auth.Attempt(r, form.Email, form.Password, form.Remember)` (অটো ৫/মিনিট থ্রটল!) |
| `Auth::login($user)` | `auth.Login(r, &user, false)` |
| `$request->user()` | `r.User[models.User]()` (সরাসরি `*models.User` পয়েন্টার) |
| `Auth::logout()` | `auth.Logout(r)` + `inertia.ClearHistory(r)` |
| `middleware('auth')` / `middleware('guest')` | `route.Middleware(auth.Authenticate{})` / `route.Middleware(auth.Guest{})` |
| `Hash::make($pw)` | `hash.Make(r, form.Password)` |
| `$user->createToken('rider', ['parcels:scan'])` | `auth.CreateToken(r, user, "rider", auth.WithScopes("parcels:scan"))` |

পাশাপাশি লগইন হ্যান্ডলার দেখো:

```php
// Laravel PHP
if (! Auth::attempt($request->only('email', 'password'), $request->boolean('remember'))) {
    throw ValidationException::withMessages(['email' => __('auth.failed')]);
}
$request->session()->regenerate();
return redirect()->intended(route('dashboard'));
```

```go
// Laravel Go (v0.7.0): handlers/sessions/sessions.go
func Store(r *web.Request) *web.Response {
	form, err := r.Validate[SignIn]()
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Attempt(r, form.Email, form.Password, form.Remember); err != nil {
		return web.Fail(err)
	}

	return auth.RedirectIntendedRoute("dashboard")
}
```

## ডুয়াল অথেনটিকেশন ফ্লো (Web Session + API Token)

```mermaid
flowchart TB
    A[Incoming Request] --> B{Route Group}
    B -->|routes/web.go| C[auth.Session Middleware: Signed Cookie]
    B -->|routes/api.go| D[Bearer Token: personal_access_tokens SHA-256]
    C --> E[auth.Authenticate Middleware]
    D --> E
    E -->|Unauthenticated| F["Web: Redirect /login | API: 401 JSON"]
    E -->|Authenticated| G[Handler: r.User models.User]
```

## কখন ব্যবহার করবে, কখন করবে না

| পদ্ধতি | কখন ব্যবহার করবে | কখন করবে না |
| --- | --- | --- |
| `auth.Session[models.User]{}` | ব্রাউজার ওয়েব অ্যাপ ও একই ডোমেইনের Inertia SPA-তে | মোবাইল অ্যাপ বা থার্ড-পার্টি সার্ভার-টু-সার্ভার API-তে |
| বিল্ট-ইন Personal Access Tokens (`m.Tokens = true`) | DeshCourier রাইডার অ্যাপ, মার্চেন্ট ই-কমার্স প্লাগইন ও ওয়েবহুক ইন্টিগ্রেশনে | যদি তোমার আগে থেকেই কাস্টম HMAC বা লিগ্যাসি API-Key হেডার স্কিম থাকে |
| কাস্টম স্ট্যাটলেস Request Guard | লিগ্যাসি API কী, কাস্টম JWT বা এক্সটার্নাল আইডেন্টিটি প্রোভাইডারের জন্য | সাধারণ Bearer টোকেনের জন্য (বিল্ট-ইন PAT অনেক বেশি নিরাপদ ও কম কোড) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. `bootstrap/app.go`-এ সেশন ও API টোকেন চালু করা

```go
package bootstrap

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"

	"app/models"
)

// bootstrap/app.go-এর Middleware সেকশনে:
Middleware: func(m *laravel.Middleware, cfg *config.Config) {
	m.Web.Append(auth.Session[models.User]{})
	m.Tokens = true
	m.TokenPrefix = "dc_" // DeshCourier টোকেন সহজে চেনার ও সিক্রেট-স্ক্যানিংয়ের জন্য
},
```

> [!TIP]
> **ফোন নম্বর দিয়ে লগইন:** বাংলাদেশের মার্চেন্ট বা রাইডারদের জন্য ইমেইলের বদলে `phone` কলাম দিয়ে লগইন করাতে চাইলে শুধু লিখো: `m.Web.Append(auth.Session[models.User]{Username: "phone"})`।

### ২. সাইন-আপ, লগইন ও নিরাপদ লগআউট

```go
// সাইন-আপের পর সাথে সাথে লগইন
hashed, err := hash.Make(r, form.Password)
if err != nil {
	return web.Fail(err)
}

merchant := models.User{Name: form.Name, Email: form.Email, Password: hashed}
if err := model.Create(r, &merchant); err != nil {
	return web.Fail(err)
}

if err := auth.Login(r, &merchant, false); err != nil {
	return web.Fail(err)
}
return web.RedirectRoute("dashboard")
```

কাস্টম রেট লিমিট চাইলে `auth.AttemptThrottled` ব্যবহার করো:

```go
err = auth.AttemptThrottled(r, form.Email, form.Password, form.Remember, rate.PerMinute(3))
if err != nil {
	return web.Fail(err)
}
```

লগআউটের সময় Inertia ব্রাউজার হিস্ট্রি ক্লিয়ার করতে ভুলবে না, নাহলে Back বাটন চাপলে আগের পেজের ক্যাশড ডেটা দেখা যেতে পারে:

```go
func Destroy(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	inertia.ClearHistory(r)
	return web.Redirect("/")
}
```

### ৩. বিল্ট-ইন Personal Access Tokens (মাইগ্রেশন + ইস্যু + স্কোপ)

প্রথমে টোকেন টেবিলের মাইগ্রেশন তৈরি করো (`laravel make:migration create_personal_access_tokens_table`):

```go
package migrations

import (
	"context"

	"go.laravel.com/auth"
)

func createPersonalAccessTokensTable(ctx context.Context) error {
	return auth.CreateTokensTable(ctx)
}
```

এবার মার্চেন্ট সেটিংস পেজ থেকে স্কোপড API টোকেন তৈরি করো:

```go
token, err := auth.CreateToken(r, r.User[models.User](), form.Name,
	auth.WithScopes("parcels:read", "parcels:write"),
)
if err != nil {
	return web.Fail(err)
}

// প্লেইন-টেক্সট টোকেন শুধু একবারই পাওয়া যায় (ডাটাবেসে SHA-256 হ্যাশ থাকে)
inertia.Flash(r, "plain_text_token", token.PlainText())
return web.Back()
```

### ৪. কাস্টম স্ট্যাটলেস Request Guard (`v0.7.0` ক্লিন প্যাটার্ন)

নিজস্ব API টোকেন স্কিম দরকার হলে কাস্টম গার্ড ফাংশন লেখো:

```go
package apitokens

import (
	"crypto/sha256"
	"encoding/hex"

	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func User(r *web.Request) (*models.User, error) {
	token := r.BearerToken()
	if token == "" {
		return nil, auth.ErrUserNotFound
	}

	sum := sha256.Sum256([]byte(token))
	user, err := model.Query[models.User]().
		WhereEq("api_token", hex.EncodeToString(sum[:])).
		First(r)

	// v0.7.0+: মিসিং রো এরর সরাসরি রিটার্ন করা যায়, auth.Found র‍্যাপার লাগে না!
	return &user, err
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

> [!NOTE]
> **`v0.6.0` অটোমেটিক লগইন থ্রটলিং:** `auth.Attempt` ও `auth.Validate` এখন প্রতি লগইন ও ক্লায়েন্ট নেটওয়ার্কের জন্য ডিফল্টভাবে **প্রতি মিনিটে ৫ বার** চেষ্টার লিমিট দেয় এবং JSON ক্লায়েন্টকে `422`-এর বদলে `429` রেসপন্স পাঠায়। আগে থেকে ম্যানুয়াল `rate.Attempt` লিখে থাকলে সেটা মুছে ফেলো।

> [!NOTE]
> **`v0.7.0` কাস্টম গার্ডে `auth.Found` আর লাগে না:** `rustlaravel.com`-এর পুরনো গাইডে কাস্টম প্রোভাইডার বা রিকোয়েস্ট গার্ডে `auth.Found` ব্যবহার করা হয়েছে। `v0.7.0` থেকে কোয়েরির এরর সরাসরি রিটার্ন করলেই Laravel মিসিং রো-কে "no user" হিসেবে ধরে নেয়। কোনো বিদ্যমান ইউজারকে ইচ্ছে করে আটকাতে চাইলে `auth.ErrUserNotFound` রিটার্ন করো।

1. **ইমেইল লোয়ারকেস না করা**: সাইন-আপ ও লগইন দুটো ফর্মেই `` Email string `json:"email" transform:"lowercase"` `` দাও, নাহলে `Zesan@shop.bd` আর `zesan@shop.bd` আলাদা অ্যাকাউন্ট মনে হতে পারে।
2. **কোথায় কোন অথ কাজ করে**: `auth.Session` শুধু `routes/web.go`-তে কাজ করে। `routes/api.go`-তে সেশন থাকে না, সেখানে Bearer টোকেন বা রিকোয়েস্ট গার্ড চলে। আর কনসোল কমান্ডে কোনো রিকোয়েস্ট/ইউজার সেশন নেই।
3. **`r.User[models.User]()` নাল চেক**: `auth.Authenticate{}` মিডলওয়্যার নেই এমন পাবলিক রাউটে `r.User[models.User]()` কল করলে `nil` আসতে পারে, তাই অ্যাক্সেসের আগে `if user != nil` চেক দাও।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ (৮ মিনিট):**
DeshCourier-এর জন্য `bootstrap/app.go`-এ `dc_` প্রিফিক্সসহ Personal Access Tokens চালু করো, আর `POST /settings/tokens` রাউটে এমন একটি হ্যান্ডলার লেখো যা শুধু ভ্যালিডেটেড স্কোপ (`parcels:read`, `parcels:write`, `webhooks:manage`) নিয়ে টোকেন তৈরি করবে এবং `inertia.Flash` দিয়ে একবারের জন্য দেখাবে।

> [!TIP]
> **সমাধানের ইঙ্গিত:** `CreateToken` ভ্যালিডেশন স্ট্রাক্টে `` Scopes []string `json:"scopes"` `` ফিল্ড রেখে `rule.Each(rule.In("parcels:read", "parcels:write", "webhooks:manage"))` দিয়ে ভ্যালিডেট করো, তারপর `auth.WithScopes(form.Scopes...)` পাস করো।

## পরবর্তী ধাপ

অভিনন্দন! তুমি **Laravel Go Foundation (Batch 3)**-এর সব ৭টি কোর গাইড শেষ করেছ। এখন তুমি DeshCourier-এর মতো প্রোডাকশন-গ্রেড Laravel Go অ্যাপ তৈরি করতে প্রস্তুত! পরবর্তীতে কিউ, শিডিউলিং, ইভেন্ট ও ডিপ্লয়মেন্ট নিয়ে আমরা আরও গভীর গাইড যোগ করব।
