---
id: "tip-delay-queues"
slug: "tip-delay-queues"
locale: "en"
translation_key: "tip-delay-queues"
title_bn: "Workflow-এর run.sleep কাজ করতে ডিলে-সাপোর্টেড Queue দরকার"
title_en: "Workflow sleeps need a queue that supports delays"
summary_bn: "database, redis ও স্ট্যান্ডার্ড sqs কিউ ডিলে সাপোর্ট করে; SQS FIFO ডিলে সাপোর্ট করে না, আর sync ড্রাইভারে প্রথম sleep-এই রান আটকে থাকে।"
summary_en: "Database, redis, and standard SQS queues support delays; SQS FIFO does not support delays, and the sync driver hangs on the very first sleep."
content_type: "quick-tip"
track: "laravel-rust"
category: "workflows"
tags: ["workflows", "queues", "sqs", "laravel-rust", "quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Workflows (Sleeping)"
    url: "https://laravel.com/rust/docs/workflows#sleeping"
    kind: "official-docs"
---

# Workflow sleeps need a queue that supports delays

**The Problem:** You added `run.sleep(24.hours()).await?` to your DeshCourier workflow, but the workflow gets stuck on the very first sleep and stops progressing.

```rust
// Choose a delay-supported connection (redis / database / standard sqs)
CodDisputeWorkflow { dispute_id: 42 }
    .start()
    .on_connection("redis")
    .on_queue("workflows")
    .await?;
```

**Why This Works:** In Laravel Rust, workflow sleeps run as delayed queue jobs. The `database`, `redis`, and standard `sqs` drivers all support delays. However, **SQS FIFO** does not support per-message delays, and on a `sync` connection, execution hangs at the first `run.sleep` until a test or `workflow:recover` advances it.

> [!WARNING]
> Never run sleeping workflows using `QUEUE_CONNECTION=sync` or on an SQS FIFO queue in production.

**Official Docs:** [Workflows - Sleeping](https://laravel.com/rust/docs/workflows#sleeping)
