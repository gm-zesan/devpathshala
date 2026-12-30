---
id: "testing-in-laravel-go"
slug: "testing-in-laravel-go"
translation_key: "testing-in-laravel-go"
title_bn: "Laravel Go-তে টেস্টিং, ফ্যাক্টরি ও সিডিং: laraveltest, RefreshDatabase, JSON Assertions ও Fakes"
title_en: "Testing, Factories and Seeding in Laravel Go: laraveltest, RefreshDatabase, JSON Assertions and Fakes"
summary_bn: "Laravel Go (v0.7.0)-এ tests.New(t), laraveltest.RefreshDatabase, client.ActingAs, AssertJSONPath, factory.New দিয়ে মডেল ফ্যাক্টরি ও স্টেট এবং laravel.Seeder দিয়ে ডেটাবেস সিডিং শেখো।"
content_type: "guide"
track: "laravel-go"
category: "testing"
tags: ["testing", "factories", "seeding", "laraveltest", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["routing-and-handlers-in-laravel-go", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Testing"
    url: "https://laravel.com/go/docs/testing"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Factories"
    url: "https://laravel.com/go/docs/factories"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Seeding"
    url: "https://laravel.com/go/docs/seeding"
    kind: "official-docs"
locale: "bn"
---

## কী শিখবে

- `tests.New(t)` ও `laraveltest.RefreshDatabase` দিয়ে প্রতিটি টেস্টে আলাদা, ক্লিন অ্যাপ্লিকেশন ও ডাটাবেস চালানো।
- `client.ActingAs`, `GetJSON`, `PostJSON`, `AssertJSON`, `AssertJSONPath` ও `AssertJSONCount` দিয়ে API ফিচার টেস্ট লেখা।
- `factory.New` দিয়ে টাইপ-সেফ মডেল ফ্যাক্টরি, প্যারেন্ট রিলেশন (`.For(Merchant)`) ও ফ্যাক্টরি স্টেট বানানো।
- `laravel.Seeder` ও `laravel db:seed` দিয়ে idempotent ডেটাবেস সিডিং।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কাজের ধরন | Laravel PHP (Pest/PHPUnit) | Laravel Go (v0.7.0) |
| --- | --- | --- |
| টেস্ট রান | `php artisan test` | `go test ./...` |
| টেস্ট ক্লায়েন্ট | `$this->get('/...')` | `client := tests.New(t)` + `client.Get("/...")` |
| DB রিসেট | `use RefreshDatabase;` | `laraveltest.RefreshDatabase` অপশন |
| ইউজার লগইন | `$this->actingAs($user)` | `client.ActingAs(&user)` |
| ফ্যাক্টরি তৈরি | `Parcel::factory()->for($m)->create()` | `client.Create(factories.Parcel.For(m))` |
| JSON পাথ চেক | `->assertJsonPath('data.0.code', ...)` | `.AssertJSONPath("data.0.code", ...)` |
| সিডার রান | `php artisan db:seed` | `laravel db:seed` |

## ফিচার টেস্ট এক্সিকিউশন ফ্লো

```mermaid
flowchart LR
    A["go test ./..."] --> B["tests.New(t) বুট করে isolated app"]
    B --> C["RefreshDatabase: ফ্রেশ DB স্টেট"]
    C --> D["client.Create(factories.Parcel) ডেটা বানায়"]
    D --> E["client.ActingAs(&user).PostJSON(...)"]
    E --> F["AssertCreated + AssertJSONPath"]
    F --> G["টেস্ট শেষে অটো ক্লিনআপ"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টেস্টের ধরন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| Plain Go ইউনিট টেস্ট | পিওর ডেলিভারি চার্জ বা COD কমিশন ক্যালকুলেশনে | যখন HTTP রাউট, মিডলওয়্যার বা DB কুয়েরি যাচাই দরকার |
| `tests.New(t)` ফিচার টেস্ট | এন্ড-টু-এন্ড রাউট, ভ্যালিডেশন, অথরাইজেশন ও DB ফ্লো | একদম সিম্পল পিওর ফাংশন টেস্ট করতে (অযথা বুট খরচ) |
| `factory.New` + স্টেট | টেস্ট ও ডেভ সিডারে রিয়ালিস্টিক ডেটা বানাতে | প্রোডাকশন মাইগ্রেশনের রেফারেন্স ডেটায় (সেখানে `InsertOrIgnore` সিডার ব্যবহার করো) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. `tests/tests.go` বুটস্ট্র্যাপ কনফিগারেশন

নতুন Laravel Go প্রজেক্টে `tests.New(t)` টেস্ট এনভায়রনমেন্টকে নিরাপদ ড্রাইভারে সেট করে (`memory` ক্যাশ/সেশন, `log` মেইল, `sync` কিউ, `BCRYPT_ROUNDS=4`) যাতে টেস্ট দ্রুত চলে এবং কোনো এক্সটার্নাল সার্ভিস হিট না করে:

```go
package tests

import (
	"testing"

	"go.laravel.com/laraveltest"

	"app/bootstrap"
)

func New(t testing.TB, with ...laraveltest.Option) *laraveltest.Client {
	with = append([]laraveltest.Option{
		laraveltest.Env(map[string]string{
			"APP_ENV":              "testing",
			"APP_DEBUG":            "true",
			"BCRYPT_ROUNDS":        "4",
			"BROADCAST_CONNECTION": "discard",
			"CACHE_STORE":          "memory",
			"MAIL_MAILER":          "log",
			"OTEL_SDK_DISABLED":    "true",
			"QUEUE_CONNECTION":     "sync",
			"SESSION_DRIVER":       "memory",
		}),
		laraveltest.RefreshDatabase,
	}, with...)

	return laraveltest.New(t, bootstrap.Options(), with...)
}
```

### ২. DeshCourier-এর জন্য টাইপড ফ্যাক্টরি ও স্টেট

`database/factories/` প্যাকেজে `factory.New` দিয়ে মডেল ফ্যাক্টরি তৈরি করো। `.For(Merchant)` দিলে প্যারেন্ট রিলেশন অটো তৈরি হয়ে যায়, আর স্টেট হলো সাধারণ Go ফাংশন:

```go
// database/factories/parcel.go
package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var Merchant = factory.New(func(fake *factory.Faker) models.Merchant {
	return models.Merchant{
		Name:  fake.Name(),
		Email: fake.Unique().Email(),
	}
})

var Parcel = factory.New(func(fake *factory.Faker) models.Parcel {
	return models.Parcel{
		TrackingCode: "DC-" + fake.Unique().String(),
		Status:       "pending",
	}
}).For(Merchant)

// Delivered স্টেট পার্সেলকে ডেলিভার্ড হিসেবে মার্ক করে
func Delivered(_ *factory.Faker, parcel *models.Parcel) {
	parcel.Status = "delivered"
}
```

### ৩. ফিচার টেস্ট ও JSON Assertions

```go
package feature_test

import (
	"testing"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestMerchantListsOwnParcels(t *testing.T) {
	client := tests.New(t)

	user := client.Create(factories.User, func(u *models.User) {
		u.Email = "merchant@deshcourier.com"
	})
	client.CreateMany(2, factories.Parcel.For(user))

	client.ActingAs(&user).
		GetJSON("/api/parcels").
		AssertOK().
		AssertJSONCount("data", 2).
		AssertJSONPath("data.0.status", "pending").
		AssertJSONMissingPath("data.0.internal_secret")
}
```

### ৪. Idempotent ডেটাবেস সিডার লেখা

`database/seeders/` প্যাকেজে `laravel.Seeder` রেজিস্টার করো। রেফারেন্স টেবিলের জন্য `InsertOrIgnore` ব্যবহার করলে `laravel db:seed` বারবার চালালেও ডুপ্লিকেট এরর হবে না:

```go
// database/seeders/seeders.go
package seeders

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/db"
)

var All = []laravel.Seeder{
	{Name: "hubs", Run: hubs},
}

func hubs(ctx context.Context) error {
	_, err := db.Table("hubs").InsertOrIgnore(ctx,
		db.Values{"code": "DHK-01", "name": "Dhaka Central Hub"},
		db.Values{"code": "CTG-01", "name": "Chattogram Hub"},
		db.Values{"code": "SYL-01", "name": "Sylhet Hub"},
	)
	return err
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`BCRYPT_ROUNDS` বেশি রাখা:** টেস্টে ডিফল্ট bcrypt রাউন্ড থাকলে প্রতিটি `factories.User` তৈরি হতে ১০০ms+ সময় নষ্ট হয়। `BCRYPT_ROUNDS=4` টেস্টকে বহু গুণ দ্রুত করে।
- **`AssertJSON` বনাম এক্সাক্ট ম্যাচ:** `AssertJSON` শুধু তোমার দেওয়া ফিল্ডগুলো মেলায়, বাকি এক্সট্রা ফিল্ড ইগনোর করে। সেন্সিটিভ ফিল্ড লুকানো আছে কিনা নিশ্চিত করতে `AssertJSONMissingPath` ব্যবহার করো।
- **সিডারে ভুয়া ইউজার ঢুকে পড়া:** ডেমো ইউজার সিডার আর প্রোডাকশন রেফারেন্স সিডার আলাদা রাখো যাতে প্রোডাকশনে কখনো ডেমো পাসওয়ার্ড সিড না হয়।

> [!TIP]
> টেস্টে সময় নির্ভর লজিক (যেমন ক্যাশ এক্সপায়ারি বা শিডিউল্ড টাস্ক) যাচাই করতে `time.Sleep` না দিয়ে `client.Travel(2 * time.Hour)` ব্যবহার করো।

## নিজে চেষ্টা করো

DeshCourier-এর `POST /api/parcels` এন্ডপয়েন্টের জন্য একটি ফিচার টেস্ট লেখো: একজন `ActingAs` ইউজার তৈরি করো, `PostJSON` দিয়ে পার্সেল পাঠিয়ে `AssertCreated()` ও `AssertJSONPath("data.status", "pending")` যাচাই করো, এবং আরেকটি টেস্টে গেস্ট রিকোয়েস্ট পাঠিয়ে 401 নিশ্চিত করো।

## পরবর্তী ধাপ

- টেস্টের সময় এরর রেসপন্স ও স্ট্রাকচার্ড লগিং বুঝতে পড়ো: [Laravel Go-তে এরর হ্যান্ডলিং, লগিং ও ট্রেসিং](/laravel-go/error-handling-logging-and-tracing-in-laravel-go)
- ডাটাবেস কুয়েরি ও পেজিনেশন গভীরভাবে জানতে পড়ো: [Laravel Go-তে ডাটাবেস, কুয়েরি বিল্ডার, পেজিনেশন ও স্কিমা](/laravel-go/database-queries-pagination-and-schema-in-laravel-go)
