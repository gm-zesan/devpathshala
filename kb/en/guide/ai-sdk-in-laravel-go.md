---
id: "ai-sdk-in-laravel-go"
slug: "ai-sdk-in-laravel-go"
translation_key: "ai-sdk-in-laravel-go"
title_bn: "Laravel Go-তে AI SDK: Prompt, Agents, Streaming, Tool Calling ও Provider Options"
title_en: "AI SDK in Laravel Go: Prompt, Agents, Streaming, Tool Calling and Provider Options"
summary_bn: "Laravel Go (v0.7.0)-এর বিল্ট-ইন go.laravel.com/ai SDK: ai.Prompt, স্ট্রিমিং (stream.Text()), টুল কলিং (ToolChoice, RepairToolCall), মাল্টি-প্রোভাইডার অপশন ও প্রোডাকশন গটচা শেখো।"
content_type: "guide"
track: "laravel-go"
category: "ecosystem"
tags: ["ai", "llm", "agents", "streaming", "tools", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["routing-and-handlers-in-laravel-go", "http-client-concurrency-and-processes-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - AI SDK"
    url: "https://laravel.com/go/docs/ai"
    kind: "official-docs"
locale: "en"
summary_en: "Explore Laravel Go's built-in AI SDK (v0.7.0) in go.laravel.com/ai: ai.Prompt, token streaming via stream.Text(), reliable tool calling (ToolChoice, RepairToolCall), provider options, and v0.7.0 production gotchas."
---

## What You Will Learn

- Calling OpenAI, Anthropic, Gemini, and xAI through `go.laravel.com/ai` without juggling separate vendor SDKs.
- Streaming tokens with `agents.SupportAgent.Prompt(...).Stream(ctx)` and `for delta, err := range stream.Text()`.
- Enforcing and repairing tool calls with `ai.ToolChoiceRequired`, `ai.ToolChoiceNamed`, `ai.ToolContextFrom(ctx)`, and `RepairToolCall`.
- Navigating `v0.7.0` provider options (`Option("openai", ...)`) and file-attachment rules.

## Side-by-Side Comparison (Raw Provider SDK vs Laravel Go AI SDK)

| Task | Separate Provider SDKs | Laravel Go AI SDK (v0.7.0) |
| --- | --- | --- |
| Quick prompt | Different client per vendor | `ai.Prompt("...").Send(r)` |
| Token streaming | Manual SSE parsing | `for delta, err := range stream.Text()` |
| Tool choice | Vendor-specific JSON | `ToolChoice(ai.ToolChoiceNamed("lookup_parcel"))` |
| Provider options | Separate config structs | `Option("openai", map[string]any{"store": true})` |

## AI Agent and Tool-Calling Flow

```mermaid
flowchart LR
    A["Merchant Support Query"] --> B["ai.Prompt / Agent.Prompt"]
    B --> C{"Model Tool Call?"}
    C -->|"Yes"| D["lookup_parcel Tool (ai.ToolContextFrom)"]
    D --> E["Read Parcel Status from DB"]
    E --> B
    C -->|"No"| F["stream.Text() -> Stream live answer"]
```

## When to Use, When to Avoid

| Pattern | When to Use | When to Avoid |
| --- | --- | --- |
| `ai.Prompt(...)` | One-shot summaries, address parsing, support drafts | Multi-turn chats with tools (define a dedicated Agent) |
| `Stream(ctx)` | Interactive chat UIs or long drafts where low TTFB matters | Background queue jobs saving a complete response to DB |
| `ToolChoiceNamed` | Forcing a specific lookup tool (`lookup_parcel`) | Open-ended chats where `ai.ToolChoiceAuto` is better |

## Step-by-Step Implementation

### 1. Prompts and Token Streaming

Iterate streamed deltas directly using Go's range-over-func `stream.Text()`:

```go
stream := agents.SupportCoach.Prompt("Summarize why parcel DC-902 is delayed.").Stream(r)
for delta, err := range stream.Text() {
	if err != nil {
		return web.Fail(err)
	}
	// Stream or buffer each delta
	_ = delta
}
```

### 2. Tool Calling, `ToolChoice`, and `RepairToolCall`

Recover from malformed model tool arguments using `RepairToolCall` and inspect runtime metadata via `ai.ToolContextFrom(ctx)`:

```go
res, err := agents.ParcelAssistant.
	Prompt("Check delivery status for DC-902").
	ToolChoice(ai.ToolChoiceNamed("lookup_parcel")).
	RepairToolCall(func(ctx context.Context, rc ai.ToolRepairContext) (*ai.ToolCall, error) {
		// Repair malformed tool call arguments here
		return rc.Call, nil
	}).
	Send(r)
```

### 3. Multi-Provider Options (`v0.7.0`)

When an agent can run across multiple providers, scope provider-specific options under that provider's key:

```go
Option("openai", map[string]any{"store": true})
```

## Production Gotchas and Debugging

- **Stored conversation attachments (`v0.7.0`):** Files attached from storage disks or local paths are re-read on later turns, so do not delete them while a conversation may continue.
- **Non-image files via `ai.FromURL`:** OpenAI-compatible providers reject `ai.FromURL` for PDFs and audio; attach file contents directly instead.
- **Gemini domain filters:** OpenAI and xAI honor `ai.AllowedDomains` / `ai.BlockedDomains`, while Gemini rejects requests containing domain filters.

> [!WARNING]
> If a server stops mid-tool-execution after approval, `v0.7.0` returns `409` on subsequent messages to guarantee the tool never runs twice before you inspect state.

## Hands-On Mini Challenge

Build an `AddressCleaner` prompt for DeshCourier that normalizes messy Bangla/English delivery addresses into district, thana, and postcode fields.

## Next Steps

- Add full-text search, feature flags, and localization: [Search, Feature Flags and Localization in Laravel Go](/laravel-go/search-feature-flags-and-localization-in-laravel-go)
