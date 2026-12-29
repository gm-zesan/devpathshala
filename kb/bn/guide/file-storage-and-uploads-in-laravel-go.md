---
id: "file-storage-and-uploads-in-laravel-go"
slug: "file-storage-and-uploads-in-laravel-go"
locale: "bn"
translation_key: "file-storage-and-uploads-in-laravel-go"
title_bn: "Laravel Go-তে File Storage ও Uploads: ডিস্ক, S3/R2, Temporary URL ও স্ট্রিমিং"
title_en: "File Storage and Uploads in Laravel Go: Disks, S3/R2, Temporary URLs and Streaming"
summary_bn: "Laravel Go (v0.7.0)-এ local/public/s3 ডিস্ক, জিরো-SDK S3 ও Cloudflare R2 সাইনিং, 8 MiB সেফটি লিমিট ও ReadStream/WriteStream, *web.Upload ভ্যালিডেশন, TemporaryUploadURL, ReadThroughDisk মাইগ্রেশন ও FakeDisk টেস্টিং শেখো।"
content_type: "guide"
track: "laravel-go"
category: "storage"
tags: ["storage", "uploads", "s3", "r2", "filesystem", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 11
prerequisites: ["validation-in-laravel-go", "routing-and-handlers-in-laravel-go"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - File Storage"
    url: "https://laravel.com/go/docs/filesystem"
    kind: "official-docs"
  - label: "Laravel Go Framework Source Docs - filesystem.md"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/filesystem.md"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide (v0.6.0)"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Go-তে File Storage ও Uploads: ডিস্ক, S3/R2, Temporary URL ও স্ট্রিমিং

**DeshCourier**-এর রাইডাররা পার্সেল ডেলিভারির পর কাস্টমারের স্বাক্ষর বা Proof-of-Delivery (POD) ছবি আপলোড করে, মার্চেন্টরা প্রাইভেট NID/ট্রেড লাইসেন্স PDF জমা দেয়, আর মাস শেষে বড় বড় CSV ম্যানিফেস্ট এক্সপোর্ট হয়।

Laravel Go-এর `storage` প্যাকেজে **AWS SDK বা Flysystem ছাড়াই** বিল্ট-ইন S3 রিকোয়েস্ট সাইনিং আছে। ফলে Amazon S3, Cloudflare R2, DigitalOcean Spaces বা MinIO সবই সরাসরি `.env` সেট করেই ব্যবহার করা যায়, আর লোকাল থেকে S3-এ জিরো-ডাউনটাইম মাইগ্রেশনের জন্য আছে বিল্ট-ইন `ReadThroughDisk`!

## কী শিখবে

- তিনটি বিল্ট-ইন ডিস্ক (`local`, `public`, `s3`) ও Cloudflare R2 / MinIO কনফিগারেশন।
- `storage.Get`-এর **8 MiB মেমরি সেফটি লিমিট** (`storage.ErrTooLarge`) এবং বড় ফাইলের জন্য `ReadStream` / `WriteStream`।
- `*web.Upload` দিয়ে ভ্যালিডেটেড ফাইল আপলোড (`Store` / `StoreAs`) এবং `v0.6.0`-এর `Limits.Uploads` বনাম `Limits.Body` পার্থক্য।
- প্রাইভেট ফাইলের জন্য `TemporaryURL` এবং সরাসরি ব্রাউজার-টু-বাকেট আপলোডের জন্য `TemporaryUploadURL`।
- `config.ReadThroughDisk` দিয়ে জিরো-ডাউনটাইম মাইগ্রেশন এবং `laraveltest.FakeDisk` দিয়ে টেস্টিং।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- |
| `Storage::put($path, $bytes)` | `storage.Put(r, path, bytes)` |
| `Storage::get($path)` | `storage.Get(r, path)` (৮ MiB ম্যাক্স; বড় ফাইলে `ReadStream`) |
| `$req->file('pod')->store('pods', 'public')` | `form.Pod.Store(r, storage.Use("public"), "pods")` |
| `Storage::temporaryUrl($p, now()->addMinutes(5))` | `storage.TemporaryURL(r, p, 5*time.Minute, storage.DownloadAs(...))` |
| `Storage::temporaryUploadUrl(...)` | `storage.TemporaryUploadURL(r, p, 5*time.Minute)` |
| `Storage::fake('public')` | `tests.New(t, laraveltest.FakeDisk("public"))` |

পাশাপাশি আপলোড কোড দেখো:

```php
// Laravel PHP
$request->validate(['photo' => ['required', 'image', 'max:2048']]);
$path = $request->file('photo')->store('pods', 'public');
```

```go
// Laravel Go (v0.7.0)
form, err := r.Validate[StorePod]()
path, err := form.Photo.Store(r, storage.Use("public"), "pods")
```

### তিনটি বিল্ট-ইন ডিস্ক

| ডিস্ক | লোকেশন | অ্যাক্সেস |
| --- | --- | --- |
| `local` (ডিফল্ট) | `storage/app/private` | শুধু তোমার হ্যান্ডলার ও `TemporaryURL` দিয়ে |
| `public` | `storage/app/public` | পাবলিকলি `/storage` পাথ থেকে অ্যাক্সেসযোগ্য |
| `s3` | `AWS_BUCKET` সেট করলেই চালু | বাকেট পলিসি ও সাইন্ড `TemporaryURL` অনুযায়ী |

## প্রোক্সি আপলোড বনাম ডাইরেক্ট বাকেট আপলোড (Mermaid)

```mermaid
sequenceDiagram
    participant B as Browser / Rider App
    participant G as Laravel Go Server
    participant S3 as S3 / Cloudflare R2
    Note over B,S3: বড় ফাইল হলে Direct Presigned Upload ব্যবহার করো
    B->>G: POST /api/v1/uploads/presign
    G->>B: TemporaryUploadURL (URL + Method + Headers)
    B->>S3: PUT file directly to bucket (Zero server RAM load!)
    S3-->>B: 200 OK
    B->>G: POST /api/v1/parcels/12/pod (save object key)
```

## কখন ব্যবহার করবে, কখন করবে না

| কেস | সেরা পদ্ধতি | কেন |
| --- | --- | --- |
| ছোট ছবি (রাইডার POD < 2 MB) | `*web.Upload` + `form.Photo.Store(...)` | সহজ সার্ভার-সাইড ভ্যালিডেশন (`rule.Image`, `rule.Max`) |
| বড় CSV/ভিডিও (> 10 MB) | `storage.TemporaryUploadURL` + `ReadStream` | সার্ভারের RAM ও ব্যান্ডউইথ বাঁচে |
| প্রাইভেট NID / ইনভয়েস PDF | `local` বা প্রাইভেট `s3` + `storage.TemporaryURL` | ৫ মিনিট পর লিংক অটো এক্সপায়ার হয় |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. Cloudflare R2 বা S3 কনফিগার করা (কোনো AWS SDK ছাড়াই!)

বাংলাদেশি স্টার্টআপের জন্য Cloudflare R2 (জিরো এগ্রেস ফি) খুবই জনপ্রিয়। `.env`-তে শুধু এই ভ্যারিয়েবলগুলো দিলেই `s3` ডিস্ক রেডি:

```ini
FILESYSTEM_DISK=s3
AWS_ACCESS_KEY_ID=your-r2-access-key
AWS_SECRET_ACCESS_KEY=your-r2-secret
AWS_DEFAULT_REGION=auto
AWS_BUCKET=deshcourier-media
AWS_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
AWS_URL=https://cdn.deshcourier.com
```

MinIO ব্যবহার করলে সাথে `AWS_USE_PATH_STYLE_ENDPOINT=true` যোগ করবে।

### ২. ভ্যালিডেটেড POD ছবি আপলোড (`*web.Upload`)

```go
// handlers/pods/pods.go
package pods

import (
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type StorePod struct {
	Photo *web.Upload `json:"photo"`
}

func (f *StorePod) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Photo, rule.Required, rule.Image, rule.Max(2048)), // সর্বোচ্চ 2 MB
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StorePod]()
	if err != nil {
		return web.Fail(err)
	}

	// কনটেন্ট অনুযায়ী নিরাপদ এক্সটেনশনসহ র‍্যান্ডম নামে সেভ হবে
	path, err := form.Photo.Store(r, storage.From(r), "pods")
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]string{"path": path})
}
```

নিজে ফাইলের নাম ঠিক করতে চাইলে `StoreAs(r, storage.Use("public"), "pods", fmt.Sprintf("parcel-%d.jpg", id))` ব্যবহার করো।

> [!WARNING]
> **v0.6.0+ নোট:** `Limits.Uploads` শুধু তখনই প্রযোজ্য যখন Laravel রিকোয়েস্টকে ফর্ম হিসেবে পার্স করে (`r.Validate`)। তুমি নিজে ম্যানুয়ালি মাল্টিপার্ট বডি পড়লে `Limits.Body` লিমিট কাজ করবে।

### ৩. বড় ফাইল পড়া: 8 MiB সেফটি লিমিট ও `ReadStream`

`storage.Get` পুরো ফাইল RAM-এ লোড করে, তাই ৮ MiB-এর বড় ফাইল হলে সে `storage.ErrTooLarge` দেয়! বড় CSV ম্যানিফেস্ট স্ট্রিম করে পড়ো:

```go
file, err := storage.ReadStream(ctx, "exports/dhaka-manifest.csv")
if err != nil {
	return err
}
defer file.Close()

reader := csv.NewReader(file)
// লাইন বাই লাইন প্রসেস করো, RAM কম থাকবে...
```

### ৪. প্রাইভেট ডাউনলোড (`TemporaryURL`) ও ডাইরেক্ট আপলোড (`TemporaryUploadURL`)

```go
// প্রাইভেট KYC PDF ডাউনলোডের ৫ মিনিটের সাইন্ড লিংক
link, err := storage.TemporaryURL(r, "kyc/merchant-42.pdf", 5*time.Minute,
	storage.DownloadAs("Merchant-KYC.pdf"),
	storage.ContentType("application/pdf"),
)

// বড় ফাইলের জন্য সরাসরি বাকেটে আপলোড লিংক
upload, err := storage.TemporaryUploadURL(r, "incoming/bulk-orders.csv", 5*time.Minute)
if err != nil {
	return web.Fail(err)
}
return web.JSON(map[string]any{
	"url":     upload.URL,
	"method":  upload.Method,
	"headers": upload.Header,
})
```

### ৫. লোকাল থেকে S3/R2-এ জিরো-ডাউনটাইম মাইগ্রেশন (`ReadThroughDisk`)

`bootstrap/app.go`-এর `configure` ফাংশনে `ReadThroughDisk` যোগ করলে নতুন সব রাইট যাবে `s3`-এ, আর পুরনো ফাইল `s3`-এ না পেলে অটোমেটিক `local` থেকে পড়ে `s3`-এ প্রমোট (কপি) করে দেবে!

```go
cfg.Filesystems.Disks["uploads"] = config.ReadThroughDisk{
	Primary:  "s3",
	Fallback: "local",
}
```

### ৬. `laraveltest.FakeDisk` দিয়ে আপলোড টেস্ট

```go
package feature_test

import (
	"os"
	"testing"

	"go.laravel.com/laraveltest"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/tests"
)

func TestRiderCanUploadPodPhoto(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
	rider := client.Create(factories.User)

	photo, err := os.ReadFile("testdata/pod.png")
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&rider).Upload("/pods", nil, webtest.File{
		Field:   "photo",
		Name:    "pod.png",
		Content: photo,
	}).AssertOK()

	client.Disk("public").AssertExists("pods/parcel-1.png")
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`storage.ErrTooLarge` এরর:** `storage.Get` ৮ MiB-এর বেশি ফাইল পড়তে অস্বীকার করে। বড় ফাইলে `storage.GetWithLimit(ctx, path, 32<<20)` অথবা `storage.ReadStream` ব্যবহার করো।
2. **v0.6.0-এ `Limits.Uploads` বনাম `Limits.Body`:** `Limits.Uploads` তখনই কার্যকর হয় যখন Laravel রিকোয়েস্টকে ফর্ম হিসেবে পার্স করে (`r.Validate`)। তোমার হ্যান্ডলার নিজে ম্যানুয়ালি মাল্টিপার্ট বডি পড়লে `Limits.Body` প্রযোজ্য হবে।
3. **লোকাল `storage/` ডিপ্লয়ে মুছে যেতে পারে:** কন্টেইনার বা Laravel Cloud-এ লোকাল ডিস্ক স্থায়ী নয়; প্রোডাকশনে সবসময় `s3` বা Laravel Cloud Object Storage ব্যবহার করো।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ:** মার্চেন্টের প্রাইভেট ইনভয়েস PDF (`invoices/inv-2026-12.pdf`) ইনলাইন প্রিভিউ দেখানোর জন্য ১০ মিনিট মেয়াদি একটি সাইন্ড `TemporaryURL` জেনারেট করো (`storage.InlineAs`) এবং `laraveltest.FakeDisk()` দিয়ে টেস্ট করো।

> **হিন্ট:** `storage.TemporaryURL(r, path, 10*time.Minute, storage.InlineAs("Invoice.pdf"), storage.ContentType("application/pdf"))`।

## পরবর্তী ধাপ

কিউ, ইভেন্ট, শিডিউলার আর স্টোরেজ সব রেডি! এবার তোমার Laravel Go অ্যাপকে প্রোডাকশনে ডিপ্লয় করা শেখো: [Deploying Laravel Go to Laravel Cloud](/tracks/laravel-go/deploying-laravel-go-to-laravel-cloud)।
