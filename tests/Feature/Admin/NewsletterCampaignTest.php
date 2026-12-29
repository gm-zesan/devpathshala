<?php

declare(strict_types=1);

use App\Jobs\SendNewsletterCampaignJob;
use App\Mail\NewsletterCampaignMail;
use App\Models\NewsletterCampaign;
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

test('admin can view, create draft, send, and delete newsletter campaigns', function (): void {
    Bus::fake();

    $admin = User::factory()->create(['is_admin' => true]);

    NewsletterSubscriber::query()->create([
        'email' => 'active-bn@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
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
            'body_markdown' => 'Read the new guide on queues.',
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

    $this->actingAs($admin)
        ->get("/admin/newsletters/{$campaign->id}/edit")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/newsletters/edit')
            ->where('campaign.subject', 'New Rust Queue Guide'));

    $this->actingAs($admin)
        ->put("/admin/newsletters/{$campaign->id}", [
            'subject' => 'Updated Rust Queue Guide',
            'locale' => 'all',
            'body_markdown' => 'Updated body copy.',
            'action' => 'draft',
        ])
        ->assertRedirect("/admin/newsletters/{$campaign->id}");

    expect($campaign->fresh()->subject)->toBe('Updated Rust Queue Guide');

    $this->actingAs($admin)
        ->post("/admin/newsletters/{$campaign->id}/send")
        ->assertRedirect();

    Bus::assertDispatched(SendNewsletterCampaignJob::class, function (SendNewsletterCampaignJob $job) use ($campaign): bool {
        return $job->campaignId === $campaign->id;
    });

    $this->actingAs($admin)
        ->delete("/admin/newsletters/{$campaign->id}")
        ->assertRedirect();

    $this->assertDatabaseMissing('newsletter_campaigns', ['id' => $campaign->id]);
});

test('send newsletter campaign job delivers only to active matching-locale subscribers', function (): void {
    Mail::fake();

    $bnActive = NewsletterSubscriber::query()->create([
        'email' => 'bn-active@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
    ]);

    NewsletterSubscriber::query()->create([
        'email' => 'bn-unsubscribed@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now()->subDays(2),
        'unsubscribed_at' => now()->subDay(),
    ]);

    NewsletterSubscriber::query()->create([
        'email' => 'en-active@example.com',
        'locale' => 'en',
        'source' => 'footer',
        'subscribed_at' => now(),
    ]);

    $campaign = NewsletterCampaign::query()->create([
        'subject' => 'Bangla Release Notes',
        'locale' => 'bn',
        'body_markdown' => '# Hello\n\nCheck out our new guide.',
        'status' => 'sending',
    ]);

    (new SendNewsletterCampaignJob($campaign->id))->handle();

    Mail::assertSent(NewsletterCampaignMail::class, 1);
    Mail::assertSent(NewsletterCampaignMail::class, function (NewsletterCampaignMail $mail) use ($bnActive): bool {
        return $mail->hasTo($bnActive->email);
    });

    $campaign->refresh();
    expect($campaign->status)->toBe('sent')
        ->and($campaign->recipients_count)->toBe(1)
        ->and($campaign->sent_count)->toBe(1)
        ->and($campaign->sent_at)->not->toBeNull();
});
