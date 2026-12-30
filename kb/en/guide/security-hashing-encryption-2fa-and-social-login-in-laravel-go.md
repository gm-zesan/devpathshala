---
id: "security-hashing-encryption-2fa-and-social-login-in-laravel-go"
slug: "security-hashing-encryption-2fa-and-social-login-in-laravel-go"
translation_key: "security-hashing-encryption-2fa-and-social-login-in-laravel-go"
title_bn: "Laravel Go সিকিউরিটি টুলকিট: Hashing, Encryption, Email Verification, Password Reset, 2FA ও Social Login"
title_en: "Laravel Go Security Toolkit: Hashing, Encryption, Email Verification, Password Reset, 2FA and Social Login"
summary_bn: "Laravel Go (v0.7.0)-এ hash.Make/Check/NeedsRehash, crypt.EncryptString ও APP_PREVIOUS_KEYS কী রোটেশন, ইমেইল ভেরিফিকেশন, পাসওয়ার্ড রিসেট, TOTP 2FA (crypt.Encrypted) এবং auth/social OAuth লগইন শেখো।"
content_type: "guide"
track: "laravel-go"
category: "authentication"
tags: ["security", "hashing", "encryption", "2fa", "oauth", "social-login", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 12
prerequisites: ["authentication-in-laravel-go", "sending-email-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Hashing"
    url: "https://laravel.com/go/docs/hashing"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Encryption"
    url: "https://laravel.com/go/docs/encryption"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Email Verification"
    url: "https://laravel.com/go/docs/verification"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Resetting Passwords"
    url: "https://laravel.com/go/docs/passwords"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Two-Factor Authentication"
    url: "https://laravel.com/go/docs/two-factor-authentication"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Social Login"
    url: "https://laravel.com/go/docs/social-login"
    kind: "official-docs"
locale: "en"
summary_en: "Complete Laravel Go (v0.7.0) security toolkit: hash.Make/Check/NeedsRehash, crypt.EncryptString and APP_PREVIOUS_KEYS rotation, email verification, password resets, TOTP 2FA with crypt.Encrypted, and auth/social OAuth login."
---

## What You Will Learn

- Secure password hashing and automatic cost upgrades with `hash.Make`, `hash.Check`, and `hash.NeedsRehash`.
- Encrypting secrets with `crypt.EncryptString`, `crypt.DecryptString`, `crypt.Encrypted[T]` model fields, and zero-downtime `APP_PREVIOUS_KEYS` rotation.
- Sending email verification links (`auth.SendVerificationLink`) and password reset links (`auth.SendResetLink[models.User]`).
- Adding TOTP two-factor authentication (`*crypt.Encrypted[auth.TwoFactorCredentials]`) and Google/GitHub OAuth via `go.laravel.com/auth/social`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Security Feature | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Password hash | `Hash::make($pw)` / `Hash::check(...)` | `hash.Make(r, pw)` / `hash.Check(pw, hashed)` |
| Encrypt string | `Crypt::encryptString($s)` | `crypt.EncryptString(r, s)` |
| Encrypted model column | `'secret' => 'encrypted'` cast | `*crypt.Encrypted[T]` struct field |
| Email verification | `$user->sendEmailVerificationNotification()` | `auth.SendVerificationLink(r, &user)` |
| Password reset link | `Password::sendResetLink(...)` | `auth.SendResetLink[models.User](r, email)` |
| Social login | `Socialite::driver('google')->redirect()` | `social.Redirect(r, social.Google)` |

## Account Security Protection Flow

```mermaid
flowchart TD
    A["User Sign-up / Login"] --> B{"Password or OAuth?"}
    B -->|"Password"| C["hash.Check + hash.NeedsRehash"]
    B -->|"Google / GitHub"| D["social.Redirect -> social.User"]
    C --> E{"2FA Enabled?"}
    D --> E
    E -->|"Yes"| F["/two-factor-challenge (TOTP / Recovery Code)"]
    E -->|"No"| G["Authenticated Session"]
    F --> G
```

## When to Use, When to Avoid

| Feature | When to Use | When to Avoid |
| --- | --- | --- |
| `hash.Make` / `Check` | Passwords or one-way secrets that never need decryption | Third-party API tokens you must decrypt later (use `crypt`) |
| `crypt.EncryptString` | Merchant webhook secrets, OAuth tokens, 2FA secrets | Storing user passwords (always use `hash`) |
| `APP_PREVIOUS_KEYS` | Keeping old encrypted rows readable during `APP_KEY` rotation | Leaving retired keys forever after re-encryption finishes |

## Step-by-Step Implementation

### 1. Password Hashing and Automatic Rehashing

```go
hashed, err := hash.Make(r, form.Password)
if err != nil {
	return web.Fail(err)
}

if hash.Check(form.Password, user.Password) {
	if hash.NeedsRehash(r, user.Password) {
		// Upgrade password hash to current cost/algorithm and persist
		upgraded, err := hash.Make(r, form.Password)
		if err == nil {
			user.Password = upgraded
		}
	}
}
```

### 2. Encryption and Zero-Downtime `APP_KEY` Rotation

Encrypt merchant webhook secrets with `crypt.EncryptString` and `crypt.DecryptString`. During key rotation, keep previous keys comma-separated in `APP_PREVIOUS_KEYS`:

```ini
APP_KEY=base64:new-key-here...
APP_PREVIOUS_KEYS=base64:old-key-here...
```

```go
encSecret, err := crypt.EncryptString(r, form.WebhookSecret)
if err != nil {
	return web.Fail(err)
}

plainSecret, err := crypt.DecryptString(r, encSecret)
```

### 3. Email Verification, Password Reset, and TOTP 2FA

Add `HasVerifiedEmail()` and an encrypted 2FA field to your `User` model:

```go
type User struct {
	model.Model
	Email           string                                    `json:"email"`
	EmailVerifiedAt *time.Time                                `json:"email_verified_at"`
	TwoFactor       *crypt.Encrypted[auth.TwoFactorCredentials] `json:"-"`
}

func (u User) HasVerifiedEmail() bool {
	return u.EmailVerifiedAt != nil
}

func (u User) TwoFactorCredentials() *auth.TwoFactorCredentials {
	if u.TwoFactor == nil {
		return nil
	}
	v := u.TwoFactor.Value()
	return &v
}
```

Sending verification and password reset links:

```go
if err := auth.SendVerificationLink(r, &user); err != nil {
	return web.Fail(err)
}

if err := auth.SendResetLink[models.User](r, form.Email); err != nil {
	return web.Fail(err)
}
```

### 4. Google and GitHub Social Login (`auth/social`)

```go
// Redirect to OAuth provider
func Redirect(r *web.Request) *web.Response {
	return social.Redirect(r, social.Provider(r.PathValue("provider")))
}

// Read user profile on callback
func Callback(r *web.Request) *web.Response {
	profile, err := social.User(r, social.Provider(r.PathValue("provider")))
	if err != nil {
		return web.Fail(err)
	}
	// Find or create user from profile and call auth.Login(r, &user)
	return web.Redirect("/dashboard")
}
```

## Production Gotchas and Debugging

- **Leaking 2FA fields in JSON:** Always tag `TwoFactor` with `json:"-"` so encrypted credentials never serialize into API responses.
- **OAuth callback mismatch:** The callback URL configured in Google or GitHub must match `APP_URL` and the route path exactly.
- **Losing `APP_KEY`:** Without `APP_KEY`, every `crypt.Encrypted` column (including 2FA secrets) becomes unreadable. Store keys in a secret manager.

> [!WARNING]
> Always return the same generic success message from password reset endpoints whether or not an email exists, preventing account enumeration.

## Hands-On Mini Challenge

Add a `WebhookSecret *crypt.Encrypted[string]` field to DeshCourier's `Merchant` model, write a test verifying round-trip encryption/decryption, and use `AssertJSONMissingPath` to confirm `json:"-"` keeps it out of JSON responses.

## Next Steps

- Review session and token authentication fundamentals: [Authentication in Laravel Go](/laravel-go/authentication-in-laravel-go)
