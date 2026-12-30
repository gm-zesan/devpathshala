---
id: "http-client-concurrency-and-processes-in-laravel-go"
slug: "http-client-concurrency-and-processes-in-laravel-go"
translation_key: "http-client-concurrency-and-processes-in-laravel-go"
title_bn: "Laravel Go-তে HTTP Client, Structured Concurrency (task) ও Processes"
title_en: "HTTP Client, Structured Concurrency (task) and Processes in Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ httpclient.Get ও httpclienttest ফেকিং, task.Run/task.NewGroup/task.Each দিয়ে নিরাপদ প্যারালাল কনকারেন্সি, এবং process.Run ও processtest দিয়ে এক্সটার্নাল CLI কমান্ড চালানো শেখো।"
content_type: "guide"
track: "laravel-go"
category: "api"
tags: ["http-client", "concurrency", "tasks", "processes", "testing", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["routing-and-handlers-in-laravel-go", "testing-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - HTTP Client"
    url: "https://laravel.com/go/docs/http-client"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Concurrency and Tasks"
    url: "https://laravel.com/go/docs/tasks"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Processes"
    url: "https://laravel.com/go/docs/processes"
    kind: "official-docs"
locale: "en"
summary_en: "Master outbound HTTP requests with httpclient and httpclienttest, structured concurrency via task.Run/NewGroup/Each, and external OS commands with process.Run and processtest in Laravel Go (v0.7.0)."
---

## What You Will Learn

- Calling external APIs (such as bKash/SSLCommerz or partner couriers) with `go.laravel.com/httpclient` and faking them via `httpclienttest.New(client)`.
- Replacing raw `sync.WaitGroup` and `go func()` with bounded structured concurrency via `task.Run`, `task.NewGroup`, and `task.Each`.
- Running external CLI binaries safely with `process.Run(r, ...)` and faking them in tests using `processtest.New(client)`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Task | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Outbound HTTP GET | `Http::get('https://...')` | `httpclient.Get(r, "https://...")` |
| HTTP test fake | `Http::fake([...])` | `httpclienttest.New(client).Respond(...)` |
| Parallel tasks | `Concurrency::run([...])` | `task.Run(r, ...)` / `task.NewGroup(r)` |
| Bounded batch concurrency | Manual pool | `task.Each(r, items, 5, fn)` |
| External process | `Process::run('git log -1')` | `process.Run(r, "git", "log", "-1")` |
| Process test fake | `Process::fake([...])` | `processtest.New(client)` |

## Structured Concurrency and Test Faking Flow

```mermaid
flowchart LR
    A["Handler / Job"] --> B["task.Each(r, parcels, 5, fn)"]
    B --> C["At most 5 goroutines run in parallel"]
    C --> D["httpclient.Get / process.Run (with App ctx)"]
    D -->|"Production"| E["Real HTTP API / OS Process"]
    D -->|"Test"| F["httpclienttest / processtest Fake"]
```

## When to Use, When to Avoid

| Tool | When to Use | When to Avoid |
| --- | --- | --- |
| `httpclient` | Payment gateways, partner courier APIs, webhook delivery | Low-level custom TCP or gRPC protocols |
| `task.Each(r, items, 5, fn)` | Processing batches concurrently with a strict worker cap | Unbounded goroutines without rate/concurrency control |
| `process.Run` | Running native binaries (`ffmpeg`, `pdftoppm`, `git`) | Concatenating user input into shell commands (pass discrete args) |

## Step-by-Step Implementation

### 1. Outbound APIs with `httpclient` and `httpclienttest`

```go
// Outbound call in a handler or service
res, err := httpclient.Get(r, "https://api.partner-courier.example/rates/dhaka")
if err != nil {
	return web.Fail(err)
}

// Faking in tests with httpclienttest
partner := httpclienttest.New(client).
	Respond("api.partner-courier.example/rates/*", httpclienttest.JSON(map[string]int{
		"dhaka": 60,
	}))
_ = partner
```

### 2. Bounded Concurrency with `task.Each`

Instead of spawning unbounded goroutines for 50 merchants, cap concurrency to 5 workers with `task.Each`:

```go
err := task.Each(r, merchantEmails, 5, func(ctx context.Context, email string) error {
	// Each goroutine gets a managed ctx; a failure cancels siblings cleanly
	return notifyMerchant(ctx, email)
})
if err != nil {
	return web.Fail(err)
}
```

### 3. Running OS Commands with `process.Run` and `processtest`

`process.Run` accepts the binary and arguments separately, avoiding shell injection:

```go
res, err := process.Run(r, "git", "log", "-1", "--format=%h %s")
if err != nil {
	return web.Fail(err)
}

// Faking in tests:
processes := processtest.New(client)
_ = processes
```

## Production Gotchas and Debugging

- **Calling `httpclient.New` directly:** Build custom clients from the framework-provided client rather than `httpclient.New`, otherwise `httpclienttest` cannot intercept requests.
- **Shell injection:** Never run `process.Run(r, "sh", "-c", userInput)`; pass the executable and discrete arguments.
- **Excessive concurrency limits:** Passing a huge limit (like 500) to `task.Each` against a partner API will trigger 429 rate limits.

> [!TIP]
> Use `processtest.NewSequence` to simulate retryable CLI failures (fail first, succeed second) or `processtest.AnswerFunc` for dynamic command matching.

## Hands-On Mini Challenge

Run parallel health checks across 10 DeshCourier hub URLs using `task.Each(r, urls, 4, ...)` and `httpclient.Get`, then write a test with `httpclienttest.New(client)`.

## Next Steps

- Send multi-channel alerts: [Notifications, Slack and SMS in Laravel Go](/laravel-go/notifications-slack-and-sms-in-laravel-go)
