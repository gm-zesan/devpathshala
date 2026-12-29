---
id: "benchmark-your-laravel-app-with-k6"
slug: "benchmark-your-laravel-app-with-k6"
locale: "en"
translation_key: "benchmark-your-laravel-app-with-k6"
title_bn: "k6 দিয়ে নিজের Laravel অ্যাপ বেঞ্চমার্ক করা: PHP, Go ও Rust-এর ন্যায্য তুলনা"
title_en: "Benchmark Your Own Laravel App with k6: PHP, Go, and Rust"
summary_bn: "অনলাইনের কৃত্রিম Hello World বেঞ্চমার্কের বদলে Grafana k6 দিয়ে নিজের DeshCourier-মানের CRUD ও DB এন্ডপয়েন্টে p95/p99 ল্যাটেন্সি, থ্রুপুট ও RAM মাপার ন্যায্য মেথডোলজি শেখো।"
summary_en: "Skip synthetic Hello World benchmarks and measure real p95/p99 latency, throughput, and RSS memory on your own Laravel PHP, Go, and Rust endpoints using Grafana k6."
content_type: "benchmark"
track: "laravel-rust"
category: "performance"
tags: ["benchmark", "k6", "performance", "laravel-rust", "laravel-go", "laravel-php"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["deploying-laravel-rust-to-a-vps-or-docker"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Grafana k6 Official Documentation"
    url: "https://grafana.com/docs/k6/latest/"
    kind: "official-docs"
  - label: "Laravel Rust Official Docs - Deployment"
    url: "https://laravel.com/rust/docs/deployment"
    kind: "official-docs"
---

## What You'll Learn

- Why synthetic "Hello World" benchmarks mislead production capacity planning.
- Writing Grafana k6 load scripts with warm-up stages, sustained load, and `p95`/`p99` thresholds.
- Keeping comparisons fair across Laravel PHP, Laravel Go, and Laravel Rust (release binaries, `APP_DEBUG=false`, identical PostgreSQL pool and indexes).
- Avoiding common load-testing traps like debug logging or generator CPU contention.

## Side-by-Side Comparison (Flawed vs Fair Benchmarks)

| Factor | Flawed Benchmark | Fair Production Benchmark |
| --- | --- | --- |
| Endpoint | Bare `return "ok"` | Real DB read/write + validation + JSON serialization |
| Build mode | `cargo run` (debug) or `APP_DEBUG=true` | `cargo build --release`, `APP_DEBUG=false`, PHP OPcache on |
| Metrics | Average RPS only | `p50`, `p95`, `p99` latency + error rate + RSS RAM |
| Database | Empty table or different DB engines | Same PostgreSQL instance, seeded row count, and indexes |

```mermaid
flowchart LR
    A["Grafana k6 Load Generator"] -->|"Ramp 0 -> 100 VUs"| B["Target App (Release Mode, APP_DEBUG=false)"]
    B --> C["Shared PostgreSQL (Seeded 50k Parcels)"]
    A --> D["Check Thresholds: p95 #lt; 50ms, errors #lt; 0.1%"]
    B --> E["Monitor RSS Memory & CPU%"]
```

## Step-by-Step Implementation (DeshCourier Tracking Endpoint Test)

### 1. Start Each Stack in Production Mode

Ensure every target runs with production flags before firing a single request:

```bash
# Laravel Rust: ALWAYS benchmark release binary, never debug build
cargo build --release
APP_ENV=production APP_DEBUG=false LOG_LEVEL=warn ./target/release/deshcourier

# Laravel Go: build production binary
go build -o deshcourier-go ./cmd/app
APP_ENV=production APP_DEBUG=false ./deshcourier-go
```

> [!WARNING]
> Never benchmark Laravel Rust under `laravel dev` or `cargo run` (debug builds). Unoptimized debug binaries are orders of magnitude slower than `cargo build --release`.

### 2. Write the Grafana k6 Script (`bench/tracking.js`)

```javascript
// bench/tracking.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '15s', target: 50 },  // warm-up
    { duration: '60s', target: 150 }, // sustained load
    { duration: '15s', target: 0 },   // cool-down
  ],
  thresholds: {
    http_req_failed: ['rate<0.001'],   // < 0.1% errors
    http_req_duration: ['p(95)<50', 'p(99)<120'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:8000';

export default function () {
  const id = Math.floor(Math.random() * 50000) + 1;
  const res = http.get(`${BASE_URL}/api/parcels/${id}`, {
    headers: { Accept: 'application/json' },
  });

  check(res, {
    'status is 200': (r) => r.status === 200,
    'has tracking code': (r) => r.json('tracking_code') !== undefined,
  });

  sleep(0.05);
}
```

### 3. Run k6 and Record Median Results

```bash
k6 run -e BASE_URL=http://127.0.0.1:8000 bench/tracking.js
```

Run at least 3 trials per stack, record median `p50`/`p95`/`p99` and throughput, and sample RSS memory via `ps -o rss,pid,comm`.

## When to Use It, When Not To

| Scenario | Run k6? | Why |
| --- | --- | --- |
| Before/after migrating routes from PHP to Rust or Go | Yes | Proves real latency and memory savings on your schema |
| Preparing for holiday/campaign traffic spikes | Yes | Surfaces DB pool limits, missing indexes, and lock contention |
| Directly against live production traffic | No | Always run against an isolated staging replica |

## Common Mistakes & Production Gotchas

- **Benchmarking with verbose logging:** `LOG_LEVEL=debug` turns stdout/disk I/O into the bottleneck. Set `LOG_LEVEL=warn` or `error`.
- **Ignoring DB connection pool caps:** Under 200 VUs, an undersized PostgreSQL `max_connections` limit will fail requests regardless of framework speed.
- **Co-locating k6, app, and DB on one small VM:** Separate the load generator from the server under test whenever possible so CPU contention does not skew numbers.

## Try It Yourself (Mini Challenge)

Write a second k6 script targeting `POST /api/parcels` (a validated database write) at 50 VUs and compare `p95` latency and error rate against your read benchmark.

## Next Steps

- Compare Laravel Rust and Laravel PHP across architecture and ergonomics: [Laravel Rust vs Laravel PHP](/laravel-rust/laravel-rust-vs-laravel-php)
- Learn how to read public CRUD benchmarks critically: [Laravel PHP vs Go vs Rust CRUD Benchmark](/shared/laravel-php-vs-go-vs-rust-crud-benchmark)
