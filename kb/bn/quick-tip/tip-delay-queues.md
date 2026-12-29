---
id: "tip-delay-queues"
slug: "tip-delay-queues"
locale: "bn"
translation_key: "tip-delay-queues"
title_bn: "Workflow-এর run.sleep কাজ করতে ডিলে-সাপোর্টেড Queue দরকার"
title_en: "Workflow sleeps need a queue that supports delays"
summary_bn: "database, redis ও স্ট্যান্ডার্ড sqs কিউ ডিলে সাপোর্ট করে; SQS FIFO ডিলে সাপোর্ট করে না, আর sync ড্রাইভারে প্রথম sleep-এই রান আটকে থাকে।"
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

# Workflow-এর run.sleep কাজ করতে ডিলে-সাপোর্টেড Queue দরকার

**সমস্যা:** তোমার DeshCourier ওয়ার্কফ্লোতে `run.sleep(24.hours()).await?` দিয়েছ, কিন্তু প্রথম স্লিপে গিয়েই ওয়ার্কফ্লো আর এগোচ্ছে না।

```rust
// ডিলে-সাপোর্টেড কানেকশন (redis / database / standard sqs) বেছে নাও
CodDisputeWorkflow { dispute_id: 42 }
    .start()
    .on_connection("redis")
    .on_queue("workflows")
    .await?;
```

**কেন এটি কাজ করে:** Laravel Rust-এ ওয়ার্কফ্লো স্লিপগুলো ডিলেড কিউ জব হিসেবে চলে। `database`, `redis` এবং স্ট্যান্ডার্ড `sqs` ডিলে সাপোর্ট করে। কিন্তু **SQS FIFO** পার-মেসেজ ডিলে সাপোর্ট করে না, আর `sync` কানেকশনে প্রথম `run.sleep`-এ গিয়ে রান থেমে থাকে যতক্ষণ না টেস্ট বা `workflow:recover` সেটিকে এগিয়ে নেয়।

> [!WARNING]
> প্রোডাকশনে কখনোই `QUEUE_CONNECTION=sync` বা SQS FIFO কিউতে স্লিপিং ওয়ার্কফ্লো চালাবে না।

**অফিশিয়াল ডক্স:** [Workflows - Sleeping](https://laravel.com/rust/docs/workflows#sleeping)
