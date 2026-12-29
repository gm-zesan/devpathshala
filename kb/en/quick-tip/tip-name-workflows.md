---
id: "tip-name-workflows"
slug: "tip-name-workflows"
locale: "en"
translation_key: "tip-name-workflows"
title_bn: "প্রোডাকশনে ডিপ্লয়ের আগেই প্রতিটি Workflow-কে স্থায়ী নাম দাও"
title_en: "Name every workflow before you deploy"
summary_bn: "স্লিপিং ওয়ার্কফ্লো নাম দিয়ে নিজের কোড খুঁজে পায়; ডিফল্ট মডিউল পাথ বদলে যাওয়ার ঝুঁকি এড়াতে #[workflow(name = '...')] ব্যবহার করো।"
summary_en: "Sleeping workflows locate their code using a name; use #[workflow(name = '...')] to avoid the risk of default module paths changing."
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

# Name every workflow before you deploy

**The Problem:** After refactoring your code and moving `src/workflows/cod_dispute.rs` to `src/billing/workflows/cod_dispute.rs`, your existing sleeping workflow runs can no longer resume.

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

**Why this works:** When a workflow wakes up from a sleep or `wait_for` state, the worker locates the workflow handler using the name stored in the database. If you do not provide a name, it defaults to the Rust module path. By explicitly setting `#[workflow(name = "...")]`, your in-flight runs remain safe even if you move files or structs later.

> [!TIP]
> Using a lowercase kebab-case name with a domain prefix (e.g., `deshcourier.cod-dispute`) makes it much easier to filter workflows using `workflow:list --name=...`.

**Official Docs:** [Workflows - Defining workflows](https://laravel.com/rust/docs/workflows#defining-workflows)
