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
locale: "bn"
---

## কী শিখবে

- `hash.Make`, `hash.Check` ও `hash.NeedsRehash` দিয়ে নিরাপদ পাসওয়ার্ড হ্যাশিং ও আপগ্রেড।
- `crypt.EncryptString`, `crypt.DecryptString`, `crypt.Encrypted[T]` মডেল ফিল্ড ও `APP_PREVIOUS_KEYS` দিয়ে জিরো-ডাউনটাইম কী রোটেশন।
- `auth.SendVerificationLink` দিয়ে ইমেইল ভেরিফিকেশন এবং `auth.SendResetLink[models.User]` দিয়ে পাসওয়ার্ড রিসেট।
- `*crypt.Encrypted[auth.TwoFactorCredentials]` দিয়ে TOTP 2FA এবং `go.laravel.com/auth/social` দিয়ে Google/GitHub OAuth লগইন।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| সিকিউরিটি ফিচার | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| পাসওয়ার্ড হ্যাশ | `Hash::make($pw)` / `Hash::check(...)` | `hash.Make(r, pw)` / `hash.Check(pw, hashed)` |
| স্ট্রিং এনক্রিপ্ট | `Crypt::encryptString($s)` | `crypt.EncryptString(r, s)` |
| এনক্রিপ্টেড মডেল কলাম | `'secret' => 'encrypted'` কাস্ট | `*crypt.Encrypted[T]` স্ট্রাক্ট ফিল্ড |
| ইমেইল ভেরিফিকেশন | `$user->sendEmailVerificationNotification()` | `auth.SendVerificationLink(r, &user)` |
| পাসওয়ার্ড রিসেট লিংক | `Password::sendResetLink(...)` | `auth.SendResetLink[models.User](r, email)` |
| সোশ্যাল লগইন | `Socialite::driver('google')->redirect()` | `social.Redirect(r, social.Google)` |

## সিকিউরিটি অ্যাকাউন্ট প্রোটেকশন ফ্লো

```mermaid
flowchart TD
    A["ইউজার সাইন-আপ / লগইন"] --> B{"পাসওয়ার্ড নাকি OAuth?"}
    B -->|"পাসওয়ার্ড"| C["hash.Check + hash.NeedsRehash"]
    B -->|"Google / GitHub"| D["social.Redirect -> social.User"]
    C --> E{"2FA চালু আছে?"}
    D --> E
    E -->|"হ্যাঁ"| F["/two-factor-challenge (TOTP / Recovery Code)"]
    E -->|"না"| G["Authenticated Session"]
    F --> G
```

## কখন ব্যবহার করবে, কখন করবে না

| ফিচার | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `hash.Make` / `Check` | পাসওয়ার্ড বা ওয়ান-ওয়ে সিক্রেট (যেটা আর ডিক্রিপ্ট করার দরকার নেই) | থার্ড-পার্টি API টোকেন যা পরে ডিক্রিপ্ট করে কল করতে হবে (ওখানে `crypt`) |
| `crypt.EncryptString` | মার্চেন্টের webhook সিক্রেট, OAuth টোকেন, 2FA সিক্রেট | পাসওয়ার্ড স্টোর করতে (পাসওয়ার্ড সবসময় `hash` করো) |
| `APP_PREVIOUS_KEYS` | `APP_KEY` রোটেশনের সময় পুরনো এনক্রিপ্টেড কলাম পড়তে | চিরকাল রেখে দেওয়া (রি-এনক্রিপ্ট শেষ হলে পুরনো কী মুছে ফেলো) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. পাসওয়ার্ড হ্যাশিং ও অটো রি-হ্যাশ

```go
hashed, err := hash.Make(r, form.Password)
if err != nil {
	return web.Fail(err)
}

if hash.Check(form.Password, user.Password) {
	if hash.NeedsRehash(r, user.Password) {
		// নতুন কস্ট/অ্যালগরিদমে পাসওয়ার্ড আপগ্রেড করে সেভ করো
		upgraded, err := hash.Make(r, form.Password)
		if err == nil {
			user.Password = upgraded
		}
	}
}
```

### ২. এনক্রিপশন ও জিরো-ডাউনটাইম `APP_KEY` রোটেশন

মার্চেন্টের webhook সিক্রেট এনক্রিপ্ট করে রাখতে `crypt.EncryptString` ও `crypt.DecryptString` ব্যবহার করো। নতুন `APP_KEY` সেট করলে পুরনো কীগুলো কমা দিয়ে `APP_PREVIOUS_KEYS`-এ রাখো:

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

### ৩. ইমেইল ভেরিফিকেশন, পাসওয়ার্ড রিসেট ও TOTP 2FA

মডেলে `HasVerifiedEmail()` ও এনক্রিপ্টেড 2FA ফিল্ড যোগ করো:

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

ভেরিফিকেশন ও রিসেট লিংক পাঠানো:

```go
if err := auth.SendVerificationLink(r, &user); err != nil {
	return web.Fail(err)
}

if err := auth.SendResetLink[models.User](r, form.Email); err != nil {
	return web.Fail(err)
}
```

### ৪. Google / GitHub সোশ্যাল লগইন (`auth/social`)

```go
// OAuth প্রোভাইডারে রিডাইরেক্ট
func Redirect(r *web.Request) *web.Response {
	return social.Redirect(r, social.Provider(r.PathValue("provider")))
}

// কলব্যাকে ইউজার প্রোফাইল পড়া
func Callback(r *web.Request) *web.Response {
	profile, err := social.User(r, social.Provider(r.PathValue("provider")))
	if err != nil {
		return web.Fail(err)
	}
	// প্রোফাইল থেকে ইউজার খুঁজে auth.Login(r, &user) কল করো
	return web.Redirect("/dashboard")
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **2FA ফিল্ড JSON-এ লিক হওয়া:** `TwoFactor` ফিল্ডে সবসময় `json:"-"` ট্যাগ দাও যাতে API রেসপন্সে কখনোই এনক্রিপ্টেড পে-লোড না যায়।
- **সোশ্যাল কলব্যাক URL মিসম্যাচ:** Google/GitHub কনসোলে দেওয়া callback URL আর তোমার `APP_URL` একদম হুবহু মিলতে হবে।
- **`APP_KEY` হারিয়ে ফেলা:** `APP_KEY` হারালে ডাটাবেসের সব `crypt.Encrypted` কলাম (2FA সিক্রেটসহ) আর পড়া যাবে না। নিরাপদ সিক্রেট ম্যানেজারে ব্যাকআপ রাখো।

> [!WARNING]
> পাসওয়ার্ড রিসেট এন্ডপয়েন্টে ইউজার ইমেইল পাওয়া না গেলেও আলাদা এরর না দেখিয়ে সবসময় একই জেনেরিক সাকসেস মেসেজ দেখাও, যাতে অ্যাকাউন্ট এনুমারেশন আটকানো যায়।

## নিজে চেষ্টা করো

DeshCourier-এর `Merchant` মডেলে একটি `WebhookSecret *crypt.Encrypted[string]` ফিল্ড যোগ করে এনক্রিপ্ট ও ডিক্রিপ্ট করার টেস্ট লেখো, এবং `json:"-"` ট্যাগের কারণে সেটি JSON রেসপন্সে নেই তা `AssertJSONMissingPath` দিয়ে যাচাই করো।

## পরবর্তী ধাপ

- রিয়েল-টাইম ও ফ্রন্টএন্ড বিল্ড করতে পড়ো: [Laravel Go-তে অথেনটিকেশন](/laravel-go/authentication-in-laravel-go)
