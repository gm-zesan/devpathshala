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
locale: "en"
summary_en: "Learn type-safe sessions (r.Session().Value[T]), encrypted cookies (cookie.New/WithCookie), ValidateCSRFToken (Sec-Fetch-Site and XSRF-TOKEN), and signed URLs (urls.TemporarySignedRoute + middleware.ValidateSignature) in Laravel Go (v0.7.0)."
---

## What You Will Learn

- Type-safe session access with `r.Session().Value[T]`, `ValueOr`, and `r.HasSession()` to avoid panics on stateless routes.
- Creating and reading automatically encrypted cookies with `cookie.New`, `cookie.Forever`, and `WithCookie`.
- How `ValidateCSRFToken` protects forms, Inertia, and `fetch` calls using `Sec-Fetch-Site` and `XSRF-TOKEN`.
- Generating tamper-proof invoice download and unsubscribe links with `urls.Route`, `urls.SignedRoute`, `urls.TemporarySignedRoute`, and `middleware.ValidateSignature{}`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Task | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Read session | `session('hub_id')` | `r.Session().Value[int64]("hub_id")` |
| Session with default | `session('theme', 'light')` | `r.Session().ValueOr("theme", "light")` |
| Attach cookie | `cookie('theme', 'dark', 43200)` | `res.WithCookie(cookie.New("theme", "dark", 30*24*time.Hour))` |
| Read cookie | `$request->cookie('theme')` | `c, err := r.Cookie("theme")` |
| Named route URL | `route('parcels.show', $id)` | `urls.Route(r, "parcels.show", id)` |
| Temporary signed URL | `URL::temporarySignedRoute(...)` | `urls.TemporarySignedRoute(r, "invoices.download", 30*time.Minute, id)` |
| Signature middleware | `->middleware('signed')` | `.Middleware(middleware.ValidateSignature{})` |

## Signed URL and CSRF Verification Flow

```mermaid
flowchart TD
    A["Request arrives"] --> B{"Web Route (POST/PUT/DELETE)?"}
    B -->|"Yes"| C["ValidateCSRFToken: check Sec-Fetch-Site or XSRF-TOKEN"]
    C -->|"Fail"| D["403 + X-CSRF-Error: token-mismatch"]
    C -->|"Pass"| E["Run Handler"]
    B -->|"GET Signed Link"| F["middleware.ValidateSignature{}"]
    F -->|"Expired or Tampered"| G["403 Forbidden"]
    F -->|"Valid"| E
```

## When to Use, When to Avoid

| Feature | When to Use | When to Avoid |
| --- | --- | --- |
| Session (`r.Session()`) | Web login state, flash messages, dashboard preferences | Stateless `api` routes (calling `r.Session()` panics) |
| Encrypted Cookie | Client-side theme, locale, or consent flags | Large payloads or token lists (bloats every request header) |
| Signed URL | Invoice downloads, email unsubscribe links, payment links | Permanent public parcel tracking pages |

## Step-by-Step Implementation

### 1. Type-Safe Session Reads and `r.HasSession()` Guard

The `web` middleware group enables `r.Session()`. In shared middleware that may run on API routes, always check `r.HasSession()` first:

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

### 2. Reading and Attaching Auto-Encrypted Cookies

On `web` routes, cookies are encrypted and decrypted automatically. If a client tampers with a cookie value, decryption fails and `r.Cookie` returns `http.ErrNoCookie`:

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

### 3. CSRF Protection and `fetch` Headers

`ValidateCSRFToken` first inspects `Sec-Fetch-Site` on modern HTTPS requests and falls back to the session CSRF token. Axios and Inertia automatically read the `XSRF-TOKEN` cookie and send `X-XSRF-TOKEN`. For plain `fetch`, render the token in a `<meta name="csrf-token">` tag and pass it in `X-CSRF-TOKEN`.

### 4. Temporary Signed URLs for DeshCourier Invoices

Issue a 30-minute signed download link for a merchant's COD invoice using `urls.TemporarySignedRoute` and verify it with `middleware.ValidateSignature{}`:

```go
// Route registration (routes/web.go)
route.Get("/invoices/{invoice}/download", invoices.Download).
	Name("invoices.download").
	Middleware(middleware.ValidateSignature{})

// Generating the link in a handler
link, err := urls.TemporarySignedRoute(r, "invoices.download", 30*time.Minute, invoice.ID)
if err != nil {
	return web.Fail(err)
}
```

## Production Gotchas and Debugging

- **Calling `r.Session()` on API routes:** Routes without `StartSession` panic on `r.Session()`. Guard shared middleware with `r.HasSession()`.
- **No `Sec-Fetch-Site` over plain HTTP:** Browsers never send `Sec-Fetch-Site` on HTTP, so every form and JS request must still include the CSRF token.
- **Rotating `APP_KEY` with active signed URLs:** Changing `APP_KEY` invalidates outstanding signed URLs unless old keys are listed in `APP_PREVIOUS_KEYS`.

> [!TIP]
> To expire a signed URL at a specific timestamp (such as an invoice due date), use `urls.TemporarySignedRouteUntil(r, "invoices.pay", invoice.DueAt, &invoice)`.

## Hands-On Mini Challenge

Create a `/merchants/{merchant}/unsubscribe` route for DeshCourier protected by `middleware.ValidateSignature{}`, and write a helper that generates permanent signed links via `urls.SignedRoute(r, "merchants.unsubscribe", merchant.ID)`.

## Next Steps

- Build custom middleware and rate limiters: [Middleware, Requests, Responses and Rate Limiting in Laravel Go](/laravel-go/middleware-requests-and-responses-in-laravel-go)
- Explore hashing, encryption, 2FA, and OAuth: [Laravel Go Security Toolkit](/laravel-go/security-hashing-encryption-2fa-and-social-login-in-laravel-go)
