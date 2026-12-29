---
id: "file-storage-and-uploads-in-laravel-rust"
slug: "file-storage-and-uploads-in-laravel-rust"
locale: "en"
translation_key: "file-storage-and-uploads-in-laravel-rust"
title_bn: "Laravel Rust-এ ফাইল স্টোরেজ ও আপলোড: Local/S3 ডিস্ক, UploadedFile, স্ট্রিমিং ও Signed URLs"
title_en: "File Storage and Uploads in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::storage দিয়ে LocalDisk, S3Disk, LaravelCloudDisk, UploadedFile ভ্যালিডেশন ও store(), স্ট্রিমিং, temporary_url() এবং storage::fake() টেস্টিং শেখো।"
summary_en: "Learn file storage and uploads in Laravel Rust (v0.7.0) with LocalDisk, S3Disk, LaravelCloudDisk, UploadedFile validation, streaming, signed temporary URLs, and storage::fake() testing."
content_type: "guide"
track: "laravel-rust"
category: "storage"
tags: ["storage", "uploads", "s3", "signed-urls", "filesystem", "laravel-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["validation-and-form-requests-in-laravel-rust", "routing-for-laravel-developers"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - File Storage"
    url: "https://laravel.com/rust/docs/filesystem"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/filesystem.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/filesystem.md"
    kind: "github"
---

## What You'll Learn

- Configuring `LocalDisk`, `S3Disk`, `LaravelCloudDisk`, and `ReadThroughDisk` in `src/config/filesystems.rs`.
- Validating `UploadedFile` fields on `#[laravel::input]` forms and saving safely with `.store()` and `.store_as()`.
- Generating expiring download links via `storage::download(...).temporary_url(5.minutes())`.
- Streaming large files with `read_stream` / `write_stream` and testing uploads with `storage::fake("public")`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Rust)

| Task | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| Write file | `Storage::disk('s3')->put($path, $data)` | `storage::disk("s3")?.put(path, data).await?` |
| Store upload | `$request->file('pod')->store('pods', 'public')` | `form.pod.store("pods").disk("public").await?` |
| Signed download URL | `Storage::temporaryUrl($path, now()->addMinutes(5))` | `storage::download(path)?.temporary_url(5.minutes()).await?` |
| Stream large file | `Storage::writeStream($path, $stream)` | `storage::disk("s3")?.write_stream(path, chunks).await?` |
| Delete file | `Storage::delete($path)` | `storage::delete(path).await?` |
| Fake disk in tests | `Storage::fake('public')` | `let disk = storage::fake("public")?;` |

```mermaid
flowchart LR
    A["Rider uploads POD photo"] --> B["Valid#lt;UploadPod#gt; checks image + max_kilobytes"]
    B --> C["form.photo.store('pods').disk('s3')"]
    C --> D["Content-inspected extension + random filename"]
    D --> E["Save key in parcels.pod_path"]
    E --> F["Merchant requests download -> temporary_url(5.minutes())"]
```

## Step-by-Step Implementation (DeshCourier Domain)

DeshCourier riders upload Proof of Delivery (POD) photos after dropping off a parcel, and merchants download COD settlement PDFs. We will keep private invoices on S3 behind 5-minute signed URLs and validate POD uploads before persisting them.

### 1. Configuring Custom Disks

```rust
// src/config/filesystems.rs
use laravel::config::filesystems::{Filesystems, LocalDisk, S3Disk};
use laravel::config::{self, Env};
use laravel::time::ToSpan;

#[config::section]
fn filesystems(env: &Env) -> Filesystems {
    let mut filesystems = Filesystems::from_env(env);

    filesystems.add_disk(
        "pods",
        LocalDisk::new("storage/app/pods").mount("/pods"),
    );

    filesystems.add_disk(
        "invoices",
        S3Disk::new("deshcourier-invoices", "ap-southeast-1")
            .prefix("cod")
            .connect_timeout(5.seconds())
            .timeout(30.seconds()),
    );

    filesystems
}
```

### 2. Validating and Storing `UploadedFile`

```rust
// src/http/handlers/pod_uploads.rs
use laravel::http::UploadedFile;
use laravel::prelude::*;

use crate::models::Parcel;

#[laravel::input]
#[validate(authenticated)]
pub struct UploadPod {
    #[validate(required, image, max_kilobytes(2048))]
    photo: UploadedFile,
}

pub async fn store(
    parcel: Parcel,
    Valid(form): Valid<UploadPod>,
) -> laravel::Result<Redirect> {
    // store() generates a random name and derives extension from file bytes
    let path = form.photo.store("pods").disk("public").await?;

    tracing::info!(parcel.id = parcel.id, %path, "POD photo uploaded");

    Ok(Redirect::back())
}
```

### 3. Signed Temporary URLs and Large File Streaming

```rust
// src/http/handlers/invoices.rs
use laravel::prelude::*;
use laravel::storage;
use laravel::time::ToSpan;

pub async fn download_link(Params(invoice_id): Params<i64>) -> laravel::Result<Redirect> {
    let key = format!("invoices/{invoice_id}.pdf");

    let url = storage::download(&key)?
        .name(format!("DeshCourier-Invoice-{invoice_id}.pdf"))
        .content_type("application/pdf")
        .temporary_url(5.minutes())
        .await?;

    Ok(Redirect::to(url))
}
```

Stream large monthly CSV exports without loading them into RAM:

```rust
use laravel::http::client;
use laravel::storage;

pub async fn mirror_partner_manifest(url: &str) -> laravel::Result<()> {
    let response = client::get(url).stream().await?;

    storage::disk("invoices")?
        .write_stream("manifests/daily.csv", response.chunks())
        .await?;

    Ok(())
}
```

### 4. Testing Uploads with `storage::fake()`

```rust
use laravel::http::client::Attachment;
use laravel::model::create;
use laravel::storage;
use laravel::testing::prelude::*;

use app::models::User;

#[laravel::test]
async fn rider_can_upload_pod_photo(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("public")?;

    let rider = create!(User {
        name: "Hasan",
        email: "hasan@deshcourier.test",
        password: "password",
    }).await?;

    app.post("/parcels/1/pod")
        .acting_as(&rider)
        .attach("photo", Attachment::from_path("tests/fixtures/pod.png"))
        .await
        .assert_redirect();

    disk.assert_exists("pods").await;

    Ok(())
}
```

## When to Use It, When Not To

| Workload | Best Choice | Why |
| --- | --- | --- |
| User-uploaded photos and documents | `form.file.store("dir")` | Generates random names and content-verified extensions |
| Private PDF/invoice downloads | `storage::download(...).temporary_url(...)` | Time-limited signed URL, offloads bandwidth to S3 |
| Large exports/videos (> 10 MB) | `read_stream` / `write_stream` | Avoids buffering full files in memory |
| Gradual disk migration | `ReadThroughDisk::new("s3", "local")` | Falls back to local disk when a key is not on S3 yet |

## Common Mistakes & Production Gotchas

> [!WARNING]
> Never pass `client_name` to `store_as()`. Users control that string and could trigger path collisions or overwrite another user's file. Always use `store()` or a server-generated ID plus `form.photo.extension()`.

- **Forgetting the `s3` Cargo feature:** Add `features = ["s3"]` on `laravel-rust` in `Cargo.toml` before configuring `S3Disk`.
- **Ignoring partial failures in `delete_many`:** When some keys fail to delete, `delete_many` returns `storage::DeleteFailed`. Downcast with `error.downcast_ref::<DeleteFailed>()` to inspect remaining keys.
- **Loading huge files with `storage::get()`:** Use `storage::get_with_limit(path, bytes)` or `storage::read_stream(path)` for large files.

## Try It Yourself (Mini Challenge)

Build a bulk parcel CSV upload handler for DeshCourier merchants:
1. Validate `csv: UploadedFile` on a `#[laravel::input]` struct with a 5 MB max limit.
2. Save it to the `imports` disk as `merchant_{id}_{timestamp}.csv` with `store_as`.
3. Write a `#[laravel::test]` backed by `storage::fake("imports")`.

## Next Steps

- Send Mail, SMS, and Slack alerts from one struct: [Notifications in Laravel Rust](/laravel-rust/notifications-in-laravel-rust)
- Automate recurring jobs with cron in code: [Task Scheduling in Laravel Rust](/laravel-rust/task-scheduling-in-laravel-rust)
