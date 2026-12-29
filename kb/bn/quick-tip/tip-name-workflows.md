---
id: "tip-name-workflows"
slug: "tip-name-workflows"
locale: "bn"
translation_key: "tip-name-workflows"
title_bn: "প্রোডাকশনে ডিপ্লয়ের আগেই প্রতিটি Workflow-কে স্থায়ী নাম দাও"
title_en: "Name every workflow before you deploy"
summary_bn: "স্লিপিং ওয়ার্কফ্লো নাম দিয়ে নিজের কোড খুঁজে পায়; ডিফল্ট মডিউল পাথ বদলে যাওয়ার ঝুঁকি এড়াতে #[workflow(name = '...')] ব্যবহার করো।"
content_type: "quick-tip"
track: "laravel-rust"
category: "workflows"
tags: ["workflows", "refactoring", "laravel-rust", "quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Workflows (Defining workflows)"
    url: "https://laravel.com/rust/docs/workflows#defining-workflows"
    kind: "official-docs"
---

# প্রোডাকশনে ডিপ্লয়ের আগেই প্রতিটি Workflow-কে স্থায়ী নাম দাও

**সমস্যা:** `src/workflows/cod_dispute.rs` ফাইলটি রিফ্যাক্টর করে `src/billing/workflows/cod_dispute.rs`-এ সরানোর পর পুরনো স্লিপিং ওয়ার্কফ্লো রানগুলো রিজিউম হতে পারছে না।

```rust
use laravel::workflow::{Run, workflow};

#[workflow(name = "deshcourier.cod-dispute")]
impl CodDisputeWorkflow {
    async fn handle(self, run: &Run) -> laravel::Result<()> {
        // ...
        Ok(())
    }
}
```

**কেন এটি কাজ করে:** স্লিপ বা `wait_for` থেকে জেগে ওঠার সময় ওয়ার্কার ডেটাবেসে সেভ থাকা নাম দিয়ে ওয়ার্কফ্লো হ্যান্ডলার খুঁজে নেয়। নাম না দিলে Rust-এর মডিউল পাথ ব্যবহৃত হয়। স্পষ্ট `#[workflow(name = "...")]` দিলে পরে ফাইল বা স্ট্রাক্ট সরালেও ইন-ফ্লাইট রান নিরাপদ থাকে।

> [!TIP]
> ডোমেইন প্রিফিক্সসহ ছোট হাতের kebab-case নাম (`deshcourier.cod-dispute`) ব্যবহার করলে `workflow:list --name=...` দিয়ে ফিল্টার করাও সহজ হয়।

**অফিশিয়াল ডক্স:** [Workflows - Defining workflows](https://laravel.com/rust/docs/workflows#defining-workflows)
