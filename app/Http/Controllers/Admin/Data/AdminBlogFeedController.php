<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin\Data;

use App\Actions\Data\ImportBlogFeedsAction;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTrigger;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreBlogFeedRequest;
use App\Http\Requests\Admin\UpdateBlogFeedRequest;
use App\Models\BlogFeed;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class AdminBlogFeedController extends Controller
{
    public function index(): InertiaResponse
    {
        $feeds = BlogFeed::query()->orderBy('id')->get()->map(fn (BlogFeed $feed) => [
            'id' => $feed->id,
            'name' => $feed->name,
            'platform' => $feed->platform,
            'feed_url' => $feed->feed_url,
            'locale' => $feed->locale,
            'auto_publish' => $feed->auto_publish,
            'is_active' => $feed->is_active,
            'last_fetched_at' => $feed->last_fetched_at?->utc()->toIso8601String(),
            'last_status' => $feed->last_status,
            'last_error' => $feed->last_error,
        ])->all();

        return Inertia::render('admin/data/blog-feeds', [
            'feeds' => $feeds,
        ]);
    }

    public function store(StoreBlogFeedRequest $request): RedirectResponse
    {
        $data = $request->validated();
        BlogFeed::query()->create([
            'name' => $data['name'],
            'platform' => $data['platform'],
            'feed_url' => $data['feed_url'],
            'locale' => $data['locale'],
            'auto_publish' => (bool) ($data['auto_publish'] ?? false),
            'is_active' => (bool) ($data['is_active'] ?? true),
        ]);

        return back()->with('success', 'Blog feed added.');
    }

    public function update(UpdateBlogFeedRequest $request, BlogFeed $blogFeed): RedirectResponse
    {
        $data = $request->validated();
        $blogFeed->update([
            'name' => $data['name'],
            'platform' => $data['platform'],
            'feed_url' => $data['feed_url'],
            'locale' => $data['locale'],
            'auto_publish' => (bool) ($data['auto_publish'] ?? false),
            'is_active' => (bool) ($data['is_active'] ?? true),
        ]);

        return back()->with('success', 'Blog feed updated.');
    }

    public function fetchNow(Request $request, ImportBlogFeedsAction $action): RedirectResponse
    {
        $result = $action->execute(RefreshTrigger::Admin, $request->user()?->id);

        if ($result->status === RefreshStatus::Failed) {
            return back()->with('error', $result->message ?? 'Feed fetch failed.');
        }

        return back()->with('success', $result->message ?? 'Feeds checked.');
    }

    public function fetchOne(Request $request, BlogFeed $blogFeed, ImportBlogFeedsAction $action): RedirectResponse
    {
        $result = $action->execute(RefreshTrigger::Admin, $request->user()?->id, $blogFeed);

        if ($result->status === RefreshStatus::Failed) {
            return back()->with('error', $result->message ?? 'Feed fetch failed.');
        }

        return back()->with('success', $result->message ?? "Fetched {$blogFeed->name}.");
    }

    public function destroy(BlogFeed $blogFeed): RedirectResponse
    {
        $blogFeed->delete();

        return back()->with('success', 'Blog feed deleted.');
    }
}
