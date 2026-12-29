---
id: "file-storage-and-uploads-in-laravel-go"
slug: "file-storage-and-uploads-in-laravel-go"
locale: "en"
translation_key: "file-storage-and-uploads-in-laravel-go"
title_bn: "Laravel Go-তে File Storage ও Uploads: ডিস্ক, S3/R2, Temporary URL ও স্ট্রিমিং"
title_en: "File Storage and Uploads in Laravel Go: Disks, S3/R2, Temporary URLs and Streaming"
summary_bn: "Laravel Go (v0.7.0)-এ local/public/s3 ডিস্ক, জিরো-SDK S3 ও Cloudflare R2 সাইনিং, 8 MiB সেফটি লিমিট ও ReadStream/WriteStream, *web.Upload ভ্যালিডেশন, TemporaryUploadURL, ReadThroughDisk মাইগ্রেশন ও FakeDisk টেস্টিং শেখো।"
summary_en: "Learn local/public/s3 disks, zero-SDK S3 and Cloudflare R2 signing, the 8 MiB safety limit and ReadStream/WriteStream, *web.Upload validation, TemporaryUploadURL, ReadThroughDisk migrations, and FakeDisk testing in Laravel Go (v0.7.0)."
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

# File Storage and Uploads in Laravel Go: Disks, S3/R2, Temporary URLs and Streaming

In **DeshCourier**, riders upload customer signatures or Proof-of-Delivery (POD) photos after parcel delivery, merchants submit private NID/trade license PDFs, and large CSV manifests are exported at the end of the month.

Laravel Go's `storage` package includes built-in S3 request signing **without needing the AWS SDK or Flysystem**. As a result, Amazon S3, Cloudflare R2, DigitalOcean Spaces, or MinIO can all be configured directly using `.env`. Plus, for zero-downtime migration from local to S3, there is built-in `ReadThroughDisk`!

## What You Will Learn

- Three built-in disks (`local`, `public`, `s3`) and Cloudflare R2 / MinIO configuration.
- `storage.Get`'s **8 MiB memory safety limit** (`storage.ErrTooLarge`) and `ReadStream` / `WriteStream` for large files.
- Validated file uploads (`Store` / `StoreAs`) with `*web.Upload` and the difference between `v0.6.0`'s `Limits.Uploads` vs `Limits.Body`.
- `TemporaryURL` for private files and `TemporaryUploadURL` for direct browser-to-bucket uploads.
- Zero-downtime migration with `config.ReadThroughDisk` and testing with `laraveltest.FakeDisk`.

## Quick Comparison (Laravel PHP vs Laravel Go)

| Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- |
| `Storage::put($path, $bytes)` | `storage.Put(r, path, bytes)` |
| `Storage::get($path)` | `storage.Get(r, path)` (8 MiB max; `ReadStream` for large files) |
| `$req->file('pod')->store('pods', 'public')` | `form.Pod.Store(r, storage.Use("public"), "pods")` |
| `Storage::temporaryUrl($p, now()->addMinutes(5))` | `storage.TemporaryURL(r, p, 5*time.Minute, storage.DownloadAs(...))` |
| `Storage::temporaryUploadUrl(...)` | `storage.TemporaryUploadURL(r, p, 5*time.Minute)` |
| `Storage::fake('public')` | `tests.New(t, laraveltest.FakeDisk("public"))` |

Take a look at the upload code side by side:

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

### Three Built-in Disks

| Disk | Location | Access |
| --- | --- | --- |
| `local` (default) | `storage/app/private` | Accessible only via your handler and `TemporaryURL` |
| `public` | `storage/app/public` | Publicly accessible via the `/storage` path |
| `s3` | Enabled as soon as `AWS_BUCKET` is set | Governed by bucket policy and signed `TemporaryURL` |

## Proxy Uploads vs Direct Bucket Uploads (Mermaid)

```mermaid
sequenceDiagram
    participant B as Browser / Rider App
    participant G as Laravel Go Server
    participant S3 as S3 / Cloudflare R2
    Note over B,S3: For large files, use Direct Presigned Upload
    B->>G: POST /api/v1/uploads/presign
    G->>B: TemporaryUploadURL (URL + Method + Headers)
    B->>S3: PUT file directly to bucket (Zero server RAM load!)
    S3-->>B: 200 OK
    B->>G: POST /api/v1/parcels/12/pod (save object key)
```

## When to Use and When Not to Use

| Case | Best Approach | Why |
| --- | --- | --- |
| Small images (rider POD < 2 MB) | `*web.Upload` + `form.Photo.Store(...)` | Easy server-side validation (`rule.Image`, `rule.Max`) |
| Large CSV/video (> 10 MB) | `storage.TemporaryUploadURL` + `ReadStream` | Saves server RAM and bandwidth |
| Private NID / Invoice PDF | `local` or private `s3` + `storage.TemporaryURL` | Links expire automatically after 5 minutes |

## Step-by-Step Implementation

### 1. Configuring Cloudflare R2 or S3 (Without Any AWS SDK!)

For Bangladeshi startups, Cloudflare R2 (zero egress fees) is very popular. Just set these variables in `.env` and the `s3` disk is ready:

```ini
FILESYSTEM_DISK=s3
AWS_ACCESS_KEY_ID=your-r2-access-key
AWS_SECRET_ACCESS_KEY=your-r2-secret
AWS_DEFAULT_REGION=auto
AWS_BUCKET=deshcourier-media
AWS_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
AWS_URL=https://cdn.deshcourier.com
```

If you use MinIO, also add `AWS_USE_PATH_STYLE_ENDPOINT=true`.

### 2. Validated POD Photo Upload (`*web.Upload`)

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
		rule.Field(&f.Photo, rule.Required, rule.Image, rule.Max(2048)), // max 2 MB
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StorePod]()
	if err != nil {
		return web.Fail(err)
	}

	// Saved under a random name with a safe extension based on content type
	path, err := form.Photo.Store(r, storage.From(r), "pods")
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]string{"path": path})
}
```

If you want to specify the file name yourself, use `StoreAs(r, storage.Use("public"), "pods", fmt.Sprintf("parcel-%d.jpg", id))`.

> [!WARNING]
> **v0.6.0+ Note:** `Limits.Uploads` only applies when Laravel parses the request as a form (`r.Validate`). If you manually read the multipart body yourself, the `Limits.Body` limit will apply.

### 3. Reading Large Files: 8 MiB Safety Limit and `ReadStream`

`storage.Get` loads the entire file into RAM, so if the file is larger than 8 MiB, it returns `storage.ErrTooLarge`! Stream large CSV manifests line by line:

```go
file, err := storage.ReadStream(ctx, "exports/dhaka-manifest.csv")
if err != nil {
	return err
}
defer file.Close()

reader := csv.NewReader(file)
// Process line by line to keep RAM usage low...
```

### 4. Private Downloads (`TemporaryURL`) and Direct Uploads (`TemporaryUploadURL`)

```go
// 5-minute signed link for downloading private KYC PDFs
link, err := storage.TemporaryURL(r, "kyc/merchant-42.pdf", 5*time.Minute,
	storage.DownloadAs("Merchant-KYC.pdf"),
	storage.ContentType("application/pdf"),
)

// Direct bucket upload link for large files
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

### 5. Zero-Downtime Migration from Local to S3/R2 (`ReadThroughDisk`)

Adding `ReadThroughDisk` to the `configure` function in `bootstrap/app.go` directs all new writes to `s3`, and if an older file is not found on `s3`, it automatically reads it from `local` and promotes (copies) it to `s3`!

```go
cfg.Filesystems.Disks["uploads"] = config.ReadThroughDisk{
	Primary:  "s3",
	Fallback: "local",
}
```

### 6. Testing Uploads with `laraveltest.FakeDisk`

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

## Production Gotchas and Debugging

1. **`storage.ErrTooLarge` Error:** `storage.Get` refuses to read files larger than 8 MiB. For larger files, use `storage.GetWithLimit(ctx, path, 32<<20)` or `storage.ReadStream`.
2. **`Limits.Uploads` vs `Limits.Body` in v0.6.0:** `Limits.Uploads` takes effect only when Laravel parses the request as a form (`r.Validate`). If your handler reads the multipart body manually, `Limits.Body` applies.
3. **Local `storage/` May Be Lost on Deployment:** Local disk storage is not persistent in containers or on Laravel Cloud; always use `s3` or Laravel Cloud Object Storage in production.

## Try It Yourself

**Mini Challenge:** Generate a 10-minute signed `TemporaryURL` (`storage.InlineAs`) to display an inline preview of a merchant's private invoice PDF (`invoices/inv-2026-12.pdf`) and test it with `laraveltest.FakeDisk()`.

> **Hint:** `storage.TemporaryURL(r, path, 10*time.Minute, storage.InlineAs("Invoice.pdf"), storage.ContentType("application/pdf"))`.

## Next Steps

Queues, events, scheduler, and storage are all ready! Now learn how to deploy your Laravel Go app to production: [Deploying Laravel Go to Laravel Cloud](/tracks/laravel-go/deploying-laravel-go-to-laravel-cloud).
