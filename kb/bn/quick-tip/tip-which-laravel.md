---
id: "tip-which-laravel"
slug: "tip-which-laravel"
locale: "bn"
translation_key: "tip-which-laravel"
title_bn: "কোন laravel বাইনারি চলছে তা আগে যাচাই করো"
title_en: "Check which laravel binary you are running"
summary_bn: "Laravel Herd বা Composer ইনস্টলারের সাথে নতুন Laravel CLI-এর PATH কনফ্লিক্ট ১ কমান্ডে ধরার ও ঠিক করার উপায়।"
content_type: "quick-tip"
track: "laravel-rust"
category: "cli"
tags: ["cli","installation","path","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Installation (Resolving PATH conflicts)"
    url: "https://laravel.com/rust/docs/installation"
    kind: "official-docs"
---

# কোন laravel বাইনারি চলছে তা আগে যাচাই করো

**সমস্যা:** `laravel new desh-courier --rust` চালালে `--rust` অপশন চেনে না বা পুরনো PHP ইনস্টলার চালু হয়।

```bash
laravel --version
# সঠিক আউটপুট অবশ্যই "Laravel CLI ..." দিয়ে শুরু হবে

# macOS / Linux-এ সব বাইনারি দেখতে:
which -a laravel

# Windows PowerShell-এ:
Get-Command laravel -All
```

**কেন এটি কাজ করে:** Laravel Herd এবং পুরনো Composer `laravel/installer` দুটোই `laravel` নামে বাইনারি ইনস্টল করে। নতুন Laravel CLI থাকে `~/.laravel/bin` ফোল্ডারে, তাই তোমার শেল প্রোফাইলে (`~/.zshrc` বা `~/.bashrc`) `~/.laravel/bin`-কে PATH-এ সবার আগে রাখতে হয়।

> [!WARNING]
> PATH আপডেট করার পর অবশ্যই নতুন টার্মিনাল উইন্ডো খুলে `laravel --version` আবার চেক করো। পুরনো Composer ইনস্টলার দরকার না থাকলে `composer global remove laravel/installer` দিয়ে সরিয়ে দাও।

**অফিশিয়াল ডক্স:** [Installation - Resolving PATH conflicts](https://laravel.com/rust/docs/installation)
