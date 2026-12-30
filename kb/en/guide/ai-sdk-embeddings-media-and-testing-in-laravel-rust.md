---
id: "ai-sdk-embeddings-media-and-testing-in-laravel-rust"
slug: "ai-sdk-embeddings-media-and-testing-in-laravel-rust"
locale: "en"
translation_key: "ai-sdk-embeddings-media-and-testing-in-laravel-rust"
title_bn: "Laravel Rust AI SDK (পার্ট ২): এমবেডিং, ভেক্টর সার্চ, ক্লাসিফিকেশন, মিডিয়া ও Agent::fake()"
title_en: "Laravel Rust AI SDK (Part 2): Embeddings, Vector Search, Media, and Testing"
summary_bn: "Laravel Rust (v0.7.0)-এ pgvector এমবেডিং ও সিমিলারিটি সার্চ, ai::classify, ai::image/audio এবং SupportAgent::fake() ও ai::fake() দিয়ে জিরো-কস্ট AI টেস্টিং শেখো।"
summary_en: "Master pgvector embeddings and similarity search, embedding caching, ai::classify, image/audio generation, and zero-cost deterministic testing with Agent::fake() and ai::fake() in Laravel Rust (v0.7.0)."
content_type: "guide"
track: "laravel-rust"
category: "tooling"
tags: ["ai", "embeddings", "pgvector", "classification", "testing", "laravel-rust"]
difficulty: "advanced"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["ai-sdk-agents-and-tools-in-laravel-rust", "testing-in-laravel-rust"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - AI SDK"
    url: "https://laravel.com/rust/docs/ai"
    kind: "official-docs"
  - label: "laravel/rust-framework v0.7.0 - docs/ai.md"
    url: "https://github.com/laravel/rust-framework/blob/v0.7.0/docs/ai.md"
    kind: "github"
---

## What You Will Learn

- Building semantic search and RAG on PostgreSQL `pgvector` (or MariaDB 11.7+) with `laravel::db::Vector`, `db::vector`, and `similar_to` / `cosine_distance`.
- Saving latency and API spend with embedding caching (`AI_EMBEDDINGS_CACHE_INDIVIDUALLY=true`), automatic batching, and fast triage via `ai::classify`.
- Generating images/audio and writing zero-cost deterministic tests using `Agent::fake().script([...])` and `prevent_stray_prompts()`.

## Quick Comparison (Chat Prompt vs Dedicated AI Primitives)

| Task | Generic Chat Prompt | Laravel Rust AI SDK Primitive (v0.7.0) |
|---|---|---|
| Support doc search (RAG) | Stuffing all docs into the prompt (costly) | `laravel::db::Vector` + `similar_to` (pgvector) |
| Yes/no triage or spam | Parsing free-form LLM text | `ai::classify(...).decide(...)` (calibrated probabilities) |
| Images & audio | Separate vendor SDKs | Built-in `ai::image`, audio (OpenAI/ElevenLabs), transcription |
| Zero-cost test suite | Hand-crafted HTTP mocks | `Agent::fake().script([...]).prevent_stray_prompts()` |

## Embedding Cache & Vector Search Pipeline

```mermaid
flowchart LR
    A["Merchant support question"] --> B["Embedding Cache (30-day TTL)"]
    B -->|"Cache Miss"| C["Provider API (auto-batch & dedup)"]
    B -->|"Cache Hit"| D["db::Vector"]
    C --> D
    D --> E["PostgreSQL pgvector: similar_to / cosine_distance"]
    E --> F["Return top relevant articles"]
```

## When to Use Each Primitive

| Feature | When to Use | When to Avoid |
|---|---|---|
| `db::Vector` + `similar_to` | Semantic FAQ, courier policy, and ticket search | Exact tracking-code or invoice-number lookups |
| `ai::classify` | Fast ticket routing, moderation, or refund triage | Open-ended text generation |
| `Agent::fake()` / `ai::fake()` | Mandatory in every CI and local `cargo test` | Production code |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: `laravel::db::Vector` and Embedding Caching

Enable embedding caching in `.env` so unchanged queries and documents hit cache instead of billing the provider:

```ini
AI_EMBEDDINGS_CACHE=true
AI_EMBEDDINGS_CACHE_INDIVIDUALLY=true
```

Store vectors directly on your model (matching the provider model's dimensions, e.g., 1,536 for `text-embedding-3-small`):

```rust
use laravel::db::Vector;
use laravel::model::model;

#[model]
pub struct HelpArticle {
    pub id: i64,
    pub title: String,
    pub body: String,
    pub embedding: Vector,
}
```

### Step 2: Testing Multi-Step Tool Calls with `Agent::fake().script()`

Script exact tool calls and final replies, and enable `prevent_stray_prompts()` so unmocked calls fail loudly:

```rust
use laravel::ai::{Agent, Reply};
use laravel::testing::prelude::*;
use serde_json::json;

use crate::ai::agents::ParcelSupportAgent;

#[laravel::test]
async fn support_agent_looks_up_parcel(app: Application) {
    let fake = ParcelSupportAgent::fake()
        .script([
            Reply::call("lookup_parcel", json!({ "tracking_code": "DC-9001" })),
            Reply::text("Parcel DC-9001 is out for delivery from Dhaka Hub."),
        ])
        .prevent_stray_prompts();

    app.post("/support/ask")
        .json(json!({ "message": "Where is DC-9001?" }))
        .await
        .assert_ok();

    fake.assert_prompted(|prompt| prompt.text().contains("DC-9001"));
    fake.assert_tool_called("lookup_parcel");
}
```

### Step 3: Testing Image and Audio Generation (`ai::fake_images`, `ai::fake_audio`)

```rust
use laravel::ai;
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
async fn generates_delivery_banner_without_billing(app: Application) {
    let fake = ai::fake_images()
        .reply(b"fake-png-bytes")
        .prevent_stray_images();

    app.post("/marketing/banner")
        .json(json!({ "prompt": "DeshCourier delivery van in Dhaka sunrise" }))
        .await
        .assert_ok();

    fake.assert_generated(|req| req.contains("Dhaka") && req.is_landscape());
    fake.assert_generated_times(1);
}
```

## Production Gotchas & Debugging

- **Omitting `prevent_stray_prompts()`:** Without it, an unfaked agent silently hits the live API during tests.
- **Vector dimension mismatches:** Your migration's vector dimension must match the embedding model's output dimension exactly.
- **Batch payload limits on Laravel Cloud:** Keep audio/video clips at 30 seconds or under and shrink batch sizes if encoded files exceed 10 MiB.

## Mini Challenge

Write a `#[laravel::test]` using `ai::fake()` to fake both `ParcelSupportAgent` and `BillingAgent`, asserting that a refund inquiry invokes `BillingAgent` and never calls `ParcelSupportAgent`.

## Next Steps

- Build custom Artisan-style CLI commands: [Console Commands in Laravel Rust](/laravel-rust/console-commands-in-laravel-rust)
- Review full testing patterns: [Testing in Laravel Rust](/laravel-rust/testing-in-laravel-rust)
