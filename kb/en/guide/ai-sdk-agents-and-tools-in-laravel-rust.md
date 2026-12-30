---
id: "ai-sdk-agents-and-tools-in-laravel-rust"
slug: "ai-sdk-agents-and-tools-in-laravel-rust"
locale: "en"
translation_key: "ai-sdk-agents-and-tools-in-laravel-rust"
title_bn: "Laravel Rust AI SDK (পার্ট ১): #[ai::agent], #[ai::tool], প্রোভাইডার ফেইলওভার ও SSE স্ট্রিমিং"
title_en: "Laravel Rust AI SDK (Part 1): Agents, Tools, Provider Failover, and Streaming"
summary_bn: "Laravel Rust (v0.7.0)-এর বিল্ট-ইন AI SDK দিয়ে #[ai::agent], #[ai::tool], Anthropic/OpenAI/Gemini/Ollama প্রোভাইডার ফেইলওভার এবং SSE (.stream(), .vercel(), .ag_ui()) শেখো।"
summary_en: "Build type-safe AI agents and tools with #[ai::agent], #[ai::tool], multi-provider failover (Anthropic, OpenAI, Gemini, Ollama, Groq), and SSE/.vercel()/.ag_ui() streaming in Laravel Rust (v0.7.0)."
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

## What You Will Learn

- Enabling `features = ["ai"]` in `Cargo.toml` and defining type-safe agents and tools with `#[ai::agent]` and `#[ai::tool]`.
- Configuring Anthropic, OpenAI, Gemini, xAI, Ollama, and `OpenAiCompatible` providers with `ProviderConfig::failover([...])`.
- Passing runtime per-user API keys (`Anthropic::with_api_key(...)`) and chaining `.fallback()`.
- Streaming tokens directly from handlers as SSE, Vercel AI SDK (`.vercel()`), or AG-UI (`.ag_ui()`) streams.

## Quick Comparison (Raw HTTP vs Laravel Rust AI SDK)

| Task | Manual HTTP Client | Laravel Rust AI SDK (v0.7.0) |
|---|---|---|
| Agent & system prompt | Hand-built JSON payloads on every request | `#[ai::agent(model = "...", instructions = "...", tools = [...])]` |
| Tool-calling loop | Manual `while` loop parsing tool calls | `#[ai::tool]` auto-generates schemas and runs multi-step loops |
| Provider failover | Custom `match` retry/fallback logic | `ProviderConfig::failover(["anthropic", "openai", "groq"])` |
| Browser streaming | Custom SSE framing and protocol adapters | `agent.prompt(q).stream()` (implements `IntoResponse`, plus `.vercel()`) |

## AI Agent & Tool Execution Loop

```mermaid
flowchart TD
    A["ParcelSupportAgent.prompt(question)"] --> B["Primary Provider (e.g. Anthropic)"]
    B -->|"429 / 5xx Failover"| C["Fallback Provider (OpenAI / Groq)"]
    B --> D{"Model requests a Tool call?"}
    D -->|"Yes"| E["Run #[ai::tool] lookup_parcel()"]
    E --> F["Send tool result back to model"]
    F --> D
    D -->|"No (final answer)"| G["Response#lt;T#gt; or SSE Stream#lt;T#gt;"]
```

## When to Use Each Feature

| Feature | When to Use | When to Avoid |
|---|---|---|
| `#[ai::agent]` + `#[ai::tool]` | DeshCourier support chat querying live parcel status | Deterministic CRUD or SQL reporting where an LLM adds cost/latency |
| `ProviderConfig::failover` | Production AI features needing automatic provider fallback | Provider-exclusive features that cannot fail over cleanly |
| `.stream()` / `.vercel()` | Interactive chat UIs requiring fast time-to-first-token | Background queue jobs or batch jobs (use `.await?`) |

## Step-by-Step Implementation (DeshCourier Domain)

### Step 1: Defining `#[ai::agent]` and `#[ai::tool]`

Enable the `ai` feature in `Cargo.toml`, then build a parcel support agent with a typed lookup tool:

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
    // Load the parcel from the database and return its status
    Ok(format!("Parcel {tracking_code} is out for delivery from Dhaka Hub."))
}

pub async fn answer_customer(question: &str) -> laravel::Result<String> {
    let response = ParcelSupportAgent.prompt(question).await?;
    Ok(response.output)
}
```

### Step 2: Multi-Provider Failover in `src/app.rs`

Configure automatic failover across Anthropic, OpenAI, and an OpenAI-compatible provider like Groq:

```rust
use laravel::config::ai::{Ai, OpenAiCompatible, ProviderConfig};

// Inside .with_config() in src/app.rs:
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

### Step 3: Streaming Directly from a Route Handler

`PendingPrompt::stream()` implements `IntoResponse`, emitting typed SSE events or matching the Vercel AI SDK wire format with `.vercel()`:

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

## Production Gotchas & Debugging

- **Missing `ai` Cargo feature:** `laravel::ai` is gated behind `features = ["ai"]` in `Cargo.toml`.
- **Clear tool parameter names:** The model relies on your `#[ai::tool]` function and argument names to decide when and how to call it.
- **Gemini `web_search()` domain filters (v0.7.0):** Gemini cannot filter by domain and returns an error if a domain filter is set.
- **Deleting files referenced in stored conversations:** Starting in v0.7.0, disk/local file attachments are re-read on subsequent turns; keep them until the conversation ends.

## Mini Challenge

Create a `DeliveryRateAgent` for DeshCourier with a `calculate_cod_fee(weight_kg: f64, inside_dhaka: bool)` tool, and stream answers using `Model::Cheapest`.

## Next Steps

- Learn embeddings, pgvector search, media generation, and `Agent::fake()` testing: [Laravel Rust AI SDK (Part 2): Embeddings, Media, and Testing](/laravel-rust/ai-sdk-embeddings-media-and-testing-in-laravel-rust)
