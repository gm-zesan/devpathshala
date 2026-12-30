<?php

declare(strict_types=1);

use App\Services\Data\SafeUrlFetcher;

it('blocks loopback, private, and reserved ipv4 and ipv6 addresses', function (string $url): void {
    $fetcher = new SafeUrlFetcher;

    expect(fn () => $fetcher->assertSafeUrl($url))
        ->toThrow(InvalidArgumentException::class);
})->with([
    'ipv4 loopback' => 'http://127.0.0.1/feed.xml',
    'ipv4 private' => 'http://10.0.0.1/feed.xml',
    'ipv4 metadata' => 'http://169.254.169.254/latest/meta-data',
    'ipv6 loopback' => 'http://[::1]/feed.xml',
    'ipv6 unspecified' => 'http://[::]/feed.xml',
    'ipv6 unique local fc00' => 'http://[fc00::1]/feed.xml',
    'ipv6 unique local fd00' => 'http://[fd12:3456:789a::1]/feed.xml',
    'ipv6 link-local' => 'http://[fe80::1]/feed.xml',
    'ipv4-mapped ipv6 loopback' => 'http://[::ffff:127.0.0.1]/feed.xml',
    'ipv4-mapped ipv6 private' => 'http://[::ffff:192.168.1.1]/feed.xml',
    'localhost' => 'https://localhost/feed.xml',
    'dot internal' => 'https://metadata.internal/feed.xml',
    'non-http scheme' => 'file:///etc/passwd',
]);

it('allows public ipv4 and ipv6 urls', function (string $url): void {
    $fetcher = new SafeUrlFetcher;

    $fetcher->assertSafeUrl($url);
    expect(true)->toBeTrue();
})->with([
    'public ipv4' => 'https://1.1.1.1/feed.xml',
    'public ipv6' => 'https://[2606:4700:4700::1111]/feed.xml',
]);
