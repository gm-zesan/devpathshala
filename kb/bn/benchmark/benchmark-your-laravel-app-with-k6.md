---
id: "benchmark-your-laravel-app-with-k6"
slug: "benchmark-your-laravel-app-with-k6"
locale: "bn"
translation_key: "benchmark-your-laravel-app-with-k6"
title_bn: "k6 দিয়ে নিজের Laravel অ্যাপ বেঞ্চমার্ক করা: PHP, Go ও Rust-এর ন্যায্য তুলনা"
title_en: "Benchmark Your Own Laravel App with k6: PHP, Go, and Rust"
summary_bn: "অনলাইনের কৃত্রিম Hello World বেঞ্চমার্কের বদলে Grafana k6 দিয়ে নিজের DeshCourier-মানের CRUD ও DB এন্ডপয়েন্টে p95/p99 ল্যাটেন্সি, থ্রুপুট ও RAM মাপার ন্যায্য মেথডোলজি শেখো।"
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

## কী শিখবে

- কেন ইন্টারনেটের "Hello World" বেঞ্চমার্ক প্রোডাকশনের বাস্তব পারফরম্যান্স দেখায় না।
- Grafana k6 দিয়ে রিয়ালিস্টিক র‍্যাম্প-আপ, সাসটেইনড লোড, থ্রেশহোল্ড এবং p95/p99 ল্যাটেন্সি স্ক্রিপ্ট লেখা।
- Laravel PHP (Octane/FPM), Laravel Go এবং Laravel Rust-এর মধ্যে ন্যায্য তুলনার জন্য রিলিজ বিল্ড, `APP_DEBUG=false`, ও একই PostgreSQL কানেকশন পুল নিশ্চিত করা।
- বেঞ্চমার্ক চলাকালীন লোড জেনারেটর যেন নিজেই বটলনেক না হয় সেজন্য প্রোডাকশন চেকলিস্ট।

## সহজ তুলনা (কী মাপা উচিত বনাম কী ভুল)

| বিষয় | ভুল বেঞ্চমার্ক | ন্যায্য প্রোডাকশন বেঞ্চমার্ক |
| --- | --- | --- |
| এন্ডপয়েন্ট | শুধু `return "ok"` | আসল DB রিড/রাইট + ভ্যালিডেশন + JSON সিরিয়ালাইজেশন |
| বিল্ড মোড | `cargo run` (ডিবাগ বিল্ড) বা `APP_DEBUG=true` | `cargo build --release`, `APP_DEBUG=false`, PHP OPcache অন |
| মেট্রিক | শুধু গড় (average) RPS | `p50`, `p95`, `p99` ল্যাটেন্সি + এরর রেট + RSS RAM |
| ডাটাবেস | খালি টেবিল বা ভিন্ন DB ইঞ্জিন | একই PostgreSQL ইনস্ট্যান্স, একই সিডেড রো সংখ্যা ও ইনডেক্স |

```mermaid
flowchart LR
    A["Grafana k6 Load Generator"] -->|"Ramp 0 -> 100 VUs"| B["Target App (Release Mode, APP_DEBUG=false)"]
    B --> C["Shared PostgreSQL (Seeded 50k Parcels)"]
    A --> D["Check Thresholds: p95 #lt; 50ms, errors #lt; 0.1%"]
    B --> E["Monitor RSS Memory & CPU%"]
```

## ধাপে ধাপে ইমপ্লিমেন্টেশন (DeshCourier ট্র্যাকিং এন্ডপয়েন্ট টেস্ট)

### ১. রিলিজ মোডে অ্যাপ প্রস্তুত করা

বেঞ্চমার্ক চালানোর আগে সব স্ট্যাকে সমান প্রোডাকশন অপ্টিমাইজেশন চালু করো:

```bash
# Laravel Rust: ALWAYS benchmark release binary, never debug build
cargo build --release
APP_ENV=production APP_DEBUG=false LOG_LEVEL=warn ./target/release/deshcourier

# Laravel Go: build production binary
go build -o deshcourier-go ./cmd/app
APP_ENV=production APP_DEBUG=false ./deshcourier-go
```

> [!WARNING]
> কখনোই `laravel dev` বা `cargo run` (ডিবাগ বিল্ড)-এ Laravel Rust বেঞ্চমার্ক কোরো না। ডিবাগ বিল্ড রিলিজ বাইনারির তুলনায় অনেক গুণ ধীর হয়।

### ২. Grafana k6 স্ক্রিপ্ট লেখা (`bench/tracking.js`)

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

### ৩. k6 রান করা ও ফলাফল তুলনা করা

```bash
k6 run -e BASE_URL=http://127.0.0.1:8000 bench/tracking.js
```

প্রতিটি স্ট্যাকের জন্য অন্তত 3 বার রান করে মিডিয়ান রেজাল্ট নোট করো এবং একই সাথে `ps -o rss,pid,comm` দিয়ে প্রসেসের RAM (RSS) রেকর্ড করো।

## কখন ব্যবহার করবে, কখন করবে না

| পরিস্থিতি | k6 চালাবে? | কেন |
| --- | --- | --- |
| PHP থেকে Rust/Go-তে মাইগ্রেশনের আগে-পরে | অবশ্যই | বাস্তব স্পিড ও RAM সেভিংস প্রমাণ করে |
| ঈদ/ক্যাম্পেইন ট্রাফিক স্পাইকের প্রস্তুতি | হ্যাঁ | বটলনেক (DB পুল, ইনডেক্স, লক) আগে ধরা পড়ে |
| প্রোডাকশন লাইভ সার্ভারে সরাসরি | না | স্টেজিং বা আলাদা রেপ্লিকা এনভায়রনমেন্টে চালাও |

## সাধারণ ভুল ও প্রোডাকশন গটচা

- **লগিং চালু রেখে বেঞ্চমার্ক করা:** প্রতি রিকোয়েস্টে `LOG_LEVEL=debug` চালালে টার্মিনাল বা ডিস্ক I/O নিজেই বটলনেক হয়ে যাবে। বেঞ্চমার্কে `LOG_LEVEL=warn` বা `error` রাখো।
- **DB কানেকশন পুল লিমিট ভুলে যাওয়া:** 200 VU চালালে যদি PostgreSQL `max_connections` কম থাকে, তবে ফ্রেমওয়ার্ক নয় বরং ডাটাবেসই এরর দেবে।
- **একই মেশিনে k6 + App + DB চালানো:** সম্ভব হলে লোড জেনারেটর (k6) আলাদা মেশিন বা কন্টেইনারে রাখো যাতে CPU শেয়ারিং ফলাফল বিকৃত না করে।

## নিজে চেষ্টা করো (Mini Challenge)

তোমার DeshCourier প্রোজেক্টে `POST /api/parcels` (একটি রাইট + ভ্যালিডেশন এন্ডপয়েন্ট)-এর জন্য একটি দ্বিতীয় k6 স্ক্রিপ্ট লেখো এবং 50 VU-তে `p95` ও `http_req_failed` মেপে দেখো।

## পরবর্তী ধাপ

- Laravel PHP বনাম Laravel Rust-এর পূর্ণাঙ্গ তুলনা পড়ো: [Laravel Rust বনাম Laravel PHP](/laravel-rust/laravel-rust-vs-laravel-php)
- CRUD বেঞ্চমার্ক কীভাবে বিশ্লেষণ করতে হয় শিখতে পড়ো: [Laravel PHP বনাম Go বনাম Rust CRUD বেঞ্চমার্ক](/shared/laravel-php-vs-go-vs-rust-crud-benchmark)
