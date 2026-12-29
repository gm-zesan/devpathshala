---
id: "durable-workflows-explained"
slug: "durable-workflows-explained"
locale: "bn"
translation_key: "durable-workflows-explained"
title_bn: "Laravel Rust-এ Durable Workflows: স্লিপ, হিউম্যান অ্যাপ্রুভাল, ইনবক্স ও রিপ্লে আর্কিটেকচার"
title_en: "Durable Workflows Explained in Laravel Rust"
summary_bn: "Laravel Rust v0.7.0-এর বিল্ট-ইন Durable Workflows দিয়ে সার্ভার রিস্টার্ট ও ডিপ্লয়ের পরেও টিকে থাকা মাল্টি-ডে বিজনেস ফ্লো, run.step, run.sleep, wait_for, inbox_for ও workflow CLI শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "workflows"
tags: ["workflows", "durable-execution", "queues", "laravel-rust", "php-to-rust"]
difficulty: "advanced"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 13
prerequisites: ["queues-and-jobs-in-laravel-rust", "migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Workflows"
    url: "https://laravel.com/rust/docs/workflows"
    kind: "official-docs"
  - label: "Laravel Rust GitHub - workflows.md (0.x)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/workflows.md"
    kind: "github"
  - label: "Laravel Rust Official Upgrade Guide"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Rust-এ Durable Workflows: স্লিপ, হিউম্যান অ্যাপ্রুভাল, ইনবক্স ও রিপ্লে আর্কিটেকচার

**DeshCourier**-এ যখন কোনো মার্চেন্টের ক্যাশ-অন-ডেলিভারি (COD) পে-আউটে অসঙ্গতি ধরা পড়ে, তখন প্রক্রিয়াটি এক সেকেন্ডে শেষ হয় না। প্রথমে হাব ম্যানেজারকে নোটিফিকেশন পাঠাতে হয়, তাঁর অ্যাপ্রুভালের জন্য অপেক্ষা করতে হয়, অ্যাপ্রুভ হলে ৪৮ ঘণ্টা গ্রেস পিরিয়ড অপেক্ষা করে ব্যাংক ট্রান্সফার করতে হয়, আর সাড়া না পেলে ফিন্যান্স টিমে এস্কেলেট করতে হয়।

Laravel PHP-তে এমন ফ্লো বানাতে গেলে স্ট্যাটাস কলাম, ৩-৪টি আলাদা ক্রন জব আর ছড়ানো-ছিটানো কিউ জব লিখতে হয়। Laravel Rust (v0.7.0)-এ **Durable Workflows** বিল্ট-ইনভাবে আসে: তুমি সাধারণ লিনিয়ার `async` Rust কোড লিখবে, আর ফ্রেমওয়ার্ক প্রতিটি ধাপের আউটপুট ডেটাবেসে সংরক্ষণ করে রাখবে। সার্ভার রিস্টার্ট হোক বা নতুন ভার্সন ডিপ্লয় হোক, ওয়ার্কফ্লো ঠিক যেখান থেকে থেমেছিল সেখান থেকেই আবার চলবে।

## কী শিখবে

- Durable Execution ও রিপ্লে মেন্টাল মডেল: কীভাবে `run.step` আগে শেষ হওয়া কাজ স্কিপ করে
- `#[workflow(name = "...")]`, `run: &Run`, `run.sleep`, `run.sleep_until`, `run.wait_for` এবং `run.inbox_for`
- ডিপ্লয়ের আগে নাম ঠিক রাখা ও ডিটারমিনিস্টিক `handle` লেখার নিয়ম
- প্রোডাকশন অপারেশন CLI (`workflow:list`, `show`, `retry`, `cancel`, `recover`, `prune`)
- `workflow::fake()` ও ইন-মেমোরি স্টোর দিয়ে দ্রুত টেস্টিং

## সহজ তুলনা (Laravel PHP বনাম Laravel Rust)

| কাজ | Laravel PHP (সাধারণ প্যাটার্ন) | Laravel Rust Workflows (v0.7.0) |
| --- | --- | --- |
| মাল্টি-ডে ওয়েট | `status` কলাম + ডেইলি ক্রন | `run.sleep(2.days()).await?` |
| হিউম্যান অ্যাপ্রুভাল | পেন্ডিং টেবিল + ওয়েবহুক হ্যান্ডলার | `run.wait_for::<Decision>(token).await?` + `workflow::resume` |
| একাধিক অ্যাপ্রুভার ভোট | কাস্টম ভোট টেবিল + পোলিং | `run.inbox_for::<Vote>(token)` |
| ডুপ্লিকেট প্রিভেনশন | ম্যানুয়াল ইউনিক কনস্ট্রেইন্ট | `.start().unique("cod-dispute-42").await?` |
| ফেইলড স্টেপ রিকভারি | ম্যানুয়াল স্ক্রিপ্ট বা রিরান | `laravel workflow:retry {id}` (আগের স্টেপ ঠিক রেখে) |

```php
// Laravel PHP: একাধিক ক্রন ও স্ট্যাটাস কলাম জুড়ে ছড়ানো লজিক
class CheckPendingDisputesCommand extends Command {
    public function handle(): void {
        CodDispute::where('status', 'awaiting_grace')
            ->where('grace_ends_at', '<=', now())
            ->each(fn ($d) => SettleDisputeJob::dispatch($d));
    }
}
```

```rust
// Laravel Rust (v0.7.0): এক ফাইলেই সম্পূর্ণ ডিউরেবল ফ্লো
use laravel::queue::Queueable;
use laravel::time::ToSpan;
use laravel::workflow::{Run, workflow};

#[derive(Queueable)]
pub struct CodDisputeWorkflow {
    pub dispute_id: i64,
}

#[workflow(name = "deshcourier.cod-dispute")]
impl CodDisputeWorkflow {
    async fn handle(self, run: &Run) -> laravel::Result<()> {
        run.step("notify hub manager", self.notify_manager()).await?;
        run.sleep(48.hours()).named("dispute grace period").await?;
        run.step("settle payout", self.settle_payout()).await?;
        Ok(())
    }
}
```

### ওয়ার্কফ্লো রিপ্লে ও সাসপেনশন ফ্লো

```mermaid
flowchart LR
    A[start: CodDisputeWorkflow] --> B[Step 1: notify hub manager]
    B -->|Result DB-তে সেভ| C[wait_for: hub decision]
    C -->|Suspended - Worker Free| D[workflow::resume দিয়ে সিগন্যাল এলো]
    D --> E[Worker আবার handle শুরু করে]
    E -->|Step 1 ক্যাশড: স্কিপ| F[Step 2: sleep 48h]
    F -->|Delayed Queue Job| G[Step 3: settle payout]
    G --> H[Completed]
```

## কখন ব্যবহার করবে, কখন করবে না

| মানদণ্ড | Durable Workflows ব্যবহার করো | সাধারণ Queue Jobs ব্যবহার করো |
| --- | --- | --- |
| সময়সীমা | কয়েক ঘণ্টা, দিন বা সপ্তাহব্যাপী প্রক্রিয়া | কয়েক সেকেন্ড বা মিনিটের একক কাজ |
| এক্সটার্নাল ইনপুট | ম্যানেজার অ্যাপ্রুভাল, পেমেন্ট ওয়েবহুক, একাধিক ভোট | কোনো মধ্যবর্তী ইনপুটের দরকার নেই |
| পার্শিয়াল রিকভারি | ৩ নম্বর স্টেপ ফেল করলে ১ ও ২ নম্বর স্টেপ আবার চলবে না | পুরো জব শুরু থেকে রিট্রাই হয় |
| হাই-ভলিউম ফায়ার-এন্ড-ফরগেট | অপ্রয়োজনীয় ডেটাবেস স্টোর ওভারহেড | সেরা পছন্দ (ওয়েবহুক, লগ, ইমেইল) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. ওয়ার্কফ্লো টেবিল মাইগ্রেশন

```rust
// database/migrations/0001_01_01_000003_create_workflow_tables.rs
laravel::workflow::tables!();
```

### ২. Wait, Resume ও Failed হুকসহ সম্পূর্ণ ওয়ার্কফ্লো

```rust
// src/workflows/cod_dispute.rs
use laravel::container::Inject;
use laravel::queue::Queueable;
use laravel::time::ToSpan;
use laravel::workflow::{Run, workflow};
use serde::{Deserialize, Serialize};

use crate::services::{PayoutService, SlackNotifier};

#[derive(Serialize, Deserialize)]
pub enum DisputeDecision {
    Approved { adjusted_amount: i64 },
    Rejected { reason: String },
}

#[derive(Queueable)]
pub struct CodDisputeWorkflow {
    pub dispute_id: i64,
    pub merchant_id: i64,
}

#[workflow(name = "deshcourier.cod-dispute")]
impl CodDisputeWorkflow {
    async fn handle(
        self,
        run: &Run,
        payouts: Inject<PayoutService>,
    ) -> laravel::Result<String> {
        run.step("alert hub manager", payouts.notify_hub(self.dispute_id))
            .await?;

        let token = format!("disputes.{}.decision", self.dispute_id);
        let decision = run.wait_for::<DisputeDecision>(token).await?;

        match decision {
            DisputeDecision::Approved { adjusted_amount } => {
                run.sleep(24.hours()).named("audit hold").await?;
                run.step(
                    "release adjusted cod",
                    payouts.release_cod(self.merchant_id, adjusted_amount),
                )
                .await?;
                Ok("settled".to_string())
            }
            DisputeDecision::Rejected { reason } => {
                run.step(
                    "email rejection",
                    payouts.notify_rejection(self.merchant_id, &reason),
                )
                .await?;
                Ok("rejected".to_string())
            }
        }
    }

    async fn failed(self, error: &laravel::Error, slack: Inject<SlackNotifier>) {
        slack
            .alert(format!("COD dispute {} failed: {error}", self.dispute_id))
            .await;
    }
}
```

### ৩. ওয়ার্কফ্লো শুরু করা (Unique ও Transaction-Safe) ও রিজিউম করা

```rust
use laravel::prelude::*;
use laravel::workflow;

use crate::workflows::{CodDisputeWorkflow, DisputeDecision};

// হ্যান্ডলার থেকে ওয়ার্কফ্লো শুরু (ডুপ্লিকেট সাবমিশন রোধে .unique)
pub async fn open_dispute(dispute_id: i64, merchant_id: i64) -> laravel::Result<String> {
    let run_id = CodDisputeWorkflow { dispute_id, merchant_id }
        .start()
        .on_connection("redis")
        .on_queue("workflows")
        .unique(format!("cod-dispute:{dispute_id}"))
        .await?;

    Ok(format!("Workflow started: {run_id}"))
}

// হাব ম্যানেজার অ্যাপ্রুভ করলে রিজিউম টোকেন পাঠানো
pub async fn approve_dispute(dispute_id: i64, adjusted_amount: i64) -> laravel::Result<()> {
    workflow::resume(
        format!("disputes.{dispute_id}.decision"),
        DisputeDecision::Approved { adjusted_amount },
    )
    .await?;
    Ok(())
}
```

যখন একাধিক মানুষের ভোট বা ধারাবাহিক ইভেন্ট দরকার হয় (যেমন বড় COD রিফান্ডে ২ জন ম্যানেজারের অনুমোদন), তখন `run.inbox_for::<Vote>(token)` ব্যবহার করে একের পর এক সিগন্যাল প্রসেস করা যায়।

### ৪. প্রোডাকশন অপারেশন CLI কমান্ড

| কমান্ড | কাজ |
| --- | --- |
| `laravel workflow:list --status=failed` | ফেইলড বা অ্যাক্টিভ রান তালিকা দেখা (`--name`, `--attribute`, `--json` সাপোর্ট করে) |
| `laravel workflow:show {id}` | প্রতিটি স্টেপের ইনপুট, আউটপুট, টাইমিং ও এরর দেখা |
| `laravel workflow:retry {id}` | আগের সফল স্টেপ ঠিক রেখে শুধু ফেইলড স্টেপ থেকে রিজিউম |
| `laravel workflow:cancel {id} --reason="..."` | অ্যাক্টিভ রান বাতিল করা |
| `laravel workflow:recover` | ১৫+ মিনিট ধরে আটকে থাকা স্লিপ বা রিজিউম পুনরায় কিউ করা |
| `laravel workflow:prune --hours=72` | ৭২ ঘণ্টার পুরনো শেষ হওয়া রান পরিষ্কার করা |

> [!WARNING]
> **স্লিপের জন্য ডিলে-সাপোর্টেড কিউ বাধ্যতামূলক:** `run.sleep` ও `run.sleep_until` কাজ করে ডিলেড কিউ জবের মাধ্যমে। `database`, `redis` ও স্ট্যান্ডার্ড `sqs` এটি সাপোর্ট করে, কিন্তু **SQS FIFO** ডিলে সাপোর্ট করে না, আর `sync` কানেকশনে প্রথম স্লিপেই রান থেমে থাকে।

### ৫. টেস্টিং (`workflow::fake()`)

টেস্ট এনভায়রনমেন্টে ডিফল্টভাবে `memory` ওয়ার্কফ্লো স্টোর ও `sync` কিউ ব্যবহৃত হয়, তাই কোনো আলাদা ওয়ার্কার ছাড়াই টেস্ট চলে। শুধু স্টার্ট হয়েছে কি না যাচাই করতে `workflow::fake()` ব্যবহার করো:

```rust
use laravel::testing::prelude::*;
use laravel::workflow;

use crate::workflows::CodDisputeWorkflow;

#[laravel::test]
async fn opening_a_dispute_starts_workflow(app: Application) {
    let workflows = workflow::fake();

    app.post("/disputes")
        .json(json!({ "dispute_id": 91, "merchant_id": 7 }))
        .await
        .assert_ok();

    workflows.assert_started::<CodDisputeWorkflow>();
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

1. **ডিপ্লয়ের আগে `#[workflow(name = "...")]` না দেওয়া:** ডিফল্ট নাম হলো Rust মডিউল পাথ। রানিং/স্লিপিং ওয়ার্কফ্লো থাকা অবস্থায় ফাইল সরালে ওয়ার্কার কোড খুঁজে পাবে না।
2. **`run.step`-এর বাইরে সাইড ইফেক্ট বা নন-ডিটারমিনিস্টিক কোড লেখা:** প্রতিটি অ্যাডভান্সে `handle` শুরু থেকে রিপ্লে হয়। তাই `laravel::now()`, র‍্যান্ডম নম্বর, বা HTTP/DB কল কখনোই `run.step(...)`-এর বাইরে সরাসরি কোল করো না।
3. **ইন-ফ্লাইট ওয়ার্কফ্লোতে স্টেপ অর্ডার বদলানো:** রানিং ইনস্ট্যান্সের মাঝখানে পুরনো স্টেপের আগে নতুন স্টেপ ঢোকালে রিপ্লে মিসম্যাচ হতে পারে; বড় পরিবর্তনের জন্য নতুন ভার্সন নাম (`deshcourier.cod-dispute.v2`) ব্যবহার করো।

## নিজে চেষ্টা করো

DeshCourier-এর নতুন মার্চেন্ট অনবোর্ডিংয়ের জন্য `MerchantKycWorkflow` ডিজাইন করো:
- `#[workflow(name = "deshcourier.merchant-kyc")]`
- স্টেপ ১: ওয়েলকাম ইমেইল পাঠানো
- `run.sleep(3.days()).named("kyc reminder wait").await?`
- স্টেপ ২: NID আপলোড হয়েছে কি না চেক করে না হয়ে থাকলে রিমাইন্ডার পাঠানো

<details>
<summary>সমাধানের ইঙ্গিত (Hint)</summary>

`handle(self, run: &Run)`-এর ভেতর `let uploaded = run.step("check nid upload", self.has_uploaded_nid()).await?;` লেখো। যদি `!uploaded` হয়, তবেই `run.step("send kyc reminder", self.send_reminder()).await?;` চালাও।

</details>

## পরবর্তী ধাপ

উচ্চ ট্রাফিকে ডেটাবেস লোড কমাতে ও ডিস্ট্রিবিউটেড লক শিখতে পরের গাইডটি পড়ো: [Laravel Rust-এ Caching](/tracks/laravel-rust/caching-in-laravel-rust)।
