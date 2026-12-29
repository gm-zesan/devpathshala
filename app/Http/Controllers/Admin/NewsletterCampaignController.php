<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreNewsletterCampaignRequest;
use App\Jobs\SendNewsletterCampaignJob;
use App\Models\NewsletterCampaign;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class NewsletterCampaignController extends Controller
{
    public function index(): Response
    {
        $campaigns = NewsletterCampaign::query()
            ->latest('id')
            ->paginate(15, [
                'id',
                'subject',
                'locale',
                'status',
                'recipients_count',
                'sent_count',
                'sent_at',
                'created_at',
            ])
            ->onEachSide(1)
            ->through(fn (NewsletterCampaign $campaign): array => [
                'id' => $campaign->id,
                'subject' => $campaign->subject,
                'locale' => $campaign->locale,
                'status' => $campaign->status,
                'recipients_count' => $campaign->recipients_count,
                'sent_count' => $campaign->sent_count,
                'sent_date' => $campaign->sent_at?->toDateString(),
                'created_date' => $campaign->created_at?->toDateString(),
            ]);

        return Inertia::render('admin/newsletters/index', [
            'campaigns' => $campaigns,
            'audience' => [
                'all' => NewsletterSubscriber::query()->active()->count(),
                'bn' => NewsletterSubscriber::query()->active()->where('locale', 'bn')->count(),
                'en' => NewsletterSubscriber::query()->active()->where('locale', 'en')->count(),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/newsletters/create', [
            'audience' => [
                'all' => NewsletterSubscriber::query()->active()->count(),
                'bn' => NewsletterSubscriber::query()->active()->where('locale', 'bn')->count(),
                'en' => NewsletterSubscriber::query()->active()->where('locale', 'en')->count(),
            ],
        ]);
    }

    public function store(StoreNewsletterCampaignRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $sendNow = ($validated['action'] ?? 'draft') === 'send';

        $campaign = NewsletterCampaign::query()->create([
            'subject' => trim((string) $validated['subject']),
            'locale' => (string) $validated['locale'],
            'body_markdown' => (string) $validated['body_markdown'],
            'status' => $sendNow ? 'sending' : 'draft',
            'created_by' => $request->user()?->id,
        ]);

        if ($sendNow) {
            SendNewsletterCampaignJob::dispatch($campaign->id);

            return redirect()
                ->route('admin.newsletters.index')
                ->with('success', 'Newsletter queued for sending.');
        }

        return redirect()
            ->route('admin.newsletters.index')
            ->with('success', 'Newsletter draft saved.');
    }

    public function show(NewsletterCampaign $campaign): Response
    {
        $bodyHtml = Str::markdown($campaign->body_markdown, [
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
        ]);

        return Inertia::render('admin/newsletters/show', [
            'campaign' => [
                'id' => $campaign->id,
                'subject' => $campaign->subject,
                'locale' => $campaign->locale,
                'body_markdown' => $campaign->body_markdown,
                'body_html' => $bodyHtml,
                'status' => $campaign->status,
                'recipients_count' => $campaign->recipients_count,
                'sent_count' => $campaign->sent_count,
                'sent_date' => $campaign->sent_at?->toDateString(),
                'created_date' => $campaign->created_at?->toDateString(),
            ],
            'audience' => [
                'all' => NewsletterSubscriber::query()->active()->count(),
                'bn' => NewsletterSubscriber::query()->active()->where('locale', 'bn')->count(),
                'en' => NewsletterSubscriber::query()->active()->where('locale', 'en')->count(),
            ],
        ]);
    }

    public function edit(NewsletterCampaign $campaign): Response|RedirectResponse
    {
        if ($campaign->status !== 'draft') {
            return redirect()
                ->route('admin.newsletters.show', $campaign)
                ->with('error', 'Only draft campaigns can be edited.');
        }

        return Inertia::render('admin/newsletters/edit', [
            'campaign' => [
                'id' => $campaign->id,
                'subject' => $campaign->subject,
                'locale' => $campaign->locale,
                'body_markdown' => $campaign->body_markdown,
                'status' => $campaign->status,
            ],
            'audience' => [
                'all' => NewsletterSubscriber::query()->active()->count(),
                'bn' => NewsletterSubscriber::query()->active()->where('locale', 'bn')->count(),
                'en' => NewsletterSubscriber::query()->active()->where('locale', 'en')->count(),
            ],
        ]);
    }

    public function update(StoreNewsletterCampaignRequest $request, NewsletterCampaign $campaign): RedirectResponse
    {
        if ($campaign->status !== 'draft') {
            return redirect()
                ->route('admin.newsletters.show', $campaign)
                ->with('error', 'Only draft campaigns can be edited.');
        }

        $validated = $request->validated();
        $sendNow = ($validated['action'] ?? 'draft') === 'send';

        $campaign->update([
            'subject' => trim((string) $validated['subject']),
            'locale' => (string) $validated['locale'],
            'body_markdown' => (string) $validated['body_markdown'],
            'status' => $sendNow ? 'sending' : 'draft',
        ]);

        if ($sendNow) {
            SendNewsletterCampaignJob::dispatch($campaign->id);

            return redirect()
                ->route('admin.newsletters.index')
                ->with('success', 'Newsletter queued for sending.');
        }

        return redirect()
            ->route('admin.newsletters.show', $campaign)
            ->with('success', 'Campaign updated.');
    }

    public function send(NewsletterCampaign $campaign): RedirectResponse
    {
        if ($campaign->status === 'sent') {
            return redirect()
                ->back()
                ->with('error', 'This campaign has already been sent.');
        }

        $campaign->update([
            'status' => 'sending',
        ]);

        SendNewsletterCampaignJob::dispatch($campaign->id);

        return redirect()
            ->back()
            ->with('success', 'Newsletter queued for sending.');
    }

    public function destroy(NewsletterCampaign $campaign): RedirectResponse
    {
        $campaign->delete();

        return redirect()
            ->back()
            ->with('success', 'Campaign removed.');
    }
}
