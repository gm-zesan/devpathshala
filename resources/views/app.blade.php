<!DOCTYPE html>
<html lang="{{ app()->getLocale() === 'en' ? 'en' : 'bn' }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script nonce="{{ \Illuminate\Support\Facades\Vite::cspNonce() }}">
            (function() {
                const appearance = '{{ $appearance ?? "system" }}';

                if (appearance === 'system') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style nonce="{{ \Illuminate\Support\Facades\Vite::cspNonce() }}">
            html {
                background-color: #ffffff;
            }

            html.dark {
                background-color: #09090b;
            }
        </style>

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        @if (! app()->runningUnitTests() && ! file_exists(public_path('hot')) && file_exists(public_path('build/manifest.json')))
            @php
                $manifest = json_decode((string) file_get_contents(public_path('build/manifest.json')), true) ?: [];
                $preloadBodyFonts = [
                    'node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
                    'node_modules/@fontsource-variable/anek-bangla/files/anek-bangla-bengali-wght-normal.woff2',
                ];
            @endphp
            @foreach ($preloadBodyFonts as $fontKey)
                @if (isset($manifest[$fontKey]['file']))
                    <link rel="preload" href="{{ asset('build/' . $manifest[$fontKey]['file']) }}" as="font" type="font/woff2" crossorigin>
                @endif
            @endforeach
        @endif

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'DevPathshala') }}</title>
        </x-inertia::head>
        @if (! empty($page['props']['seo']['jsonLd']))
            <script type="application/ld+json" nonce="{{ \Illuminate\Support\Facades\Vite::cspNonce() }}">{!! json_encode($page['props']['seo']['jsonLd'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) !!}</script>
        @endif
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
