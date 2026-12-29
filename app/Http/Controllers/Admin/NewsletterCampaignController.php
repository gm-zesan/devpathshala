<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreNewsletterCampaignRequest;
use App\Jobs\SendNewsletterCampaignJob;
use App\Mail\NewsletterCampaignMail;
use App\Models\NewsletterCampaign;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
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
                'failed_count',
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
                'failed_count' => $campaign->failed_count,
                'sent_date' => $campaign->sent_at?->toDateString(),
                'created_date' => $campaign->created_at?->toDateString(),
            ]);

        return Inertia::render('admin/newsletters/index', [
            'campaigns' => $campaigns,
            'audience' => $this->audienceCounts(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/newsletters/create', [
            'audience' => $this->audienceCounts(),
        ]);
    }

    public function store(StoreNewsletterCampaignRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $sendNow = ($validated['action'] ?? 'draft') === 'send';

        $campaign = DB::transaction(function () use ($validated, $sendNow, $request): NewsletterCampaign {
            return NewsletterCampaign::query()->create([
                'subject' => trim((string) $validated['subject']),
                'locale' => (string) $validated['locale'],
                'body_markdown' => (string) $validated['body_markdown'],
                'status' => $sendNow ? 'sending' : 'draft',
                'created_by' => $request->user()?->id,
            ]);
        });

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

    public function show(Request $request, NewsletterCampaign $campaign): Response
    {
        $previewLocale = $request->query('preview_locale') === 'en' ? 'en' : 'bn';
        $previewSubscriber = new NewsletterSubscriber([
            'email' => $request->user()?->email ?? 'preview@devpathshala.com',
            'locale' => $previewLocale,
            'unsubscribe_token' => 'previewtoken000000000000000000000000000000000000',
        ]);

        $renderedHtml = (new NewsletterCampaignMail($campaign, $previewSubscriber))->render();
        $rawHtml = Str::markdown($campaign->body_markdown, [
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
        ]);
        $bodyHtml = NewsletterCampaignMail::absolutizeLinks($rawHtml);

        $pendingCount = $campaign->deliveries()->where('status', 'pending')->count();

        return Inertia::render('admin/newsletters/show', [
            'campaign' => [
                'id' => $campaign->id,
                'subject' => $campaign->subject,
                'locale' => $campaign->locale,
                'body_markdown' => $campaign->body_markdown,
                'body_html' => $bodyHtml,
                'rendered_email_html' => $renderedHtml,
                'preview_locale' => $previewLocale,
                'status' => $campaign->status,
                'recipients_count' => $campaign->recipients_count,
                'sent_count' => $campaign->sent_count,
                'failed_count' => $campaign->failed_count,
                'pending_count' => $pendingCount,
                'sent_date' => $campaign->sent_at?->toDateString(),
                'created_date' => $campaign->created_at?->toDateString(),
            ],
            'audience' => $this->audienceCounts(),
        ]);
    }

    public function edit(NewsletterCampaign $campaign): Response|RedirectResponse
    {
        if (! in_array($campaign->status, ['draft', 'failed'], true)) {
            return redirect()
                ->route('admin.newsletters.show', $campaign)
                ->with('error', 'Only draft or failed campaigns can be edited.');
        }

        return Inertia::render('admin/newsletters/edit', [
            'campaign' => [
                'id' => $campaign->id,
                'subject' => $campaign->subject,
                'locale' => $campaign->locale,
                'body_markdown' => $campaign->body_markdown,
                'status' => $campaign->status,
            ],
            'audience' => $this->audienceCounts(),
        ]);
    }

    public function update(StoreNewsletterCampaignRequest $request, NewsletterCampaign $campaign): RedirectResponse
    {
        $validated = $request->validated();
        $sendNow = ($validated['action'] ?? 'draft') === 'send';

        $allowed = DB::transaction(function () use ($campaign, $validated, $sendNow): bool {
            $locked = NewsletterCampaign::query()
                ->where('id', $campaign->id)
                ->lockForUpdate()
                ->first();

            if ($locked === null || ! in_array($locked->status, ['draft', 'failed'], true)) {
                return false;
            }

            $locked->update([
                'subject' => trim((string) $validated['subject']),
                'locale' => (string) $validated['locale'],
                'body_markdown' => (string) $validated['body_markdown'],
                'status' => $sendNow ? 'sending' : 'draft',
            ]);

            return true;
        });

        if (! $allowed) {
            return redirect()
                ->route('admin.newsletters.show', $campaign)
                ->with('error', 'This campaign can no longer be edited or re-sent.');
        }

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
        $transitioned = DB::transaction(function () use ($campaign): bool {
            $locked = NewsletterCampaign::query()
                ->where('id', $campaign->id)
                ->lockForUpdate()
                ->first();

            if ($locked === null || ! in_array($locked->status, ['draft', 'failed'], true)) {
                return false;
            }

            $locked->update([
                'status' => 'sending',
            ]);

            return true;
        });

        if (! $transitioned) {
            return redirect()
                ->back()
                ->with('error', 'This campaign is already sending or has already been sent.');
        }

        SendNewsletterCampaignJob::dispatch($campaign->id);

        return redirect()
            ->back()
            ->with('success', 'Newsletter queued for sending.');
    }

    public function sendTest(Request $request, NewsletterCampaign $campaign): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['nullable', 'string', 'email', 'max:255'],
        ]);

        $targetEmail = trim((string) ($validated['email'] ?? ''));
        if ($targetEmail === '') {
            $targetEmail = (string) ($request->user()?->email ?? '');
        }

        if ($targetEmail === '') {
            return redirect()
                ->back()
                ->with('error', 'No valid test email address available.');
        }

        $testSubscriber = new NewsletterSubscriber([
            'email' => $targetEmail,
            'locale' => $campaign->locale === 'en' ? 'en' : 'bn',
            'unsubscribe_token' => 'testpreviewtoken000000000000000000000000000000',
        ]);

        Mail::to($targetEmail)->send(new NewsletterCampaignMail($campaign, $testSubscriber));

        return redirect()
            ->back()
            ->with('success', "Test email sent to {$targetEmail}.");
    }

    public function destroy(NewsletterCampaign $campaign): RedirectResponse
    {
        if ($campaign->status === 'sending') {
            return redirect()
                ->back()
                ->with('error', 'Cannot delete a campaign while it is sending.');
        }

        $campaign->delete();

        return redirect()
            ->route('admin.newsletters.index')
            ->with('success', 'Campaign removed.');
    }

    /**
     * @return array{all: int, bn: int, en: int}
     */
    private function audienceCounts(): array
    {
        return [
            'all' => NewsletterSubscriber::query()->active()->count(),
            'bn' => NewsletterSubscriber::query()->active()->where('locale', 'bn')->count(),
            'en' => NewsletterSubscriber::query()->active()->where('locale', 'en')->count(),
        ];
    }
}
