<?php

declare(strict_types=1);

use App\Jobs\SendNewsletterCampaignJob;
use App\Jobs\SendNewsletterChunkJob;
use App\Mail\NewsletterCampaignMail;
use App\Models\NewsletterCampaign;
use App\Models\NewsletterCampaignDelivery;
use App\Models\NewsletterSubscriber;
use App\Models\User;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

test('guests and non-admin users cannot access admin newsletters', function (): void {
    $this->get('/admin/newsletters')->assertRedirect('/login');

    $user = User::factory()->create(['is_admin' => false]);
    $this->actingAs($user)
        ->get('/admin/newsletters')
        ->assertForbidden();
});

test('admin can view, create draft, edit, send test, dispatch, and delete newsletter campaigns', function (): void {
    Bus::fake();
    Mail::fake();

    $admin = User::factory()->create(['is_admin' => true, 'email' => 'admin@devpathshala.com']);

    NewsletterSubscriber::query()->create([
        'email' => 'active-bn@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
        'confirmed_at' => now(),
    ]);

    // Unconfirmed subscriber should not be counted in active audience
    NewsletterSubscriber::query()->create([
        'email' => 'pending-bn@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
        'confirmed_at' => null,
    ]);

    $this->actingAs($admin)
        ->get('/admin/newsletters')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/newsletters/index')
            ->where('audience.all', 1)
            ->where('audience.bn', 1)
            ->where('audience.en', 0));

    $this->actingAs($admin)
        ->post('/admin/newsletters', [
            'subject' => 'New Rust Queue Guide',
            'locale' => 'bn',
            'body_markdown' => 'Read [the guide](/laravel-rust/queues-and-jobs-in-laravel-rust).',
            'action' => 'draft',
        ])
        ->assertRedirect('/admin/newsletters');

    $campaign = NewsletterCampaign::query()->first();
    expect($campaign)->not->toBeNull()
        ->and($campaign->status)->toBe('draft');

    $this->actingAs($admin)
        ->get("/admin/newsletters/{$campaign->id}")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/newsletters/show')
            ->where('campaign.subject', 'New Rust Queue Guide'));

    // Send test email without changing campaign status
    $this->actingAs($admin)
        ->post("/admin/newsletters/{$campaign->id}/test", ['email' => 'qa@devpathshala.com'])
        ->assertRedirect();

    Mail::assertSent(NewsletterCampaignMail::class, function (NewsletterCampaignMail $mail): bool {
        return $mail->hasTo('qa@devpathshala.com');
    });
    expect($campaign->fresh()->status)->toBe('draft');

    // Double-send guard: first send transitions draft -> sending; second send is blocked
    $this->actingAs($admin)
        ->post("/admin/newsletters/{$campaign->id}/send")
        ->assertRedirect();

    expect($campaign->fresh()->status)->toBe('sending');

    $this->actingAs($admin)
        ->post("/admin/newsletters/{$campaign->id}/send")
        ->assertRedirect()
        ->assertSessionHas('error');

    Bus::assertDispatchedTimes(SendNewsletterCampaignJob::class, 1);

    // Deleting while sending is blocked
    $this->actingAs($admin)
        ->delete("/admin/newsletters/{$campaign->id}")
        ->assertRedirect()
        ->assertSessionHas('error');

    $this->assertDatabaseHas('newsletter_campaigns', ['id' => $campaign->id]);

    // Mark sent then delete cleanly
    $campaign->update(['status' => 'sent']);
    $this->actingAs($admin)
        ->delete("/admin/newsletters/{$campaign->id}")
        ->assertRedirect('/admin/newsletters');

    $this->assertDatabaseMissing('newsletter_campaigns', ['id' => $campaign->id]);
});

test('chunked campaign dispatcher snapshots only confirmed active matching-locale subscribers and chunks are idempotent', function (): void {
    Mail::fake();

    $bnActive = NewsletterSubscriber::query()->create([
        'email' => 'bn-active@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
        'confirmed_at' => now(),
    ]);

    NewsletterSubscriber::query()->create([
        'email' => 'bn-unconfirmed@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
        'confirmed_at' => null,
    ]);

    NewsletterSubscriber::query()->create([
        'email' => 'bn-unsubscribed@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now()->subDays(2),
        'confirmed_at' => now()->subDays(2),
        'unsubscribed_at' => now()->subDay(),
    ]);

    NewsletterSubscriber::query()->create([
        'email' => 'en-active@example.com',
        'locale' => 'en',
        'source' => 'footer',
        'subscribed_at' => now(),
        'confirmed_at' => now(),
    ]);

    $campaign = NewsletterCampaign::query()->create([
        'subject' => 'Bangla Release Notes',
        'locale' => 'bn',
        'body_markdown' => "# Hello\n\nCheck [this guide](/laravel-rust/routing-for-laravel-developers).",
        'status' => 'sending',
    ]);

    (new SendNewsletterCampaignJob($campaign->id))->handle();

    expect(NewsletterCampaignDelivery::query()->where('campaign_id', $campaign->id)->count())->toBe(1);

    Mail::assertSent(NewsletterCampaignMail::class, 1);
    Mail::assertSent(NewsletterCampaignMail::class, function (NewsletterCampaignMail $mail) use ($bnActive): bool {
        $rendered = $mail->render();
        $headers = $mail->headers()->text;

        return $mail->hasTo($bnActive->email)
            && isset($headers['List-Unsubscribe'], $headers['List-Unsubscribe-Post'])
            && ! str_contains($rendered, 'href="/laravel-rust/');
    });

    // Re-running chunk job is idempotent (no duplicate send)
    $deliveryIds = NewsletterCampaignDelivery::query()
        ->where('campaign_id', $campaign->id)
        ->pluck('id')
        ->all();

    (new SendNewsletterChunkJob($campaign->id, $deliveryIds))->handle();
    Mail::assertSent(NewsletterCampaignMail::class, 1);

    $campaign->refresh();
    expect($campaign->status)->toBe('sent')
        ->and($campaign->recipients_count)->toBe(1)
        ->and($campaign->sent_count)->toBe(1)
        ->and($campaign->failed_count)->toBe(0);
});

test('newsletter:retry-failed re-queues failed deliveries', function (): void {
    Bus::fake();

    $subscriber = NewsletterSubscriber::query()->create([
        'email' => 'retry@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
        'confirmed_at' => now(),
    ]);

    $campaign = NewsletterCampaign::query()->create([
        'subject' => 'Retry Test',
        'locale' => 'bn',
        'body_markdown' => 'Hello',
        'status' => 'sent_with_errors',
        'recipients_count' => 1,
        'sent_count' => 0,
        'failed_count' => 1,
    ]);

    $delivery = NewsletterCampaignDelivery::query()->create([
        'campaign_id' => $campaign->id,
        'subscriber_id' => $subscriber->id,
        'status' => 'failed',
        'error' => 'SMTP timeout',
    ]);

    $this->artisan("newsletter:retry-failed {$campaign->id}")
        ->assertSuccessful();

    expect($delivery->fresh()->status)->toBe('pending')
        ->and($campaign->fresh()->status)->toBe('sending');

    Bus::assertDispatched(SendNewsletterCampaignJob::class, 1);
});
