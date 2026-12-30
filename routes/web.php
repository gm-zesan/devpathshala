<?php

declare(strict_types=1);

use App\Http\Controllers\Admin\ArticleController as AdminArticleController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\Data\AdminBenchmarkController;
use App\Http\Controllers\Admin\Data\AdminBlogController;
use App\Http\Controllers\Admin\Data\AdminReleaseController;
use App\Http\Controllers\Admin\Data\AdminResourceController;
use App\Http\Controllers\Admin\Data\DataOverviewController;
use App\Http\Controllers\Admin\ModuleController as AdminModuleController;
use App\Http\Controllers\Admin\NewsletterCampaignController as AdminNewsletterCampaignController;
use App\Http\Controllers\Admin\QuickTipController as AdminQuickTipController;
use App\Http\Controllers\Admin\SubscriberController as AdminSubscriberController;
use App\Http\Controllers\Admin\SyncController as AdminSyncController;
use App\Http\Controllers\Admin\TrackController as AdminTrackController;
use App\Http\Controllers\ArticleController;
use App\Http\Controllers\Data\BenchmarkController;
use App\Http\Controllers\Data\BlogController;
use App\Http\Controllers\Data\ReleaseController;
use App\Http\Controllers\Data\ResourceController;
use App\Http\Controllers\Data\StatsController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\NewsletterConfirmController;
use App\Http\Controllers\NewsletterController;
use App\Http\Controllers\NewsletterUnsubscribeController;
use App\Http\Controllers\QuickTipController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\SitemapController;
use App\Http\Controllers\TrackController;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Laravel\Fortify\Http\Controllers\PasswordResetLinkController;

Route::get('/sitemap.xml', SitemapController::class)->name('sitemap');
Route::get('/robots.txt', function (): Response {
    $sitemapUrl = url('/sitemap.xml');
    $content = implode("\n", [
        'User-agent: *',
        'Disallow: /admin',
        '',
        "Sitemap: {$sitemapUrl}",
    ])."\n";

    return response($content, 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
})->name('robots');

// Bangla (default) public routes
Route::get('/', HomeController::class)->name('home');
Route::get('/tracks/{track}', TrackController::class)
    ->whereIn('track', ['laravel-rust', 'laravel-go', 'shared'])
    ->name('tracks.show');
Route::get('/tips', [QuickTipController::class, 'index'])->name('tips.index');
Route::get('/tips/{article}', [QuickTipController::class, 'show'])->name('tips.show');
Route::get('/benchmarks', [BenchmarkController::class, 'index'])->name('benchmarks.index');
Route::get('/benchmarks/export.csv', [BenchmarkController::class, 'exportCsv'])->name('benchmarks.export.csv');
Route::get('/benchmarks/export.json', [BenchmarkController::class, 'exportJson'])->name('benchmarks.export.json');
Route::get('/stats', StatsController::class)->name('stats.index');
Route::get('/releases', ReleaseController::class)->name('releases.index');
Route::get('/blog', [BlogController::class, 'index'])->name('blog.index');
Route::get('/blog/rss.xml', [BlogController::class, 'rss'])->name('blog.rss');
Route::get('/blog/{slug}', [BlogController::class, 'show'])->name('blog.show');
Route::redirect('/news', '/blog?type=news', 301)->name('news.index');
Route::get('/resources', ResourceController::class)->name('resources.index');
Route::get('/search', [SearchController::class, 'index'])
    ->middleware('throttle:60,1')
    ->name('search');
Route::get('/search/suggest', [SearchController::class, 'suggest'])
    ->middleware('throttle:60,1')
    ->name('search.suggest');
Route::post('/subscribe', NewsletterController::class)
    ->middleware('throttle:newsletter-subscribe')
    ->name('newsletter.subscribe');
Route::get('/newsletter/confirm/{subscriber}', NewsletterConfirmController::class)
    ->middleware(['signed', 'throttle:30,1'])
    ->name('newsletter.confirm');
Route::get('/unsubscribe/{token}', [NewsletterUnsubscribeController::class, 'show'])
    ->middleware('throttle:30,1')
    ->where('token', '[A-Za-z0-9]+')
    ->name('newsletter.unsubscribe');
Route::post('/unsubscribe/{token}', [NewsletterUnsubscribeController::class, 'destroy'])
    ->middleware('throttle:30,1')
    ->where('token', '[A-Za-z0-9]+')
    ->name('newsletter.unsubscribe.confirm');

// English public routes under /en
Route::prefix('en')->name('en.')->group(function (): void {
    Route::get('/', HomeController::class)->name('home');
    Route::get('/tracks/{track}', TrackController::class)
        ->whereIn('track', ['laravel-rust', 'laravel-go', 'shared'])
        ->name('tracks.show');
    Route::get('/tips', [QuickTipController::class, 'index'])->name('tips.index');
    Route::get('/tips/{article}', [QuickTipController::class, 'show'])->name('tips.show');
    Route::get('/benchmarks', [BenchmarkController::class, 'index'])->name('benchmarks.index');
    Route::get('/benchmarks/export.csv', [BenchmarkController::class, 'exportCsv'])->name('benchmarks.export.csv');
    Route::get('/benchmarks/export.json', [BenchmarkController::class, 'exportJson'])->name('benchmarks.export.json');
    Route::get('/stats', StatsController::class)->name('stats.index');
    Route::get('/releases', ReleaseController::class)->name('releases.index');
    Route::get('/blog', [BlogController::class, 'index'])->name('blog.index');
    Route::get('/blog/rss.xml', [BlogController::class, 'rss'])->name('blog.rss');
    Route::get('/blog/{slug}', [BlogController::class, 'show'])->name('blog.show');
    Route::redirect('/news', '/en/blog?type=news', 301)->name('news.index');
    Route::get('/resources', ResourceController::class)->name('resources.index');
    Route::get('/search', [SearchController::class, 'index'])
        ->middleware('throttle:60,1')
        ->name('search');
    Route::get('/search/suggest', [SearchController::class, 'suggest'])
        ->middleware('throttle:60,1')
        ->name('search.suggest');
    Route::post('/subscribe', NewsletterController::class)
        ->middleware('throttle:newsletter-subscribe')
        ->name('newsletter.subscribe');
    Route::get('/newsletter/confirm/{subscriber}', NewsletterConfirmController::class)
        ->middleware(['signed', 'throttle:30,1'])
        ->name('newsletter.confirm');
    Route::get('/unsubscribe/{token}', [NewsletterUnsubscribeController::class, 'show'])
        ->middleware('throttle:30,1')
        ->where('token', '[A-Za-z0-9]+')
        ->name('newsletter.unsubscribe');
    Route::post('/unsubscribe/{token}', [NewsletterUnsubscribeController::class, 'destroy'])
        ->middleware('throttle:30,1')
        ->where('token', '[A-Za-z0-9]+')
        ->name('newsletter.unsubscribe.confirm');
    Route::get('/{track}/{article}', ArticleController::class)
        ->whereIn('track', ['laravel-rust', 'laravel-go', 'shared'])
        ->name('articles.show');
});

// Rate limit password reset link requests
Route::post('/forgot-password', [PasswordResetLinkController::class, 'store'])
    ->middleware(['guest:'.config('fortify.guard'), 'throttle:6,1'])
    ->name('password.email');

// Admin Panel (untouched)
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function (): void {
    Route::get('/', AdminDashboardController::class)->name('dashboard');
    Route::get('/articles', [AdminArticleController::class, 'index'])->name('articles.index');
    Route::get('/guides/create', [AdminArticleController::class, 'create'])->name('guides.create');
    Route::post('/guides', [AdminArticleController::class, 'store'])->name('guides.store');
    Route::post('/articles/bulk', [AdminArticleController::class, 'bulk'])->name('articles.bulk');
    Route::get('/articles/{article}', [AdminArticleController::class, 'show'])->name('articles.show');
    Route::get('/articles/{article}/edit', [AdminArticleController::class, 'edit'])->name('articles.edit');
    Route::put('/articles/{article}', [AdminArticleController::class, 'update'])->name('articles.update');
    Route::post('/articles/{article}/markdown', [AdminArticleController::class, 'saveMarkdown'])->name('articles.markdown');
    Route::patch('/articles/{article}/status', [AdminArticleController::class, 'updateStatus'])->name('articles.status');

    Route::get('/quick-tips', AdminQuickTipController::class)->name('quick-tips.index');
    Route::get('/subscribers', [AdminSubscriberController::class, 'index'])->name('subscribers.index');
    Route::get('/subscribers/export', [AdminSubscriberController::class, 'export'])->name('subscribers.export');
    Route::post('/subscribers/bulk-delete', [AdminSubscriberController::class, 'bulkDestroy'])->name('subscribers.bulk-delete');
    Route::delete('/subscribers/{subscriber}', [AdminSubscriberController::class, 'destroy'])->name('subscribers.destroy');

    Route::get('/newsletters', [AdminNewsletterCampaignController::class, 'index'])->name('newsletters.index');
    Route::get('/newsletters/create', [AdminNewsletterCampaignController::class, 'create'])->name('newsletters.create');
    Route::post('/newsletters', [AdminNewsletterCampaignController::class, 'store'])->name('newsletters.store');
    Route::get('/newsletters/{campaign}', [AdminNewsletterCampaignController::class, 'show'])->name('newsletters.show');
    Route::get('/newsletters/{campaign}/edit', [AdminNewsletterCampaignController::class, 'edit'])->name('newsletters.edit');
    Route::put('/newsletters/{campaign}', [AdminNewsletterCampaignController::class, 'update'])->name('newsletters.update');
    Route::post('/newsletters/{campaign}/send', [AdminNewsletterCampaignController::class, 'send'])->name('newsletters.send');
    Route::post('/newsletters/{campaign}/test', [AdminNewsletterCampaignController::class, 'sendTest'])->name('newsletters.test');
    Route::delete('/newsletters/{campaign}', [AdminNewsletterCampaignController::class, 'destroy'])->name('newsletters.destroy');
    Route::get('/tracks', AdminTrackController::class)->name('tracks.index');
    Route::patch('/tracks/{track}/visibility', [AdminTrackController::class, 'toggleVisibility'])->name('tracks.visibility');
    Route::patch('/modules/reorder', [AdminModuleController::class, 'reorder'])->name('modules.reorder');
    Route::patch('/lessons/reorder', [AdminModuleController::class, 'reorderLessons'])->name('lessons.reorder');

    Route::get('/sync', [AdminSyncController::class, 'index'])->name('sync.index');
    Route::post('/sync', [AdminSyncController::class, 'store'])
        ->middleware('throttle:6,1')
        ->name('sync.store');
    Route::get('/sync/{syncRun}', [AdminSyncController::class, 'show'])->name('sync.show');

    // Data pages & Blog admin
    Route::post('/data/refresh/{target}', [DataOverviewController::class, 'refresh'])
        ->whereIn('target', ['stats', 'releases', 'news', 'links', 'feeds'])
        ->middleware('throttle:6,1')
        ->name('data.refresh');

    Route::get('/blog', [AdminBlogController::class, 'index'])->name('data.blog.index');
    Route::get('/blog/create', [AdminBlogController::class, 'create'])->name('data.blog.create');
    Route::post('/blog', [AdminBlogController::class, 'store'])->name('data.blog.store');
    Route::post('/blog/bulk', [AdminBlogController::class, 'bulk'])->name('data.blog.bulk');
    Route::post('/blog/upload-image', [AdminBlogController::class, 'uploadImage'])->name('data.blog.upload-image');
    Route::get('/blog/{newsItem}/edit', [AdminBlogController::class, 'edit'])->name('data.blog.edit');
    Route::put('/blog/{newsItem}', [AdminBlogController::class, 'update'])->name('data.blog.update');
    Route::patch('/blog/{newsItem}/publish', [AdminBlogController::class, 'togglePublish'])->name('data.blog.publish');
    Route::delete('/blog/{newsItem}', [AdminBlogController::class, 'destroy'])->name('data.blog.destroy');

    Route::get('/resources', [AdminResourceController::class, 'index'])->name('data.resources.index');
    Route::post('/resources', [AdminResourceController::class, 'store'])->name('data.resources.store');
    Route::put('/resources/{resource}', [AdminResourceController::class, 'update'])->name('data.resources.update');
    Route::patch('/resources/{resource}/publish', [AdminResourceController::class, 'togglePublish'])->name('data.resources.publish');
    Route::delete('/resources/{resource}', [AdminResourceController::class, 'destroy'])->name('data.resources.destroy');

    Route::get('/benchmarks', [AdminBenchmarkController::class, 'index'])->name('data.benchmarks.index');
    Route::patch('/benchmarks/datasets/{dataset}/toggle', [AdminBenchmarkController::class, 'toggleDataset'])->name('data.benchmarks.datasets.toggle');
    Route::patch('/benchmarks/tests/{test}/toggle', [AdminBenchmarkController::class, 'toggleTest'])->name('data.benchmarks.tests.toggle');

    Route::get('/releases', [AdminReleaseController::class, 'index'])->name('data.releases.index');
    Route::put('/releases/{release}', [AdminReleaseController::class, 'update'])->name('data.releases.update');
});

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::get('dashboard', function (Request $request): RedirectResponse|InertiaResponse {
        if ($request->user()?->isAdmin()) {
            return redirect()->route('admin.dashboard');
        }

        return Inertia::render('dashboard');
    })->name('dashboard');
});

require __DIR__.'/settings.php';

// Bangla article catch-all route
Route::get('/{track}/{article}', ArticleController::class)
    ->whereIn('track', ['laravel-rust', 'laravel-go', 'shared'])
    ->name('articles.show');
