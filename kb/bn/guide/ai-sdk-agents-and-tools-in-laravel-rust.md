---
id: "ai-sdk-agents-and-tools-in-laravel-rust"
slug: "ai-sdk-agents-and-tools-in-laravel-rust"
locale: "bn"
translation_key: "ai-sdk-agents-and-tools-in-laravel-rust"
title_bn: "Laravel Rust AI SDK (পার্ট ১): #[ai::agent], #[ai::tool], প্রোভাইডার ফেইলওভার ও SSE স্ট্রিমিং"
title_en: "Laravel Rust AI SDK (Part 1): Agents, Tools, Provider Failover, and Streaming"
summary_bn: "Laravel Rust (v0.7.0)-এর বিল্ট-ইন AI SDK দিয়ে #[ai::agent], #[ai::tool], Anthropic/OpenAI/Gemini/Ollama প্রোভাইডার ফেইলওভার এবং SSE (.stream(), .vercel(), .ag_ui()) শেখো।"
content_type: "guide"
track: "laravel-rust"
category: "tooling"
tags: ["ai", "agents", "tools", "streaming", "llm", "anthropic", "openai", "laravel-rust"]
difficulty: "advanced"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["requests-and-responses-in-laravel-rust", "http-client-in-laravel-rust"]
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

- `Cargo.toml`-এ `features = ["ai"]` চালু করে `#[ai::agent]` ও `#[ai::tool]` দিয়ে টাইপ-সেফ AI এজেন্ট তৈরি করা।
- Anthropic, OpenAI, Gemini, xAI, Ollama এবং যেকোনো `OpenAiCompatible` প্রোভাইডার কনফিগার করে `ProviderConfig::failover([...])` সেটআপ করা।
- রানটাইমে ইউজারের নিজস্ব API কী (`Anthropic::with_api_key(...)`) এবং `.fallback()` চেইন ব্যবহার করা।
- `.stream()` (এবং `.vercel()` / `.ag_ui()`) দিয়ে সরাসরি হ্যান্ডলার থেকে ব্রাউজারে SSE টোকেন স্ট্রিম করা।

## সহজ তুলনা (কাস্টম HTTP বনাম Laravel Rust AI SDK)

| কাজ | ম্যানুয়াল HTTP ক্লায়েন্ট | Laravel Rust AI SDK (v0.7.0) |
|---|---|---|
| এজেন্ট ও সিস্টেম প্রম্পট | প্রতিটি কলে ম্যানুয়াল JSON অ্যারে বানানো | `#[ai::agent(model = "...", instructions = "...", tools = [...])]` |
| টুল কলিং লুপ | নিজে `while` লুপ লিখে JSON পার্স ও রি-কল | `#[ai::tool]` অটোমেটিক স্কিমা জেনারেট ও স্টেপ লুপ চালায় |
| প্রোভাইডার ফেইলওভার | নিজে `match` করে রিট্রাই ও ফলব্যাক লেখা | `ProviderConfig::failover(["anthropic", "openai", "groq"])` |
| ব্রাউজারে স্ট্রিমিং | ম্যানুয়াল SSE পার্সার ও ফরম্যাটার | `agent.prompt(q).stream()` (সরাসরি `IntoResponse`, সাথে `.vercel()`) |

## AI এজেন্ট ও টুল এক্সিকিউশন লুপ

```mermaid
flowchart TD
    A["SupportAgent.prompt(question)"] --> B["Primary Provider (e.g. Anthropic)"]
    B -->|"429 / 5xx Failover"| C["Fallback Provider (OpenAI / Groq)"]
    B --> D{"মডেল কি Tool কল চায়?"}
    D -->|"হ্যাঁ"| E["#[ai::tool] lookup_parcel() রান"]
    E --> F["টুল রেজাল্টসহ আবার মডেল কল"]
    F --> D
    D -->|"না (চূড়ান্ত উত্তর)"| G["Response#lt;T#gt; বা SSE Stream#lt;T#gt;"]
```

## কখন ব্যবহার করবে, কখন করবে না

| ফিচার | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
|---|---|---|
| `#[ai::agent]` + `#[ai::tool]` | DeshCourier সাপোর্ট চ্যাটবট যে লাইভ ডাটাবেস থেকে পার্সেল স্ট্যাটাস দেখে উত্তর দেয় | সাধারণ ফিক্সড-লজিক CRUD বা SQL রিপোর্ট (যেখানে LLM অপ্রয়োজনীয়) |
| `ProviderConfig::failover` | প্রোডাকশন ফিচার যেখানে একটি LLM প্রোভাইডার ডাউন হলে অন্যটি টেকওভার করবে | যখন নির্দিষ্ট একটি প্রোভাইডারের এক্সক্লুসিভ ফিচার (যেমন Gemini ডোমেইন সার্চ) জরুরি |
| `.stream()` / `.vercel()` | ইন্টারঅ্যাক্টিভ চ্যাট UI যেখানে প্রথম টোকেন দ্রুত দেখাতে হবে | ব্যাকগ্রাউন্ড কিউ জব বা ব্যাচ সামারাইজেশন (সেখানে `.await?` ব্যবহার করো) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ডোমেইন)

### ধাপ ১: `#[ai::agent]` ও `#[ai::tool]` তৈরি

`Cargo.toml`-এ `ai` ফিচার যুক্ত করে DeshCourier-এর জন্য পার্সেল ট্র্যাকিং সাপোর্ট এজেন্ট বানাও:

```rust
use laravel::ai::{self, Agent};

#[ai::agent(
    model = "claude-sonnet-5-5",
    instructions = "You are a concise DeshCourier parcel support assistant.",
    tools = [lookup_parcel],
)]
pub struct ParcelSupportAgent;

#[ai::tool]
async fn lookup_parcel(tracking_code: String) -> laravel::Result<String> {
    // ডাটাবেস থেকে পার্সেল লোড করে স্ট্যাটাস ফেরত দাও
    Ok(format!("Parcel {tracking_code} is out for delivery from Dhaka Hub."))
}

pub async fn answer_customer(question: &str) -> laravel::Result<String> {
    let response = ParcelSupportAgent.prompt(question).await?;
    Ok(response.output)
}
```

### ধাপ ২: মাল্টি-প্রোভাইডার ফেইলওভার (`src/app.rs`)

Anthropic ডাউন বা রেট-লিমিটেড হলে স্বয়ংক্রিয়ভাবে OpenAI বা Groq-এ সুইচ করতে `ProviderConfig::failover` সেট করো:

```rust
use laravel::config::ai::{Ai, OpenAiCompatible, ProviderConfig};

// src/app.rs-এর .with_config() ব্লকে:
.with_config(|config, env| {
    let mut ai = Ai::from_env(env);

    ai.add_provider(
        "groq",
        OpenAiCompatible::new("https://api.groq.com/openai/v1")
            .api_key(env.get("GROQ_API_KEY").unwrap_or_default())
            .default_model("llama-3.3-70b-versatile"),
    );

    ai.add_provider(
        "resilient",
        ProviderConfig::failover(["anthropic", "openai", "groq"]),
    );

    ai.default = "resilient".into();
    config.set(ai);
})
```

### ধাপ ৩: হ্যান্ডলার থেকে সরাসরি SSE ও Vercel AI SDK স্ট্রিমিং

`PendingPrompt::stream()` সরাসরি `IntoResponse` ইমপ্লিমেন্ট করে, তাই হ্যান্ডলার থেকে রিটার্ন করলেই ব্রাউজারে লাইভ ইভেন্ট (`stream_start`, `text_delta`, `tool_call`, `finished`) যেতে থাকে:

```rust
use laravel::ai::Agent;
use laravel::prelude::*;

use crate::ai::agents::ParcelSupportAgent;

#[laravel::input]
#[validate(authenticated)]
pub struct AskSupport {
    #[validate(required, max_length(1000))]
    pub message: String,
}

pub async fn stream_reply(Valid(input): Valid<AskSupport>) -> impl IntoResponse {
    ParcelSupportAgent.prompt(&input.message).stream().vercel()
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`features = ["ai"]` ভুলে যাওয়া:** `Cargo.toml`-এ `ai` ফিচার চালু না করলে `laravel::ai` মডিউল পাওয়া যাবে না।
- **টুল আর্গুমেন্ট ও ডকুমেন্টেশন:** মডেল তোমার `#[ai::tool]` ফাংশনের নাম ও প্যারামিটার টাইপ দেখেই ঠিক করে কখন কল করবে; স্পষ্ট প্যারামিটার নাম ব্যবহার করো।
- **Gemini-তে `web_search()` ডোমেইন ফিল্টার (v0.7.0):** Gemini ডোমেইন ফিল্টার সাপোর্ট করে না এবং v0.7.0-এ এটি এরর রিটার্ন করে।
- **স্টোর করা কনভারসেশনের ফাইল ডিলিট করা:** v0.7.0-এ ডিস্ক বা লোকাল পাথ থেকে অ্যাটাচ করা ফাইল পরের টার্নে আবার পড়া হয়, তাই কথোপকথন চলাকালে ফাইল মুছো না।

## নিজে চেষ্টা করো (Mini Challenge)

DeshCourier-এর জন্য একটি `DeliveryRateAgent` তৈরি করো যাতে `calculate_cod_fee(weight_kg: f64, inside_dhaka: bool)` টুল থাকবে, এবং `Model::Cheapest` ব্যবহার করে মার্চেন্টের প্রশ্নের উত্তর স্ট্রিম করো।

## পরবর্তী ধাপ

- AI এমবেডিং, ভেক্টর সার্চ (pgvector), ইমেজ/অডিও এবং `Agent::fake()` টেস্টিং শিখতে পড়ো: [Laravel Rust AI SDK (পার্ট ২): এমবেডিং, মিডিয়া ও টেস্টিং](/laravel-rust/ai-sdk-embeddings-media-and-testing-in-laravel-rust)
