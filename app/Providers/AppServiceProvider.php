<?php

declare(strict_types=1);

namespace App\Providers;

use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureTrustedProxies();
        $this->configureRateLimiters();

        if (app()->isProduction()) {
            URL::forceScheme('https');
        }
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Model::shouldBeStrict(! app()->isProduction());

        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    protected function configureTrustedProxies(): void
    {
        $raw = trim((string) config('app.trusted_proxies', ''));
        if ($raw === '') {
            return;
        }

        if ($raw === '*') {
            TrustProxies::at('*');

            return;
        }

        $proxies = array_values(array_filter(array_map('trim', explode(',', $raw))));
        if ($proxies !== []) {
            TrustProxies::at($proxies);
        }
    }

    protected function configureRateLimiters(): void
    {
        RateLimiter::for('newsletter-subscribe', function (Request $request): array {
            $ip = (string) $request->ip();
            $email = mb_strtolower(trim((string) $request->input('email', '')), 'UTF-8');

            $limits = [
                Limit::perMinute(10)->by("ip:{$ip}"),
                Limit::perHour(30)->by("ip-hour:{$ip}"),
            ];

            if ($email !== '') {
                $limits[] = Limit::perMinutes(5, 3)->by('email:'.sha1($email));
            }

            return $limits;
        });
    }
}
