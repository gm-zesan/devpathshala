---
id: "ai-sdk-embeddings-media-and-testing-in-laravel-rust"
slug: "ai-sdk-embeddings-media-and-testing-in-laravel-rust"
locale: "bn"
translation_key: "ai-sdk-embeddings-media-and-testing-in-laravel-rust"
title_bn: "Laravel Rust AI SDK (পার্ট ২): এমবেডিং, ভেক্টর সার্চ, ক্লাসিফিকেশন, মিডিয়া ও Agent::fake()"
title_en: "Laravel Rust AI SDK (Part 2): Embeddings, Vector Search, Media, and Testing"
summary_bn: "Laravel Rust (v0.7.0)-এ pgvector এমবেডিং ও সিমিলারিটি সার্চ, ai::classify, ai::image/audio এবং SupportAgent::fake() ও ai::fake() দিয়ে জিরো-কস্ট AI টেস্টিং শেখো।"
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

## কী শিখবে

- PostgreSQL `pgvector` (বা MariaDB 11.7+)-এ `laravel::db::Vector` কলাম, `db::vector` এবং `similar_to` / `cosine_distance` দিয়ে সেমান্টিক সার্চ ও RAG তৈরি করা।
- এমবেডিং ক্যাশিং (`AI_EMBEDDINGS_CACHE_INDIVIDUALLY=true`), অটো-ব্যাচিং এবং `ai::classify` দিয়ে দ্রুত ট্রায়াজ/স্প্যাম ফিল্টারিং।
- `ai::image`, অডিও/ট্রান্সক্রিপশন এবং `Agent::fake().script([...])` + `prevent_stray_prompts()` দিয়ে কোনো আসল API বিল ছাড়াই ১০০% ডিটারমিনিস্টিক টেস্ট লেখা।

## সহজ তুলনা (চ্যাট মডেল বনাম ডেডিকেটেড AI প্রিমিটিভ)

| কাজ | সাধারণ চ্যাট প্রম্পট | Laravel Rust AI SDK প্রিমিটিভ (v0.7.0) |
|---|---|---|
| সাপোর্ট ডক সার্চ (RAG) | সব ডক প্রম্পটে ঢোকানো (ব্যয়বহুল) | `laravel::db::Vector` + `similar_to` (pgvector) |
| হ্যাঁ/না স্প্যাম বা ট্রায়াজ | চ্যাট মডেল থেকে টেক্সট পার্স করা | `ai::classify(...).decide(...)` (ক্যালিব্রেটেড প্রবাবিলিটি) |
| ইমেজ ও অডিও | আলাদা SDK ইনস্টল | বিল্ট-ইন `ai::image`, অডিও (OpenAI/ElevenLabs) ও ট্রান্সক্রিপশন |
| টেস্টে API খরচ শূন্য রাখা | ম্যানুয়াল HTTP মক | `Agent::fake().script([...]).prevent_stray_prompts()` |

## এমবেডিং ক্যাশিং ও ভেক্টর সার্চ পাইপলাইন

```mermaid
flowchart LR
    A["মার্চেন্ট সাপোর্ট প্রশ্ন"] --> B["Embedding Cache (৩০ দিন TTL)"]
    B -->|"Cache Miss"| C["Provider API (অটো-ব্যাচ ও ডিডুপ)"]
    B -->|"Cache Hit"| D["db::Vector"]
    C --> D
    D --> E["PostgreSQL pgvector: similar_to / cosine_distance"]
    E --> F["শীর্ষ প্রাসঙ্গিক আর্টিকেল রিটার্ন"]
```

## কখন ব্যবহার করবে, কখন করবে না

| ফিচার | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `db::Vector` + `similar_to` | বাংলা/ইংরেজি FAQ, কুরিয়ার পলিসি ও সাপোর্ট টিকেট অর্থ-ভিত্তিক সার্চে | এক্স্যাক্ট ট্র্যাকিং কোড বা ইনভয়েস নম্বর খোঁজায় |
| `ai::classify` | দ্রুত টিকেট ট্রায়াজ, কনটেন্ট মডারেশন বা রিফান্ড রিকোয়েস্ট রাউটিং | ওপেন-এন্ডেড টেক্সট জেনারেশনে |
| `Agent::fake()` / `ai::fake()` | প্রতিটি CI ও লোকাল `cargo test`-এ বাধ্যতামূলকভাবে | প্রোডাকশন কোডে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `laravel::db::Vector` ও এমবেডিং ক্যাশিং

`.env`-এ এমবেডিং ক্যাশিং চালু রাখলে একই কুয়েরি বা ডকুমেন্টের জন্য বারবার API বিল কাটে না:

```ini
AI_EMBEDDINGS_CACHE=true
AI_EMBEDDINGS_CACHE_INDIVIDUALLY=true
```

মডেলে `laravel::db::Vector` ফিল্ড রাখো (ডাইমেনশন যেন তোমার এমবেডিং মডেলের সাথে মিলে, যেমন OpenAI `text-embedding-3-small`-এর জন্য 1536):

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

### ধাপ ২: `Agent::fake().script()` দিয়ে টুল কল ও স্ট্রাকচার্ড আউটপুট টেস্ট

এজেন্টের মাল্টি-স্টেপ টুল কল ও ফাইনাল উত্তর টেস্ট করতে `Reply::call` ও `Reply::text` স্ক্রিপ্ট করে দাও এবং `prevent_stray_prompts()` বসাও যাতে ভুল করেও আসল LLM কল না যায়:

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

### ধাপ ৩: ইমেজ ও অডিও জেনারেশন টেস্ট (`ai::fake_images`, `ai::fake_audio`)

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

## প্রোডাকশন গটচা ও ডিবাগিং

- **`prevent_stray_prompts()` বাদ পড়া:** এটি না দিলে কোনো আনফেকড এজেন্ট বা প্রম্পট চুপচাপ আসল API কল করে টেস্ট স্লো করে দেবে এবং বিল বাড়াবে।
- **ভেক্টর ডাইমেনশন মিসম্যাচ:** মাইগ্রেশনের ভেক্টর কলাম ডাইমেনশন ও এমবেডিং মডেলের আউটপুট ডাইমেনশন একদম হুবহু মিলতে হবে।
- **বড় ব্যাচে Laravel Cloud সীমা:** অডিও/ভিডিও ক্লিপ ৩০ সেকেন্ডের নিচে রাখো এবং ব্যাচের এনকোডেড ফাইল সাইজ ১০ MiB-এর নিচে রাখতে ছোট ব্যাচ সাইজ ব্যবহার করো।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর `SupportTicket`-এর জন্য একটি `#[laravel::test]` লেখো যা `ai::fake()` দিয়ে একাধিক এজেন্ট (`ParcelSupportAgent` ও `BillingAgent`) একসাথে ফেক করে এবং অ্যাসার্ট করে যে রিফান্ড সংক্রান্ত প্রশ্নে শুধু `BillingAgent` কল হয়েছে।

## পরবর্তী ধাপ

- কাস্টম CLI / Artisan কমান্ড তৈরি শিখতে পড়ো: [Laravel Rust-এ কনসোল কমান্ড](/laravel-rust/console-commands-in-laravel-rust)
- টেস্টিংয়ের সম্পূর্ণ গাইড পড়ো: [Laravel Rust-এ টেস্টিং](/laravel-rust/testing-in-laravel-rust)
