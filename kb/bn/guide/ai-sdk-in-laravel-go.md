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
locale: "bn"
---

## কী শিখবে

- আলাদা থার্ড-পার্টি SDK ছাড়াই `go.laravel.com/ai` দিয়ে OpenAI, Anthropic, Gemini ও xAI-তে প্রম্পট চালানো।
- `agents.SupportAgent.Prompt(...).Stream(ctx)` ও `for delta, err := range stream.Text()` দিয়ে টোকেন স্ট্রিমিং।
- `ai.ToolChoiceRequired`, `ai.ToolChoiceNamed`, `ai.ToolContextFrom(ctx)` এবং `RepairToolCall` দিয়ে নির্ভরযোগ্য টুল কলিং।
- `v0.7.0`-এর গুরুত্বপূর্ণ প্রোভাইডার অপশন (`Option("openai", ...)`) ও ফাইল অ্যাটাচমেন্ট গটচা।

## সহজ তুলনা (Raw Provider SDK বনাম Laravel Go AI SDK)

| কাজের ধরন | আলাদা Provider SDK | Laravel Go AI SDK (v0.7.0) |
| --- | --- | --- |
| কুইক প্রম্পট | প্রতি প্রোভাইডারের আলাদা ক্লায়েন্ট | `ai.Prompt("...").Send(r)` |
| টোকেন স্ট্রিমিং | ম্যানুয়াল SSE পার্সিং | `for delta, err := range stream.Text()` |
| টুল চয়েস | প্রোভাইডার-নির্দিষ্ট JSON | `ToolChoice(ai.ToolChoiceNamed("lookup_parcel"))` |
| প্রোভাইডার অপশন | আলাদা কনফিগ স্ট্রাক্ট | `Option("openai", map[string]any{"store": true})` |

## AI এজেন্ট ও টুল-কলিং ফ্লো

```mermaid
flowchart LR
    A["Merchant Support Query"] --> B["ai.Prompt / Agent.Prompt"]
    B --> C{"Model Tool Call?"}
    C -->|"হ্যাঁ"| D["lookup_parcel Tool (ai.ToolContextFrom)"]
    D --> E["Parcel Status DB থেকে পড়ে"]
    E --> B
    C -->|"না"| F["stream.Text() -> লাইভ উত্তর স্ট্রিম"]
```

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `ai.Prompt(...)` | ওয়ান-শট সামারি, অ্যাড্রেস পার্সিং, সাপোর্ট ড্রাফট | মাল্টি-টার্ন কথোপকথন ও টুল-কলিংয়ে (সেখানে ডেডিকেটেড Agent বানাও) |
| `Stream(ctx)` | চ্যাট UI বা লম্বা রিপোর্ট জেনারেট করতে (প্রথম টোকেন দ্রুত দেখাতে) | ব্যাকগ্রাউন্ড কিউ জবে যেখানে পুরো উত্তর একসাথে DB-তে সেভ হবে |
| `ToolChoiceNamed` | নির্দিষ্ট টুল (`lookup_parcel`) কল করা বাধ্যতামূলক হলে | সাধারণ মুক্ত কথোপকথনে যেখানে `ai.ToolChoiceAuto` ভালো |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. সাধারণ প্রম্পট ও স্ট্রিমিং উত্তর

Go 1.27+-এর রেঞ্জ-ওভার-ফাংশন ইটারেটর ব্যবহার করে `stream.Text()` দিয়ে সরাসরি প্রতিটি টোকেন ডেল্টা পড়া যায়:

```go
stream := agents.SupportCoach.Prompt("Summarize why parcel DC-902 is delayed.").Stream(r)
for delta, err := range stream.Text() {
	if err != nil {
		return web.Fail(err)
	}
	// প্রতিটি delta ক্লায়েন্টে স্ট্রিম বা বাফার করো
	_ = delta
}
```

### ২. টুল কলিং, `ToolChoice` ও `RepairToolCall`

মডেল ভুল JSON আর্গুমেন্ট দিলে `RepairToolCall` দিয়ে সেটি ঠিক করা যায়, আর টুলের ভেতরে `ai.ToolContextFrom(ctx)` দিয়ে বর্তমান কনটেক্সট পড়া যায়:

```go
res, err := agents.ParcelAssistant.
	Prompt("Check delivery status for DC-902").
	ToolChoice(ai.ToolChoiceNamed("lookup_parcel")).
	RepairToolCall(func(ctx context.Context, rc ai.ToolRepairContext) (*ai.ToolCall, error) {
		// ভাঙা টুল আর্গুমেন্ট ঠিক করার লজিক
		return rc.Call, nil
	}).
	Send(r)
```

### ৩. মাল্টি-প্রোভাইডার অপশন (`v0.7.0`)

একাধিক প্রোভাইডার (যেমন OpenAI ও Gemini) সাপোর্ট করলে প্রোভাইডার-নির্দিষ্ট অপশন সবসময় সেই প্রোভাইডারের নামের নিচে দাও:

```go
Option("openai", map[string]any{"store": true})
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`v0.7.0` ফাইল অ্যাটাচমেন্ট:** স্টোরেজ ডিস্ক বা লোকাল পাথ থেকে অ্যাটাচ করা ফাইল স্টোর্ড কনভারসেশনে পরের টার্নেও আবার পড়া হয়, তাই কনভারসেশন চলাকালীন ফাইল ডিলিট কোরো না।
- **OpenAI-কম্প্যাটিবল প্রোভাইডারে PDF/Audio URL:** ইমেজ ছাড়া অন্য ফাইল `ai.FromURL` দিয়ে পাঠানো যায় না; ফাইলের বাইটস সরাসরি অ্যাটাচ করো।
- **Gemini ওয়েব সার্চ ডোমেইন ফিল্টার:** OpenAI ও xAI `ai.AllowedDomains` / `ai.BlockedDomains` সাপোর্ট করে, কিন্তু Gemini করে না এবং ডোমেইন ফিল্টার দিলে error দেয়।

> [!WARNING]
> টুল অ্যাপ্রুভাল চলাকালীন সার্ভার বন্ধ হলে `v0.7.0` ডুপ্লিকেট এক্সিকিউশন আটকাতে কনভারসেশনে `409` রিটার্ন করে যাতে অডিট করে রিকভার করা যায়।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য একটি `AddressCleaner` প্রম্পট লেখো যেটি অগোছালো বাংলা/ইংরেজি ঠিকানা পড়ে জেলা, থানা ও পোস্টকোড আলাদা করবে।

## পরবর্তী ধাপ

- ফুল-টেক্সট সার্চ, ফিচার ফ্ল্যাগ ও বাংলা/ইংরেজি লোকালাইজেশন শিখতে পড়ো: [Laravel Go-তে Search, Feature Flags ও Localization](/laravel-go/search-feature-flags-and-localization-in-laravel-go)
