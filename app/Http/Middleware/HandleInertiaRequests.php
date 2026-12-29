<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Services\Kb\NavigationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * @var array<string, array<string, string>>
     */
    private static array $loadedTranslations = [];

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $locale = in_array(app()->getLocale(), ['bn', 'en'], true) ? app()->getLocale() : 'bn';

        return [
            ...parent::share($request),
            'appName' => config('app.name', 'DevPathshala'),
            'name' => config('app.name', 'DevPathshala'),
            'locale' => $locale,
            'availableLocales' => ['bn', 'en'],
            'translations' => fn (): array => $this->loadTranslations($locale),
            'auth' => [
                'user' => $user ? (function () use ($user): array {
                    $attrs = $user->getAttributes();

                    return [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'avatar' => $user->avatarUrl(),
                        'username' => $attrs['username'] ?? null,
                        'headline' => $attrs['headline'] ?? null,
                        'bio' => $attrs['bio'] ?? null,
                        'github_url' => $attrs['github_url'] ?? null,
                        'website_url' => $attrs['website_url'] ?? null,
                        'is_admin' => $user->isAdmin(),
                        'email_verified_at' => $user->email_verified_at?->toIso8601String(),
                        'created_at' => $user->created_at?->toIso8601String(),
                    ];
                })() : null,
            ],
            'navigation' => fn (): array => app(NavigationService::class)->tree($locale),
            'tracks' => fn (): array => app(NavigationService::class)->trackSummaries($locale),
            'flash' => [
                'success' => fn (): mixed => $request->hasSession() ? $request->session()->get('success') : null,
                'error' => fn (): mixed => $request->hasSession() ? $request->session()->get('error') : null,
                'subscribeStatus' => fn (): mixed => $request->hasSession() ? $request->session()->get('subscribe_status') : null,
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * @return array<string, string>
     */
    private function loadTranslations(string $locale): array
    {
        if (isset(self::$loadedTranslations[$locale])) {
            return self::$loadedTranslations[$locale];
        }

        $path = lang_path("{$locale}.json");
        if (! File::exists($path)) {
            return self::$loadedTranslations[$locale] = [];
        }

        $decoded = json_decode((string) File::get($path), true);
        if (! is_array($decoded)) {
            return self::$loadedTranslations[$locale] = [];
        }

        /** @var array<string, string> $strings */
        $strings = array_filter($decoded, static fn (mixed $v): bool => is_string($v));

        return self::$loadedTranslations[$locale] = $strings;
    }
}
