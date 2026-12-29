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
            'status' => ['nullable', 'string', 'in:active,unsubscribed,pending'],
            'q' => ['nullable', 'string', 'max:120'],
        ]);

        $locale = (string) ($validated['locale'] ?? '');
        $status = (string) ($validated['status'] ?? '');
        $q = trim((string) ($validated['q'] ?? ''));

        $query = NewsletterSubscriber::query()
            ->orderByDesc('subscribed_at')
            ->orderByDesc('id');

        if ($locale !== '') {
            $query->where('locale', $locale);
        }

        if ($status === 'active') {
            $query->whereNull('unsubscribed_at')->whereNotNull('confirmed_at');
        } elseif ($status === 'unsubscribed') {
            $query->whereNotNull('unsubscribed_at');
        } elseif ($status === 'pending') {
            $query->whereNull('unsubscribed_at')->whereNull('confirmed_at');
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
            'confirmed_at',
            'unsubscribed_at',
        ])->onEachSide(1)->withQueryString()->through(function (NewsletterSubscriber $subscriber): array {
            $rowStatus = $subscriber->unsubscribed_at !== null
                ? 'unsubscribed'
                : ($subscriber->confirmed_at !== null ? 'active' : 'pending');

            return [
                'id' => $subscriber->id,
                'email' => $subscriber->email,
                'locale' => $subscriber->locale,
                'source' => $subscriber->source,
                'status' => $rowStatus,
                'is_active' => $rowStatus === 'active',
                'subscribed_at' => $subscriber->subscribed_at->toIso8601String(),
                'subscribed_date' => $subscriber->subscribed_at->toDateString(),
            ];
        });

        $totalCount = NewsletterSubscriber::query()->count();
        $activeCount = NewsletterSubscriber::query()->active()->count();
        $unsubscribedCount = NewsletterSubscriber::query()->whereNotNull('unsubscribed_at')->count();
        $bnCount = NewsletterSubscriber::query()->active()->where('locale', 'bn')->count();
        $enCount = NewsletterSubscriber::query()->active()->where('locale', 'en')->count();

        return Inertia::render('admin/subscribers/index', [
            'subscribers' => $subscribers,
            'stats' => [
                'total' => $totalCount,
                'active' => $activeCount,
                'unsubscribed' => $unsubscribedCount,
                'bn' => $bnCount,
                'en' => $enCount,
            ],
            'filters' => [
                'locale' => $locale,
                'status' => $status,
                'q' => $q,
            ],
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $validated = $request->validate([
            'locale' => ['nullable', 'string', 'in:bn,en'],
            'status' => ['nullable', 'string', 'in:active,unsubscribed,pending'],
            'q' => ['nullable', 'string', 'max:120'],
        ]);

        $locale = (string) ($validated['locale'] ?? '');
        $status = (string) ($validated['status'] ?? '');
        $q = trim((string) ($validated['q'] ?? ''));

        $query = NewsletterSubscriber::query()
            ->orderByDesc('subscribed_at')
            ->orderByDesc('id');

        if ($locale !== '') {
            $query->where('locale', $locale);
        }

        if ($status === 'active') {
            $query->whereNull('unsubscribed_at')->whereNotNull('confirmed_at');
        } elseif ($status === 'unsubscribed') {
            $query->whereNotNull('unsubscribed_at');
        } elseif ($status === 'pending') {
            $query->whereNull('unsubscribed_at')->whereNull('confirmed_at');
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
            fputcsv($handle, ['ID', 'Email', 'Locale', 'Source', 'Status', 'Subscribed At', 'Unsubscribed At']);

            $query->chunk(500, function ($rows) use ($handle): void {
                foreach ($rows as $row) {
                    $rowStatus = $row->unsubscribed_at !== null
                        ? 'unsubscribed'
                        : ($row->confirmed_at !== null ? 'active' : 'pending');

                    fputcsv($handle, [
                        $row->id,
                        self::neutralizeCsvCell($row->email),
                        self::neutralizeCsvCell($row->locale),
                        self::neutralizeCsvCell($row->source),
                        $rowStatus,
                        $row->subscribed_at->toIso8601String(),
                        $row->unsubscribed_at?->toIso8601String() ?? '',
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

    private static function neutralizeCsvCell(string $value): string
    {
        if ($value !== '' && in_array($value[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'".$value;
        }

        return $value;
    }
}
