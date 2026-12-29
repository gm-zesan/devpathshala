<?php

declare(strict_types=1);

use App\Http\Controllers\Admin\ArticleController as AdminArticleController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\ModuleController as AdminModuleController;
use App\Http\Controllers\Admin\NewsletterCampaignController as AdminNewsletterCampaignController;
use App\Http\Controllers\Admin\PreviewController as AdminPreviewController;
use App\Http\Controllers\Admin\QuickTipController as AdminQuickTipController;
use App\Http\Controllers\Admin\SearchHealthController as AdminSearchHealthController;
use App\Http\Controllers\Admin\SubscriberController as AdminSubscriberController;
use App\Http\Controllers\Admin\SyncController as AdminSyncController;
use App\Http\Controllers\Admin\TrackController as AdminTrackController;
use App\Http\Controllers\ArticleController;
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

    Route::get('/preview', [AdminPreviewController::class, 'index'])->name('preview.index');
    Route::post('/preview', [AdminPreviewController::class, 'store'])->name('preview');

    Route::get('/search-health', [AdminSearchHealthController::class, 'index'])->name('search-health');
    Route::post('/search-health/rebuild', [AdminSearchHealthController::class, 'rebuild'])->name('search-health.rebuild');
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
