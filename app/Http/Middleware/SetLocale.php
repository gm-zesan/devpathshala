<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    public const COOKIE_NAME = 'devpathshala_locale';

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $isEnglish = $request->is('en', 'en/*');
        $locale = $isEnglish ? 'en' : 'bn';

        app()->setLocale($locale);

        $response = $next($request);

        if (! $request->is('admin', 'admin/*', 'settings', 'settings/*', 'search/suggest', 'en/search/suggest', 'sitemap.xml', 'robots.txt', 'up')) {
            $existingCookie = $request->cookie(self::COOKIE_NAME);
            if ($isEnglish && $existingCookie !== 'en') {
                $response->headers->setCookie(
                    cookie(self::COOKIE_NAME, 'en', 60 * 24 * 365, '/', null, null, false, false, 'lax'),
                );
            } elseif (! $isEnglish && $existingCookie === 'en' && ! $request->expectsJson()) {
                $response->headers->setCookie(
                    cookie(self::COOKIE_NAME, 'bn', 60 * 24 * 365, '/', null, null, false, false, 'lax'),
                );
            }
        }

        return $response;
    }
}
