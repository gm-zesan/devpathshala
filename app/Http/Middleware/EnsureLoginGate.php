<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureLoginGate
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->is('login')) {
            return $next($request);
        }

        $secret = (string) config('app.admin_login_secret', '');
        if ($secret === '') {
            return $next($request);
        }

        if ($request->user() !== null) {
            return $next($request);
        }

        $param = (string) config('app.admin_login_param', 'gate');
        if ($param === '') {
            $param = 'gate';
        }

        $provided = $request->query($param);
        if (is_string($provided) && $provided !== '' && hash_equals($secret, $provided)) {
            if ($request->hasSession()) {
                $request->session()->put('admin_login_unlocked', true);
            }

            return $next($request);
        }

        if ($request->isMethod('POST') && $request->hasSession() && $request->session()->get('admin_login_unlocked') === true) {
            return $next($request);
        }

        abort(404);
    }
}
