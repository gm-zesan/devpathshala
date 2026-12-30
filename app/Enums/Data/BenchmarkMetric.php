<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum BenchmarkMetric: string
{
    case Throughput = 'throughput';
    case LatencyAvg = 'latency_avg';
    case LatencyP50 = 'latency_p50';
    case LatencyP95 = 'latency_p95';
    case LatencyP99 = 'latency_p99';
    case MemoryIdle = 'memory_idle';
    case MemoryPeak = 'memory_peak';
    case Cpu = 'cpu';

    public function isLowerBetter(): bool
    {
        return $this !== self::Throughput;
    }

    public function label(string $locale = 'bn'): string
    {
        return match ($this) {
            self::Throughput => $locale === 'en' ? 'Throughput (req/s)' : 'Throughput (req/s)',
            self::LatencyAvg => $locale === 'en' ? 'Average Latency (ms)' : 'গড় Latency (ms)',
            self::LatencyP50 => $locale === 'en' ? 'Latency p50 (ms)' : 'Latency p50 (ms)',
            self::LatencyP95 => $locale === 'en' ? 'Latency p95 (ms)' : 'Latency p95 (ms)',
            self::LatencyP99 => $locale === 'en' ? 'Latency p99 (ms)' : 'Latency p99 (ms)',
            self::MemoryIdle => $locale === 'en' ? 'Idle Memory' : 'Idle Memory',
            self::MemoryPeak => $locale === 'en' ? 'Peak Memory' : 'Peak Memory',
            self::Cpu => $locale === 'en' ? 'CPU Usage (%)' : 'CPU ব্যবহার (%)',
        };
    }
}
