---
id: "tip-name-scheduled-callbacks"
slug: "tip-name-scheduled-callbacks"
locale: "bn"
translation_key: "tip-name-scheduled-callbacks"
title_bn: "on_one_runner বা without_overlapping দেওয়ার আগে Scheduled Callback-এর নাম দাও"
title_en: "Name a scheduled callback before locking it"
summary_bn: "মাল্টি-সার্ভার শিডিউলারে on_one_runner() ও without_overlapping() স্থায়ী লক কী চায়, তাই schedule.call(...)-এ অবশ্যই .name('...') দাও।"
content_type: "quick-tip"
track: "laravel-rust"
category: "queues"
tags: ["scheduling", "queues", "locks", "laravel-rust", "quick-tip"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Task Scheduling (Naming tasks)"
    url: "https://laravel.com/rust/docs/scheduling#naming-tasks"
    kind: "official-docs"
---

# on_one_runner বা without_overlapping দেওয়ার আগে Scheduled Callback-এর নাম দাও

**সমস্যা:** দুইটি সার্ভারে `schedule:run` চালাচ্ছ এবং `on_one_runner()` ব্যবহার করতে গিয়ে দেখছ Rust কলব্যাক ফাংশনে নাম না দিলে স্থায়ী লক কী তৈরি করা যাচ্ছে না।

```rust
schedule
    .call(sync_hub_cod_totals)
    .name("deshcourier-sync-hub-cod")
    .every_minute()
    .without_overlapping()
    .on_one_runner();
```

**কেন এটি কাজ করে:** `on_one_runner()` এবং `without_overlapping()` শেয়ার্ড ক্যাশ লকের মাধ্যমে সার্ভারগুলোর মধ্যে সমন্বয় করে। Rust ফাংশনের টাইপ নাম বিল্ডভেদে বদলাতে পারে, তাই স্থায়ী লক কী নিশ্চিত করতে কলব্যাকের স্পষ্ট `.name("...")` দেওয়া বাধ্যতামূলক।

> [!TIP]
> কোনো টাস্ক ১ মিনিটের বেশি সময় নিতে পারলে `on_one_runner()`-এর সাথে `without_overlapping()`-ও চেইন করে দাও, কারণ `on_one_runner` শুধু একই মিনিটের ভেতর ডুপ্লিকেট আটকায়।

**অফিশিয়াল ডক্স:** [Task Scheduling - Running on one runner](https://laravel.com/rust/docs/scheduling#running-on-one-runner)
