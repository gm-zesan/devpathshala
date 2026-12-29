---
id: "laravel-go-docs-explained"
slug: "laravel-go-docs-explained"
locale: "en"
translation_key: "laravel-go-docs-explained"
title_bn: "Laravel Go ডকুমেন্টেশন ম্যাপ: 70+ অফিসিয়াল পেজের মধ্যে কী কোথায় খুঁজবে"
title_en: "Laravel Go Docs Explained: A Map for Laravel Developers"
summary_bn: "laravel.com/go/docs-এর 76টি অফিসিয়াল ডক পেজকে Laravel PHP ডেভেলপারদের জন্য দ্রুত লুকআপ ম্যাপ ও লার্নিং রোডম্যাপে সাজানো হয়েছে, v0.7.0 অনুযায়ী যাচাইকৃত।"
summary_en: "A structured lookup map of all 76 official Laravel Go (v0.7.0) documentation pages organized for Laravel PHP developers."
content_type: "docs-map"
track: "laravel-go"
category: "reference"
tags: ["docs", "reference", "roadmap", "learning-path", "laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 7
prerequisites: ["getting-started-with-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Documentation"
    url: "https://laravel.com/go/docs"
    kind: "official-docs"
  - label: "laravel/go-framework v0.7.0 - docs/"
    url: "https://github.com/laravel/go-framework/tree/v0.7.0/docs"
    kind: "github"
---

## What You'll Learn

- How the 76 official documentation pages in `laravel/go-framework` `v0.7.0` group into 7 logical learning stages.
- A fast PHP-to-Go lookup table to jump straight to the right doc page.
- Where Go-specific guides like `services.md`, `vite.md`, `workflows.md`, and `upgrade.md` fit.

## Side-by-Side Comparison (Laravel PHP Concept -> Official Laravel Go Doc)

| What You're Looking For (Laravel PHP) | Laravel Go Doc (`v0.7.0`) | DevPathshala Guide |
| --- | --- | --- |
| Installation & project layout | `installation.md`, `structure.md`, `development.md` | [Getting Started](/laravel-go/getting-started-with-laravel-go) |
| Routing & handlers | `routing.md`, `handlers.md`, `middleware.md`, `requests.md` | [Routing & Handlers](/laravel-go/routing-and-handlers-in-laravel-go) |
| Eloquent & relationships | `models.md`, `model-relationships.md`, `migrations.md`, `queries.md` | [Models & Relationships](/laravel-go/models-and-relationships-in-laravel-go) |
| Validation | `validation.md` | [Validation](/laravel-go/validation-in-laravel-go) |
| Auth, Sanctum & policies | `authentication.md`, `api-authentication.md`, `authorization.md` | [Authentication](/laravel-go/authentication-in-laravel-go) |
| Queues, events & scheduler | `queues.md`, `events.md`, `scheduling.md`, `workflows.md` | [Queues & Jobs](/laravel-go/queues-and-jobs-in-laravel-go) |
| Storage, mail, Inertia & deploy | `filesystem.md`, `mail.md`, `inertia.md`, `deployment.md` | [Deploying to Laravel Cloud](/laravel-go/deploying-laravel-go-to-laravel-cloud) |

```mermaid
flowchart LR
    A["1. Installation & Structure"] --> B["2. Routing, Handlers & Validation"]
    B --> C["3. Models, Relations & Migrations"]
    C --> D["4. Auth, Policies & Sessions"]
    D --> E["5. Queues, Events, Scheduler & Workflows"]
    E --> F["6. Storage, Mail, Inertia & Vite"]
    F --> G["7. Testing, Deployment & Upgrade Guide"]
```

## Recommended Reading Order

| Stage | First 5 Docs to Read |
| --- | --- |
| Day 1 (coming from Laravel PHP) | `installation.md`, `structure.md`, `routing.md`, `models.md`, `validation.md` |
| Building your first API/app | `migrations.md`, `model-relationships.md`, `authentication.md`, `queues.md`, `testing.md` |
| Shipping to production | `errors.md`, `logging.md`, `scheduling.md`, `deployment.md`, `upgrade.md` |

> [!TIP]
> The `docs/` directory ships right alongside the `laravel/go-framework` repository. Always cross-check `docs/upgrade.md` when verifying `v0.7.0` method signatures.

## Next Steps

- Read answers to the most common Go questions: [Laravel Go FAQ](/laravel-go/laravel-go-faq)
- Review breaking changes from earlier releases: [Upgrading Laravel Go to 0.3](/laravel-go/upgrading-laravel-go-to-0-3)
