<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\NewsletterCampaign;
use App\Models\NewsletterSubscriber;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $configuredEmail = trim((string) config('app.admin_email', ''));
        $adminEmail = $configuredEmail !== ''
            ? $configuredEmail
            : (app()->isProduction() ? '' : 'gmzesan7767@gmail.com');

        $admin = null;

        if ($adminEmail !== '') {
            $admin = User::query()->firstOrNew([
                'email' => $adminEmail,
            ]);

            if (! $admin->exists) {
                $configuredPassword = (string) config('app.admin_password', '');
                $password = $configuredPassword !== '' ? $configuredPassword : Str::random(32);

                $admin->name = 'G.M Zesan';
                $admin->username = 'gmzesan';
                $admin->headline = 'Full-Stack Software Engineer';
                $admin->email_verified_at = now();
                $admin->password = Hash::make($password);

                if ($configuredPassword === '') {
                    $this->command?->info('Admin user created with a random password. Run `php artisan devpathshala:make-admin` or reset password before signing in.');
                }
            }

            $admin->is_admin = true;
            $admin->save();
        } else {
            $this->command?->warn('ADMIN_EMAIL is not set. Run `php artisan devpathshala:make-admin {email}` to create an admin.');
        }

        if (app()->isProduction()) {
            return;
        }

        $subscribers = [
            ['email' => 'rahim.dev@example.com', 'locale' => 'bn', 'source' => 'footer', 'days_ago' => 6, 'unsubscribed' => false],
            ['email' => 'karim.rust@example.com', 'locale' => 'bn', 'source' => 'footer', 'days_ago' => 5, 'unsubscribed' => false],
            ['email' => 'nusrat.go@example.com', 'locale' => 'bn', 'source' => 'footer', 'days_ago' => 3, 'unsubscribed' => false],
            ['email' => 'tanvir.php@example.com', 'locale' => 'bn', 'source' => 'footer', 'days_ago' => 2, 'unsubscribed' => true],
            ['email' => 'alex.laravel@example.com', 'locale' => 'en', 'source' => 'footer', 'days_ago' => 4, 'unsubscribed' => false],
            ['email' => 'sarah.backend@example.com', 'locale' => 'en', 'source' => 'footer', 'days_ago' => 1, 'unsubscribed' => false],
        ];

        foreach ($subscribers as $row) {
            NewsletterSubscriber::query()->firstOrCreate(
                ['email' => $row['email']],
                [
                    'locale' => $row['locale'],
                    'source' => $row['source'],
                    'subscribed_at' => now()->subDays($row['days_ago']),
                    'confirmed_at' => now()->subDays($row['days_ago']),
                    'unsubscribed_at' => $row['unsubscribed'] ? now()->subDay() : null,
                ],
            );
        }

        if ($admin !== null) {
            NewsletterCampaign::query()->firstOrCreate(
                ['subject' => 'Laravel Rust Queue ও Validation গাইড প্রকাশিত হয়েছে'],
                [
                    'locale' => 'bn',
                    'body_markdown' => "আসসালামু আলাইকুম,\n\nDevPathshala-তে নতুন **Laravel Rust Queue** এবং **Form Request Validation** গাইড যুক্ত হয়েছে।\n\n- রিয়েল-ওয়ার্ল্ড DeshCourier উদাহরণ\n- PHP বনাম Rust কোড তুলনা\n\nসবগুলো গাইড পড়তে সাইটে ভিজিট করো।",
                    'status' => 'sent',
                    'recipients_count' => 3,
                    'sent_count' => 3,
                    'sent_at' => now()->subDays(2),
                    'created_by' => $admin->id,
                ],
            );

            NewsletterCampaign::query()->firstOrCreate(
                ['subject' => 'Weekly Digest: Laravel Go Routing & Middleware'],
                [
                    'locale' => 'all',
                    'body_markdown' => "Hello developers,\n\nThis week we added new **Laravel Go** guides covering typed routing, middleware pipelines, and benchmark tips.\n\nHappy building!",
                    'status' => 'draft',
                    'recipients_count' => 0,
                    'sent_count' => 0,
                    'sent_at' => null,
                    'created_by' => $admin->id,
                ],
            );
        }
    }
}
