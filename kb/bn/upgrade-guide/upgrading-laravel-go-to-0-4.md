---
id: "upgrading-laravel-go-to-0-4"
slug: "upgrading-laravel-go-to-0-4"
locale: "bn"
translation_key: "upgrading-laravel-go-to-0-4"
title_bn: "Laravel Go 0.4 আপগ্রেড গাইড: model.Model এমবেড, রিলেশনশিপ API, ValidateIntoBag ও AfterResponse"
title_en: "Upgrading Laravel Go to 0.4: Every Breaking Change and Its Fix"
summary_bn: "Laravel Go v0.4.0-এর প্রতিটি ব্রেকিং চেঞ্জ ও ফিক্স: model.Model এমবেডিং, রিলেশনশিপ মেথডে নামের পজিশন, AttachTo/DetachFrom, ValidateIntoBag এবং r.AfterResponse।"
content_type: "upgrade-guide"
track: "laravel-go"
category: "upgrading"
tags: ["upgrading", "breaking-changes", "v0.4.0", "models", "validation", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["upgrading-laravel-go-to-0-3", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "laravel/go-framework v0.7.0 - docs/upgrade.md (v0.4.0)"
    url: "https://github.com/laravel/go-framework/blob/v0.7.0/docs/upgrade.md#v0-4-0"
    kind: "release-notes"
---

## কী শিখবে

- `v0.4.0`-এ রিলেশনশিপ হেল্পারগুলোর (`CreateRelated`, `Associate`, `WhereBelongsTo`, `AttachTo`/`DetachFrom`) নতুন প্যারামিটার অর্ডার।
- `r.ValidateInInto` -> `r.ValidateIntoBag` এবং `r.OnFinish` -> `r.AfterResponse` রিনেম।
- প্রতিটি মডেলে `model.Model` ভ্যালু হিসেবে এমবেড করে লোডেড রিলেশনশিপ ট্র্যাক (`RelationLoaded`) করার নিয়ম।

## মূল ব্রেকিং চেঞ্জ ও রিনেম টেবিল

| পুরনো (`v0.3`) | নতুন (`v0.4+` / `v0.7.0`) | নোট |
| --- | --- | --- |
| `model.CreateRelated(r, &parcel, "events", &ev)` | `model.CreateRelated(r, &parcel, &ev)` বা `(..., &ev, "events")` | রিলেশন নাম শেষে, একক রিলেশনে ঐচ্ছিক |
| `model.Associate(&parcel, "merchant", &m)` | `model.Associate(&parcel, &m)` বা `(..., &m, "merchant")` | রিলেশন নাম শেষে |
| `WhereBelongsTo("merchant", &m)` | `WhereBelongsTo(&m)` বা `WhereBelongsTo(&m, "merchant")` | রিলেশন নাম শেষে |
| `model.Attach(r, &parcel, "tags", id)` | `model.AttachTo(r, &parcel, "tags", id)` | স্ট্রিং/ID পাস করলে `AttachTo` বাধ্যতামূলক |
| `model.Detach(r, &parcel, "tags", id)` | `model.DetachFrom(r, &parcel, "tags", id)` | নামসহ ডিটাচে `DetachFrom` |
| `r.ValidateInInto(bag, &form, rules...)` | `r.ValidateIntoBag(bag, &form, rules...)` | আর্গুমেন্ট অপরিবর্তিত |
| `r.OnFinish(fn)` | `r.AfterResponse(fn)` | কনটেক্সট-অ্যাওয়্যার ফিনিশে `laravel.OnFinish` |

## প্রতিটি মডেলে `model.Model` এমবেড করা

`v0.4.0+`-এ মডেলে `model.Model` এমবেড করলে ফ্রেমওয়ার্ক জানে কোনো রিলেশন লোড হয়েছে কিনা (`!parcel.RelationLoaded("merchant")`) এবং `json:"merchant,omitzero"` দিয়ে আনলোডেড বনাম `null` রিলেশন আলাদা করতে পারে:

```go
package models

import "go.laravel.com/model"

type Parcel struct {
	model.Model

	ID         int64     `json:"id"`
	MerchantID *int64    `json:"merchant_id"`
	Merchant   *Merchant `json:"merchant,omitzero" model:"belongs_to"`
}
```

> [!WARNING]
> স্ট্রিং ID দিয়ে `model.Attach(r, &parcel, "tags", "abc")` কল করলে কোড কম্পাইল হলেও রানটাইমে প্যানিক করবে, কারণ এখন দুটি স্ট্রিংকেই রিলেটেড ভ্যালু ধরা হয়। ID বা নামের ক্ষেত্রে অবশ্যই `model.AttachTo(r, &parcel, "tags", "abc")` ব্যবহার করো।

## আপগ্রেড চেকলিস্ট

1. কোডবেসে সার্চ করো: `ValidateInInto`, `OnFinish(`, `model.Attach(`, `model.Detach(`, `WhereBelongsTo(`, `CreateRelated(`।
2. পজিশনাল স্ট্রাক্ট লিটারেল (`Parcel{1, nil, nil}`) থাকলে নেমড ফিল্ডে (`Parcel{ID: 1}`) বদলে নাও, তারপর `model.Model` এমবেড করো।
3. `parcel.Merchant == nil` দিয়ে রিলেশন লোড হয়েছে কিনা চেক করার বদলে `!parcel.RelationLoaded("merchant")` ব্যবহার করো।

## পরবর্তী ধাপ

- Laravel Go-র সম্পূর্ণ ডকুমেন্টেশন ম্যাপ পড়ো: [Laravel Go ডকুমেন্টেশন ম্যাপ](/laravel-go/laravel-go-docs-explained)
- Laravel Go ও Laravel Rust তুলনা পড়ো: [Laravel Rust বনাম Laravel Go](/shared/laravel-rust-vs-laravel-go)
