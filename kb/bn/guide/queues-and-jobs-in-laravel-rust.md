---
id: "queues-and-jobs-in-laravel-rust"
slug: "queues-and-jobs-in-laravel-rust"
locale: "bn"
translation_key: "queues-and-jobs-in-laravel-rust"
title_bn: "Laravel Rust-এ Queues ও Background Jobs: টাইপড পে-লোড, রিট্রাই, চেইন ও ব্যাচ প্রসেসিং"
title_en: "Queues and Background Jobs in Laravel Rust"
summary_bn: "Laravel Rust v0.7.0-এ #[derive(Queueable)] ও #[job] দিয়ে হাই-থ্রুপুট ব্যাকগ্রাউন্ড জব, ট্রানজ্যাকশন-সেফ ডিসপ্যাচ, Option<JobId>, unique/debounce লক, চেইন, ব্যাচ ও queue::fake() টেস্টিং শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "queues"
tags: ["queues", "jobs", "batches", "chains", "laravel-rust", "php-to-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 12
prerequisites: ["getting-started-with-laravel-rust", "typed-models-for-eloquent-developers", "migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Queues"
    url: "https://laravel.com/rust/docs/queues"
    kind: "official-docs"
  - label: "Laravel Rust GitHub - queues.md (0.x)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/queues.md"
    kind: "github"
  - label: "Laravel Rust Official Upgrade Guide (v0.5.0 - v0.7.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Rust-এ Queues ও Background Jobs: টাইপড পে-লোড, রিট্রাই, চেইন ও ব্যাচ প্রসেসিং

ধরো, আমাদের **DeshCourier** প্ল্যাটফর্মে ঈদের আগে প্রতি মিনিটে শত শত মার্চেন্ট একসাথে পার্সেল বুক করছে। বুকিং হ্যান্ডলারের ভেতর থেকেই যদি তুমি ওয়েবিল PDF বানাও, মার্চেন্টের ওয়েবহুক কল করো আর SMS গেটওয়ে হিট করো, তাহলে রেসপন্স টাইম ৫-১০ সেকেন্ডে চলে যাবে এবং কোনো থার্ড-পার্টি API ধীর হলে পুরো চেকআউট আটকে যাবে।

Laravel PHP-তে আমরা এই ভারী কাজগুলো `ShouldQueue` জবে পাঠিয়ে দিই। Laravel Rust (v0.7.0) ঠিক একই ডেভেলপার এক্সপেরিয়েন্স দেয়, কিন্তু বাড়তি সুবিধা হলো জবগুলো আলাদা PHP-FPM বা Horizon প্রসেস ছাড়াই তোমার নেটিভ কম্পাইলড বাইনারিতে চলে, অটো-ডিসকভার হয়, এবং পে-লোড কম্পাইল টাইমেই টাইপ-চেকড থাকে।

## কী শিখবে

- `#[derive(Queueable)]` আর `#[job]` দিয়ে জব তৈরি, অটো-ডিসকভারি এবং মডেল সিরিয়ালাইজেশন
- `Option<JobId>` রিটার্ন টাইপ (v0.5.0+ ব্রেকিং চেঞ্জ), ট্রানজ্যাকশন-সেফ ডিসপ্যাচ এবং `unique` ও `debounce_for` লক
- `tries`, `backoff`, `retry_for`, `timeout` এবং `fail_when_missing_models` কনফিগারেশন
- `queue::chain` ও `queue::batch` দিয়ে মাল্টি-স্টেপ ও প্যারালাল বাল্ক প্রসেসিং
- `queue::fake()` দিয়ে সিরিয়ালাইজেশনসহ নির্ভরযোগ্য ফিচার টেস্ট লেখা

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| ফিচার | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| জব ক্লাস/স্ট্রাক্ট | `implements ShouldQueue` + `Dispatchable` | `#[derive(Queueable)]` + `#[job] impl` |
| ডিসপ্যাচ রিটার্ন | `PendingDispatch` | `Option<JobId>` (unique লক থাকলে `None`) |
| রিট্রাই ডিফল্ট | `$tries = 1` | `tries = 1` (এরর হলে নিজে থেকে রিট্রাই হয় না) |
| ব্যাকঅফ ও টাইমআউট | `public $backoff = [10, 60];` | `#[job(tries = 3, backoff = [10.seconds(), 1.minutes()])]` |
| মিসিং মডেল বিহেভিয়ার | `$deleteWhenMissingModels = false` | ডিফল্টেই জব ডিলিট হয়; ফেল করাতে `fail_when_missing_models` |
| চেইন ও ব্যাচ | `Bus::chain(...)`, `Bus::batch(...)` | `queue::chain((...))`, `queue::batch([...])` |
| ওয়ার্কার কমান্ড | `php artisan queue:work --queue=high,default` | `laravel queue:work --queue=high,default` (সার্ভারে `./app queue:work`) |
| টেস্টিং ফেক | `Queue::fake()` | `let queue = queue::fake();` |

নিচে একই ওয়েবহুক জব দুই ভাষায় কেমন দেখায় তা দেখে নাও।

```php
// Laravel PHP
class DispatchMerchantWebhook implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 4;
    public array $backoff = [10, 60, 300];
    public bool $deleteWhenMissingModels = true;

    public function __construct(public Parcel $parcel) {}

    public function handle(WebhookClient $client): void
    {
        $client->sendParcelEvent($this->parcel);
    }
}
```

```rust
// Laravel Rust (v0.7.0) - src/jobs/dispatch_merchant_webhook.rs
use laravel::container::Inject;
use laravel::prelude::*;
use laravel::queue::{Queueable, job};

use crate::models::Parcel;
use crate::services::WebhookClient;

#[derive(Queueable)]
pub struct DispatchMerchantWebhook {
    pub parcel: Parcel,
}

#[job(
    name = "deshcourier.dispatch-merchant-webhook",
    queue = "webhooks",
    tries = 4,
    backoff = [10.seconds(), 1.minutes(), 5.minutes()],
    timeout = 30.seconds(),
)]
impl DispatchMerchantWebhook {
    async fn handle(self, client: Inject<WebhookClient>) -> laravel::Result<()> {
        client.send_parcel_event(&self.parcel).await?;
        Ok(())
    }
}
```

### কিউ রিকোয়েস্ট ও ওয়ার্কার লাইফসাইকেল

```mermaid
sequenceDiagram
    participant M as Merchant API
    participant H as Rust Handler
    participant DB as PostgreSQL (Transaction)
    participant Q as Queue Store (Redis/DB)
    participant W as Queue Worker (./deshcourier queue:work)

    M->>H: POST /parcels (বুকিং রিকোয়েস্ট)
    H->>DB: BEGIN + INSERT parcel
    H->>H: DispatchMerchantWebhook.dispatch().await?
    Note over H,DB: Transaction commit না হওয়া পর্যন্ত জব পুশ হয় না
    H->>DB: COMMIT
    DB-->>Q: Job Payload Push (JSON + Model ID)
    H-->>M: 201 Created (দ্রুত রেসপন্স)
    W->>Q: Pull next job (high -> default)
    W->>DB: Reload Parcel by ID
    alt Parcel পাওয়া গেছে ও ওয়েবহুক সফল
        W-->>Q: Mark completed
    else API টাইমআউট (tries বাকি আছে)
        W-->>Q: Release with backoff (10s -> 1m -> 5m)
    else সব রিট্রাই শেষ
        W-->>DB: Insert into failed_jobs
    end
```

## কখন ব্যবহার করবে, কখন করবে না

| পরিস্থিতি | Laravel Rust Queues | Laravel Rust Durable Workflows | সিঙ্ক্রোনাস হ্যান্ডলার |
| --- | --- | --- | --- |
| ওয়েবিল PDF / ওয়েবহুক / SMS পাঠানো | সেরা পছন্দ | অপ্রয়োজনীয় ওভারহেড | HTTP ব্লক করবে |
| ৩০০-৫,০০০ পার্সেল CSV বাল্ক ইম্পোর্ট | `queue::batch` দারুণ কাজ করে | দরকার নেই | টাইমআউট হবে |
| কয়েক দিন ধরে চলা COD ডিসপিউট বা KYC | ম্যানুয়াল স্টেট ম্যানেজমেন্ট জটিল | সেরা পছন্দ (sleep + replay) | সম্ভব নয় |
| ২০ms-এর ছোট ডেটাবেস ইনসার্ট | অপ্রয়োজনীয় জটিলতা | অপ্রয়োজনীয় | সেরা পছন্দ |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. কিউ ও ব্যাচ টেবিল মাইগ্রেশন সেটআপ

Laravel Rust-এ ডেটাবেস কিউ ড্রাইভার বা জব ব্যাচ ব্যবহার করতে একটি ম্যাক্রোই যথেষ্ট।

```rust
// database/migrations/0001_01_01_000002_create_jobs_tables.rs
laravel::queue::tables!();
laravel::queue::batch_tables!();
```

`.env` ফাইলে ড্রাইভার হিসেবে `sync`, `database`, `redis`, অথবা `sqs` সেট করা যায়:

```env
QUEUE_CONNECTION=redis
REDIS_URL=redis://127.0.0.1:6379
```

> [!NOTE]
> Laravel Rust v0.3.0+ থেকে `DB_STICKY=true` ডিফল্ট হিসেবে চালু থাকে। অর্থাৎ কোনো জব রিড-রেপ্লিকা থাকা ডেটাবেসে রাইট করলে ওই জবের বাকি রিডগুলো স্বয়ংক্রিয়ভাবে রাইটার কানেকশন থেকেই হবে।

### ২. মডেলসহ জব তৈরি ও নাম স্থায়ী করা

জব স্ট্রাক্টে সরাসরি `Parcel`, `Option<Parcel>` বা `Vec<Parcel>` রাখা যায়। ফ্রেমওয়ার্ক পুরো রো নয়, শুধু প্রাইমারি কী সিরিয়ালাইজ করে এবং ওয়ার্কার চলার সময় ডেটাবেস থেকে ফ্রেশ রো রিলোড করে। তবে রিলেশনশিপ সিরিয়ালাইজ হয় না, তাই `handle`-এর ভেতর `self.parcel.load(Parcel::merchant).await?` কল করতে হবে।

```rust
// src/jobs/generate_waybill.rs
use laravel::prelude::*;
use laravel::queue::{Attempt, Queueable, job};

use crate::models::Parcel;

#[derive(Queueable)]
pub struct GenerateWaybill {
    pub parcel: Parcel,
}

#[job(
    name = "deshcourier.generate-waybill",
    queue = "labels",
    tries = 3,
    backoff = [5.seconds(), 30.seconds()],
    timeout = 45.seconds(),
)]
impl GenerateWaybill {
    async fn handle(mut self, attempt: &Attempt) -> laravel::Result<()> {
        self.parcel.load(Parcel::merchant).await?;
        laravel::log::info!(
            job_id = %attempt.id(),
            parcel_id = self.parcel.id,
            "Generating DeshCourier waybill PDF"
        );
        // Waybill PDF জেনারেশন ও স্টোরেজ আপলোড...
        Ok(())
    }
}
```

> [!TIP]
> প্রতিটি প্রোডাকশন জবে `#[job(name = "...")]` ব্যবহার করো। ডিফল্ট নাম হলো Rust মডিউল পাথ (`app::jobs::GenerateWaybill`)। পরে ফাইল বা মডিউল রিনেম করলে কিউতে জমে থাকা পুরনো জবগুলো রিজলভ করতে পারবে না।

### ৩. ডিসপ্যাচ, ট্রানজ্যাকশন সেফটি ও Unique / Debounced জব

```rust
use laravel::db;
use laravel::prelude::*;
use laravel::queue;

use crate::jobs::{DispatchMerchantWebhook, GenerateWaybill, SyncHubManifest};
use crate::models::Parcel;

pub async fn book_parcel(parcel: Parcel) -> laravel::Result<String> {
    let job_id = db::transaction(async || {
        // পার্সেল সেভ বা আপডেট...
        GenerateWaybill { parcel: parcel.clone() }
            .dispatch()
            .on_connection("redis")
            .on_queue("labels")
            .delay(10.seconds())
            .await
    })
    .await?;

    // v0.5.0+ থেকে dispatch() -> Option<JobId> রিটার্ন করে
    match job_id {
        Some(id) => Ok(format!("Waybill queued: {id}")),
        None => Ok("Duplicate unique job skipped".to_string()),
    }
}
```

একই হাবের ম্যানিফেস্ট বারবার রি-ক্যালকুলেট হওয়া ঠেকাতে `unique` অথবা সর্বশেষ ডিসপ্যাচটি রাখার জন্য `debounce_for` ব্যবহার করো:

```rust
#[derive(Queueable)]
pub struct SyncHubManifest {
    pub hub_id: i64,
}

#[job(
    name = "deshcourier.sync-hub-manifest",
    unique,
    unique_for = 10.minutes(),
)]
impl SyncHubManifest {
    fn unique_id(&self) -> String {
        format!("hub-manifest:{}", self.hub_id)
    }

    async fn handle(self) -> laravel::Result<()> {
        // হাবের সব অ্যাক্টিভ পার্সেল ম্যানিফেস্ট আপডেট...
        Ok(())
    }
}
```

> [!WARNING]
> `unique` এবং `debounce_for` জবগুলো ডিস্ট্রিবিউটেড অ্যাটমিক ক্যাশ লকের ওপর নির্ভর করে। তাই সব ওয়েব সার্ভার ও ওয়ার্কারকে অবশ্যই একই শেয়ার্ড ক্যাশ স্টোর (`CACHE_STORE=redis` বা `database`) ব্যবহার করতে হবে, `memory` নয়।

### ৪. Job Chains ও Job Batches

একটার পর একটা সিকোয়েন্সিয়াল কাজের জন্য `queue::chain` (যেটি `Option<ChainDispatched>` রিটার্ন করে) আর প্যারালাল বাল্ক কাজের জন্য `queue::batch` ব্যবহার করো:

```rust
use laravel::queue;

// ১. সিকোয়েন্সিয়াল চেইন: আগে ওয়েবিল, তারপর ওয়েবহুক
queue::chain((
    GenerateWaybill { parcel: parcel.clone() },
    DispatchMerchantWebhook { parcel },
))
.await?;

// ২. প্যারালাল ব্যাচ: মার্চেন্টের COD সেটেলমেন্ট CSV ৩০০ রো করে ভাগ করে প্রসেস
let batch_id = queue::batch([
    ImportCodChunk { settlement_id, rows: 1..=100 },
    ImportCodChunk { settlement_id, rows: 101..=200 },
    ImportCodChunk { settlement_id, rows: 201..=300 },
])
.name("DeshCourier COD Settlement Import")
.then(FinalizeSettlement { settlement_id })
.catch(AlertSettlementFailure { settlement_id })
.await?;
```

### ৫. ওয়ার্কার চালানো ও `queue::fake()` দিয়ে টেস্টিং

লোকাল ডেভেলপমেন্টে `npm run dev` একসাথে ওয়েব সার্ভার, কিউ ওয়ার্কার ও Vite চালায়। আলাদা করে চালাতে:

```bash
laravel queue:work --queue=labels,webhooks,default
```

ফিচার টেস্টে `queue::fake()` ব্যবহার করলে আসল কিউতে জব না পাঠিয়েই JSON সিরিয়ালাইজেশন ও ট্রানজ্যাকশন কমিট যাচাই করা যায়:

```rust
use laravel::queue;
use laravel::testing::prelude::*;

use crate::jobs::GenerateWaybill;

#[laravel::test]
async fn booking_a_parcel_queues_waybill_generation(app: Application) {
    let queue = queue::fake();

    app.post("/parcels")
        .json(json!({ "recipient": "Rahim", "hub_id": 1, "cod_amount": 1250 }))
        .await
        .assert_created();

    queue.assert_pushed::<GenerateWaybill>();
    queue.assert_pushed_times::<GenerateWaybill>(1);
    queue.assert_pushed_where::<GenerateWaybill>(|job| {
        job.queue() == "labels" && job.delay() == 10.seconds()
    });
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

1. **v0.5.0+ `Option<JobId>` কম্পাইল এরর:** পুরনো গাইডে `let id: JobId = job.dispatch().await?;` দেখানো থাকতে পারে। v0.5.0 থেকে `dispatch()` রিটার্ন করে `Option<JobId>`, `queue::bulk()` রিটার্ন করে `Vec<Option<JobId>>` এবং `queue::chain()` রিটার্ন করে `Option<ChainDispatched>`। ইউনিক জবের লক ধরা থাকলে এগুলো `None` দেয়।
2. **জব একবার ফেল করলেই বন্ধ হয়ে যাচ্ছে:** ডিফল্ট `tries = 1`। যেকোনো এক্সটার্নাল API বা ওয়েবহুক জবে অবশ্যই `tries` বা `retry_for` এবং `backoff` দাও।
3. **মিসিং মডেলে `failed` হুক রান হয় না:** জব রান হওয়ার আগে `Parcel` ডিলিট হয়ে গেলে ডিফল্টেই জবটি ডিলিট হয়ে যায়। `fail_when_missing_models` যোগ করলে জবটি `failed_jobs`-এ যাবে ঠিকই, তবে `failed` মেথড রান হবে না কারণ মডেলটি লোড করা সম্ভব হয়নি।
4. **জব স্ট্রাক্টে নতুন মডেল ফিল্ড যোগ করা:** ইন-ফ্লাইট জবের সাথে ব্যাকওয়ার্ড কম্প্যাটিবিলিটি রাখতে নতুন ফিল্ডে `#[serde(default)]` দাও, আর মডেল ফিল্ড হলে `Option<Model>` বা `Vec<Model>` ব্যবহার করো।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `NotifyRiderPickup` নামে একটি জব বানাও যেটি:
- `hub_id: i64` ও `parcel_ids: Vec<i64>` নেয়
- `name = "deshcourier.notify-rider-pickup"`, `queue = "notifications"`, `tries = 3`, এবং `backoff = [15.seconds(), 1.minutes()]` সেট করে
- একটি `#[laravel::test]` লিখে `queue::fake()` দিয়ে প্রমাণ করো যে জবটি `notifications` কিউতে ঠিক একবার পুশ হয়েছে।

<details>
<summary>সমাধানের ইঙ্গিত (Hint)</summary>

`#[derive(Queueable)]` স্ট্রাক্টে `pub hub_id: i64` ও `pub parcel_ids: Vec<i64>` রাখো। `#[job(name = "deshcourier.notify-rider-pickup", queue = "notifications", tries = 3, backoff = [15.seconds(), 1.minutes()])]` যোগ করো। টেস্টে `let queue = queue::fake();` নিয়ে `queue.assert_pushed_where::<NotifyRiderPickup>(|j| j.queue() == "notifications" && j.hub_id == 1);` দিয়ে যাচাই করো।

</details>

## পরবর্তী ধাপ

মাল্টি-ডে COD ডিসপিউট বা মার্চেন্ট KYC-এর মতো দীর্ঘমেয়াদি প্রক্রিয়া নির্ভরযোগ্যভাবে চালাতে পরের গাইডটি পড়ো: [Laravel Rust-এ Durable Workflows](/tracks/laravel-rust/durable-workflows-explained)।
