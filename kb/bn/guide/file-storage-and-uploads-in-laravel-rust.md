---
id: "file-storage-and-uploads-in-laravel-rust"
slug: "file-storage-and-uploads-in-laravel-rust"
locale: "bn"
translation_key: "file-storage-and-uploads-in-laravel-rust"
title_bn: "Laravel Rust-এ ফাইল স্টোরেজ ও আপলোড: Local/S3 ডিস্ক, UploadedFile, স্ট্রিমিং ও Signed URLs"
title_en: "File Storage and Uploads in Laravel Rust"
summary_bn: "Laravel Rust (v0.7.0)-এ laravel::storage দিয়ে LocalDisk, S3Disk, LaravelCloudDisk, UploadedFile ভ্যালিডেশন ও store(), স্ট্রিমিং, temporary_url() এবং storage::fake() টেস্টিং শেখো।"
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

## কী শিখবে

- `src/config/filesystems.rs`-এ `LocalDisk`, `S3Disk`, `LaravelCloudDisk` এবং `ReadThroughDisk` কনফিগার করা।
- `#[laravel::input]` + `UploadedFile` দিয়ে নিরাপদ ফাইল ভ্যালিডেশন এবং কন্টেন্ট-ভিত্তিক এক্সটেনশনসহ `.store()` ও `.store_as()`।
- `storage::download(...).temporary_url(5.minutes())` দিয়ে প্রাইভেট ডকুমেন্টে সাময়িক ডাউনলোড লিংক তৈরি।
- বড় ফাইলের জন্য `read_stream` / `write_stream` এবং টেস্টে `storage::fake("public")` ব্যবহার।

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP | Laravel Rust (`v0.7.0`) |
| --- | --- | --- |
| ফাইল সেভ | `Storage::disk('s3')->put($path, $data)` | `storage::disk("s3")?.put(path, data).await?` |
| আপলোড সেভ | `$request->file('pod')->store('pods', 'public')` | `form.pod.store("pods").disk("public").await?` |
| প্রিসাইন্ড ডাউনলোড URL | `Storage::temporaryUrl($path, now()->addMinutes(5))` | `storage::download(path)?.temporary_url(5.minutes()).await?` |
| বড় ফাইল স্ট্রিম | `Storage::writeStream($path, $stream)` | `storage::disk("s3")?.write_stream(path, chunks).await?` |
| ফাইল মুছে ফেলা | `Storage::delete($path)` | `storage::delete(path).await?` |
| টেস্ট ফেক ডিস্ক | `Storage::fake('public')` | `let disk = storage::fake("public")?;` |

```mermaid
flowchart LR
    A["Rider uploads POD photo"] --> B["Valid#lt;UploadPod#gt; checks image + max_kilobytes"]
    B --> C["form.photo.store('pods').disk('s3')"]
    C --> D["Content-inspected extension + random filename"]
    D --> E["Save key in parcels.pod_path"]
    E --> F["Merchant requests download -> temporary_url(5.minutes())"]
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

DeshCourier-এর রাইডাররা পার্সেল ডেলিভারির পর Proof of Delivery (POD) ছবি আপলোড করে এবং মার্চেন্টরা COD ইনভয়েস PDF ডাউনলোড করে। আমরা প্রাইভেট ইনভয়েস S3-এ রেখে 5 মিনিটের `temporary_url` দেব এবং POD ছবি ভ্যালিডেট করে সেভ করব।

### ১. কাস্টম ডিস্ক কনফিগার করা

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

### ২. `UploadedFile` ভ্যালিডেশন ও নিরাপদ আপলোড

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

### ৩. প্রাইভেট ইনভয়েসে `temporary_url` ও বড় ফাইলে স্ট্রিমিং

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

বড় মাসিক CSV রিপোর্ট মেমোরিতে লোড না করে সরাসরি স্ট্রিম করতে:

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

### ৪. `storage::fake()` দিয়ে আপলোড টেস্ট লেখা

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

## কখন ব্যবহার করবে, কখন করবে না

| কাজ | কী ব্যবহার করবে | কেন |
| --- | --- | --- |
| ইউজার আপলোড করা ছবি/ডকুমেন্ট | `form.file.store("dir")` | র‍্যান্ডম নাম ও কন্টেন্ট-ভিত্তিক এক্সটেনশন দেয় |
| প্রাইভেট PDF/ইনভয়েস ডাউনলোড | `storage::download(...).temporary_url(...)` | সময়সীমাবদ্ধ সাইনড URL, সার্ভার ব্যান্ডউইথ বাঁচে |
| বড় এক্সপোর্ট/ভিডিও (> 10 MB) | `read_stream` / `write_stream` | পুরো ফাইল RAM-এ লোড হয় না |
| মাইগ্রেশন পিরিয়ডে পুরনো + নতুন ডিস্ক | `ReadThroughDisk::new("s3", "local")` | S3-এ না পেলে স্বয়ংক্রিয়ভাবে লোকাল থেকে পড়ে |

## সাধারণ ভুল ও প্রোডাকশন গটচা

> [!WARNING]
> কখনোই `client_name` সরাসরি `store_as()`-এ পাস করো না। ইউজার পাথ ট্র্যাভার্সাল বা অন্য ইউজারের ফাইল ওভাররাইট করতে পারে। সবসময় `store()` অথবা সার্ভার-জেনারেটেড আইডি + `form.photo.extension()` ব্যবহার করো।

- **`s3` ফিচার ফ্ল্যাগ ভুলে যাওয়া:** S3 বা R2 ডিস্ক ব্যবহারের আগে `Cargo.toml`-এ `laravel-rust = { features = ["s3"] }` যোগ করতে হবে।
- **`delete_many`-তে আংশিক ব্যর্থতা উপেক্ষা করা:** `delete_many` কিছু ফাইল মুছতে না পারলে `storage::DeleteFailed` রিটার্ন করে। `error.downcast_ref::<DeleteFailed>()` দিয়ে বাকি থাকা ফাইলগুলো লগ করো।
- **বড় ফাইল `storage::get()` দিয়ে পড়া:** ডিফল্ট লিমিটের বাইরে বড় ফাইল পড়তে `storage::get_with_limit(path, bytes)` অথবা `storage::read_stream(path)` ব্যবহার করো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier মার্চেন্টদের বাল্ক পার্সেল CSV আপলোডের জন্য একটি হ্যান্ডলার লেখো:
1. `#[laravel::input]` স্ট্রাক্টে `csv: UploadedFile` নিয়ে সর্বোচ্চ 5 MB লিমিট দাও।
2. ফাইলটি `imports` ডিস্কে `merchant_{id}_{timestamp}.csv` নামে `store_as` দিয়ে সেভ করো।
3. `storage::fake("imports")` দিয়ে একটি টেস্ট লেখো।

## পরবর্তী ধাপ

- এক স্ট্রাক্ট থেকে Mail, SMS ও Slack নোটিফিকেশন পাঠাতে পড়ো: [Laravel Rust-এ নোটিফিকেশন](/laravel-rust/notifications-in-laravel-rust)
- ক্রন জব ও শিডিউলড টাস্ক শিখতে পড়ো: [Laravel Rust-এ টাস্ক শিডিউলিং](/laravel-rust/task-scheduling-in-laravel-rust)
