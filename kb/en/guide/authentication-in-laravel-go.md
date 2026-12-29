---
id: "authentication-in-laravel-go"
slug: "authentication-in-laravel-go"
locale: "en"
translation_key: "authentication-in-laravel-go"
title_bn: "Laravel Go-তে অথেনটিকেশন: সেশন লগইন, অটো থ্রটলিং ও Personal Access Tokens"
title_en: "Authentication in Laravel Go: Sessions, Guards and Personal Access Tokens"
summary_bn: "Laravel Go (v0.7.0)-এ auth.Session, v0.6.0-এর বিল্ট-ইন ৫/মিনিট লগইন থ্রটলিং, auth.AttemptThrottled, r.User[T](), বিল্ট-ইন Personal Access Tokens (m.Tokens + auth.CreateToken) এবং v0.7.0 কাস্টম রিকোয়েস্ট গার্ড শেখো।"
summary_en: "Learn about auth.Session in Laravel Go (v0.7.0), built-in 5/minute login throttling from v0.6.0, auth.AttemptThrottled, r.User[T](), built-in Personal Access Tokens (m.Tokens + auth.CreateToken), and custom request guards in v0.7.0."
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

# Authentication in Laravel Go: Sessions, Guards and Personal Access Tokens

Any real-world SaaS or logistics platform requires two types of authentication: **session-based login** for the web portal, and **Bearer API tokens** for mobile apps or merchant integrations.

In Laravel Go, both are built directly into the framework! You do not need to install a separate Sanctum package, and since `v0.6.0`, login throttling is enabled by default to prevent brute-force attacks.

## What You Will Learn

- Setting up `auth.Session[models.User]{}`, `m.Tokens = true`, and `m.TokenPrefix` in `bootstrap/app.go`.
- Using `auth.Attempt` (default 5/minute throttling), `auth.AttemptThrottled`, `auth.Login`, `auth.Logout`, and `inertia.ClearHistory`.
- Reading typed authenticated users with `r.User[models.User]()` and protecting routes using `auth.Authenticate{}` / `auth.Guest{}` middleware.
- Creating scoped Personal Access Tokens with `auth.CreateToken` and writing stateless custom request guards in `v0.7.0`.

## Quick Comparison (Laravel PHP vs. Laravel Go)

| Laravel PHP (+ Sanctum) | Laravel Go (`v0.7.0`) |
| --- | --- |
| `Auth::attempt($creds, $remember)` | `auth.Attempt(r, form.Email, form.Password, form.Remember)` (Auto 5/min throttle!) |
| `Auth::login($user)` | `auth.Login(r, &user, false)` |
| `$request->user()` | `r.User[models.User]()` (Returns a `*models.User` pointer) |
| `Auth::logout()` | `auth.Logout(r)` + `inertia.ClearHistory(r)` |
| `middleware('auth')` / `middleware('guest')` | `route.Middleware(auth.Authenticate{})` / `route.Middleware(auth.Guest{})` |
| `Hash::make($pw)` | `hash.Make(r, form.Password)` |
| `$user->createToken('rider', ['parcels:scan'])` | `auth.CreateToken(r, user, "rider", auth.WithScopes("parcels:scan"))` |

Compare the login handlers side-by-side:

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

## Dual Authentication Flow (Web Session + API Token)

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

## When to Use (and When Not To)

| Method | When to Use | When Not to Use |
| --- | --- | --- |
| `auth.Session[models.User]{}` | For browser web apps and Inertia SPAs on the same domain. | For mobile apps or third-party server-to-server APIs. |
| Built-in Personal Access Tokens (`m.Tokens = true`) | For the DeshCourier rider app, merchant e-commerce plugins, and webhook integrations. | If you already have a custom HMAC or legacy API-Key header scheme. |
| Custom Stateless Request Guard | For legacy API keys, custom JWTs, or external identity providers. | For standard Bearer tokens (built-in PAT is more secure and requires less code). |

## Step-by-Step Implementation

### 1. Enabling Sessions and API Tokens in `bootstrap/app.go`

```go
package bootstrap

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"

	"app/models"
)

// In the Middleware section of bootstrap/app.go:
Middleware: func(m *laravel.Middleware, cfg *config.Config) {
	m.Web.Append(auth.Session[models.User]{})
	m.Tokens = true
	m.TokenPrefix = "dc_" // For easy identification and secret scanning of DeshCourier tokens
},
```

> [!TIP]
> **Login with Phone Number:** If you want to allow Bangladeshi merchants or riders to log in using a `phone` column instead of email, simply write: `m.Web.Append(auth.Session[models.User]{Username: "phone"})`.

### 2. Sign-up, Login, and Secure Logout

```go
// Login immediately after sign-up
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

If you need a custom rate limit, use `auth.AttemptThrottled`:

```go
err = auth.AttemptThrottled(r, form.Email, form.Password, form.Remember, rate.PerMinute(3))
if err != nil {
	return web.Fail(err)
}
```

Don't forget to clear the Inertia browser history during logout, otherwise clicking the Back button might show cached data from the previous page:

```go
func Destroy(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	inertia.ClearHistory(r)
	return web.Redirect("/")
}
```

### 3. Built-in Personal Access Tokens (Migration + Issuance + Scopes)

First, create the migration for the tokens table (`laravel make:migration create_personal_access_tokens_table`):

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

Now, create a scoped API token from the merchant settings page:

```go
token, err := auth.CreateToken(r, r.User[models.User](), form.Name,
	auth.WithScopes("parcels:read", "parcels:write"),
)
if err != nil {
	return web.Fail(err)
}

// Plain-text tokens are only available once (stored as SHA-256 hashes in the database)
inertia.Flash(r, "plain_text_token", token.PlainText())
return web.Back()
```

### 4. Custom Stateless Request Guard (`v0.7.0` Clean Pattern)

If you need your own API token scheme, write a custom guard function:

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

	// v0.7.0+: Missing row errors can be returned directly; the auth.Found wrapper is no longer needed!
	return &user, err
}
```

## Production Gotchas and Debugging

> [!NOTE]
> **`v0.6.0` Automatic Login Throttling:** `auth.Attempt` and `auth.Validate` now default to a limit of **5 attempts per minute** per login/client network and send a `429` response instead of `422` to JSON clients. If you previously wrote manual `rate.Attempt` logic, you can remove it.

> [!NOTE]
> **`v0.7.0` Custom Guards no longer need `auth.Found`:** Older guides on `rustlaravel.com` used `auth.Found` in custom providers or request guards. From `v0.7.0` onwards, simply returning the query error allows Laravel to treat a missing row as "no user". If you want to explicitly block an existing user, return `auth.ErrUserNotFound`.

1. **Not Lowercasing Emails**: Use `` Email string `json:"email" transform:"lowercase"` `` in both sign-up and login forms. Otherwise, `Zesan@shop.bd` and `zesan@shop.bd` might be treated as separate accounts.
2. **Where Auth Works**: `auth.Session` only works in `routes/web.go`. Sessions do not exist in `routes/api.go`; use Bearer tokens or request guards there. Console commands have no request or user session.
3. **`r.User[models.User]()` Null Check**: Calling `r.User[models.User]()` on public routes without the `auth.Authenticate{}` middleware may return `nil`. Always check `if user != nil` before accessing fields.

## Try It Yourself

**Mini Challenge (8 minutes):**
Enable Personal Access Tokens for DeshCourier in `bootstrap/app.go` with the `dc_` prefix. Then, write a handler for the `POST /settings/tokens` route that creates a token only with validated scopes (`parcels:read`, `parcels:write`, `webhooks:manage`) and displays it once using `inertia.Flash`.

> [!TIP]
> **Solution Hint:** In your validation struct, include a `` Scopes []string `json:"scopes"` `` field and validate it using `rule.Each(rule.In("parcels:read", "parcels:write", "webhooks:manage"))`. Then, pass `auth.WithScopes(form.Scopes...)` to `CreateToken`.

## Next Steps

Congratulations! You have completed all 7 core guides of the **Laravel Go Foundation (Batch 3)**. You are now ready to build production-grade Laravel Go apps like DeshCourier! We will add more in-depth guides on queues, scheduling, events, and deployment in the future.
