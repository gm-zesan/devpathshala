<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SubscriberController extends Controller
{
    public function index(Request $request): Response
    {
        $validated = $request->validate([
            'locale' => ['nullable', 'string', 'in:bn,en'],
            'q' => ['nullable', 'string', 'max:120'],
        ]);

        $locale = (string) ($validated['locale'] ?? '');
        $q = trim((string) ($validated['q'] ?? ''));

        $query = NewsletterSubscriber::query()
            ->orderByDesc('subscribed_at')
            ->orderByDesc('id');

        if ($locale !== '') {
            $query->where('locale', $locale);
        }

        if ($q !== '') {
            $like = "%{$q}%";
            $query->where('email', 'like', $like);
        }

        $subscribers = $query->paginate(25, [
            'id',
            'email',
            'locale',
            'source',
            'subscribed_at',
            'unsubscribed_at',
        ])->onEachSide(1)->withQueryString()->through(fn (NewsletterSubscriber $subscriber): array => [
            'id' => $subscriber->id,
            'email' => $subscriber->email,
            'locale' => $subscriber->locale,
            'source' => $subscriber->source,
            'is_active' => $subscriber->unsubscribed_at === null,
            'subscribed_at' => $subscriber->subscribed_at->toIso8601String(),
            'subscribed_date' => $subscriber->subscribed_at->toDateString(),
        ]);

        $totalCount = NewsletterSubscriber::query()->count();
        $bnCount = NewsletterSubscriber::query()->where('locale', 'bn')->count();
        $enCount = NewsletterSubscriber::query()->where('locale', 'en')->count();

        return Inertia::render('admin/subscribers/index', [
            'subscribers' => $subscribers,
            'stats' => [
                'total' => $totalCount,
                'bn' => $bnCount,
                'en' => $enCount,
            ],
            'filters' => [
                'locale' => $locale,
                'q' => $q,
            ],
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $validated = $request->validate([
            'locale' => ['nullable', 'string', 'in:bn,en'],
            'q' => ['nullable', 'string', 'max:120'],
        ]);

        $locale = (string) ($validated['locale'] ?? '');
        $q = trim((string) ($validated['q'] ?? ''));

        $query = NewsletterSubscriber::query()
            ->orderByDesc('subscribed_at')
            ->orderByDesc('id');

        if ($locale !== '') {
            $query->where('locale', $locale);
        }

        if ($q !== '') {
            $query->where('email', 'like', "%{$q}%");
        }

        $filename = 'newsletter-subscribers-'.now()->toDateString().'.csv';

        return response()->streamDownload(function () use ($query): void {
            $handle = fopen('php://output', 'wb');
            if ($handle === false) {
                return;
            }

            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['ID', 'Email', 'Locale', 'Source', 'Subscribed At']);

            $query->chunk(500, function ($rows) use ($handle): void {
                foreach ($rows as $row) {
                    fputcsv($handle, [
                        $row->id,
                        $row->email,
                        $row->locale,
                        $row->source,
                        $row->subscribed_at->toIso8601String(),
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function destroy(NewsletterSubscriber $subscriber): RedirectResponse
    {
        $subscriber->delete();

        return redirect()
            ->back()
            ->with('success', 'Subscriber removed.');
    }

    public function bulkDestroy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['required', 'integer', 'exists:newsletter_subscribers,id'],
        ]);

        $count = NewsletterSubscriber::query()
            ->whereIn('id', $validated['ids'])
            ->delete();

        return redirect()
            ->back()
            ->with('success', "{$count} subscribers removed.");
    }
}
