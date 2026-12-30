import { animate } from 'motion/react';
import { useEffect, useRef } from 'react';
import { DURATION, EASE_PREMIUM_ENTER } from './tokens';
import { useSafeReducedMotion } from './useSafeReducedMotion';

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBanglaDigits(input: string): string {
    return input.replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}

function formatNumberValue(
    n: number,
    format?: (value: number) => string,
    useBanglaDigits?: boolean,
): string {
    const rounded = Math.round(n);
    if (format) {
        const formatted = format(rounded);
        return useBanglaDigits ? toBanglaDigits(formatted) : formatted;
    }

    if (useBanglaDigits) {
        return new Intl.NumberFormat('bn-BD-u-nu-beng').format(rounded);
    }

    return rounded.toLocaleString('en-US');
}

export interface AnimatedNumberProps {
    value: number | null | undefined;
    format?: (n: number) => string;
    locale?: 'bn' | 'en';
    useBanglaDigits?: boolean;
    prefix?: string;
    suffix?: string;
    fallback?: string;
    className?: string;
}

export function AnimatedNumber({
    value,
    format,
    useBanglaDigits = false,
    prefix = '',
    suffix = '',
    fallback = '-',
    className = '',
}: AnimatedNumberProps) {
    const reducedMotion = useSafeReducedMotion();
    const containerRef = useRef<HTMLSpanElement | null>(null);
    const visualRef = useRef<HTMLSpanElement | null>(null);
    const hasEnteredRef = useRef(false);
    const prevValueRef = useRef<number | null>(null);
    const currentDisplayRef = useRef<number>(0);

    const isValid = typeof value === 'number' && Number.isFinite(value);
    const finalText = isValid
        ? `${prefix}${formatNumberValue(value, format, useBanglaDigits)}${suffix}`
        : fallback;

    useEffect(() => {
        const el = containerRef.current;
        const visualEl = visualRef.current;
        if (!el || !visualEl) {
            return;
        }

        if (!isValid) {
            visualEl.textContent = fallback;
            prevValueRef.current = null;
            currentDisplayRef.current = 0;
            return;
        }

        const isPrinting =
            typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('print').matches;

        if (
            reducedMotion ||
            isPrinting ||
            typeof IntersectionObserver === 'undefined'
        ) {
            visualEl.textContent = finalText;
            prevValueRef.current = value;
            currentDisplayRef.current = value;
            hasEnteredRef.current = true;
            return;
        }

        let controls: ReturnType<typeof animate> | null = null;
        let observer: IntersectionObserver | null = null;

        const runAnimation = (from: number, to: number, duration: number) => {
            controls?.stop();
            controls = animate(from, to, {
                duration,
                ease: EASE_PREMIUM_ENTER,
                onUpdate: (latest) => {
                    currentDisplayRef.current = latest;
                    if (visualRef.current) {
                        visualRef.current.textContent = `${prefix}${formatNumberValue(latest, format, useBanglaDigits)}${suffix}`;
                    }
                },
                onComplete: () => {
                    currentDisplayRef.current = to;
                    if (visualRef.current) {
                        visualRef.current.textContent = `${prefix}${formatNumberValue(to, format, useBanglaDigits)}${suffix}`;
                    }
                },
            });
        };

        if (hasEnteredRef.current) {
            if (prevValueRef.current !== value) {
                const start = currentDisplayRef.current;
                prevValueRef.current = value;
                runAnimation(start, value, DURATION.countUpdate);
            } else {
                visualEl.textContent = finalText;
            }
        } else {
            observer = new IntersectionObserver(
                (entries) => {
                    const entry = entries[0];
                    if (entry && entry.isIntersecting) {
                        hasEnteredRef.current = true;
                        prevValueRef.current = value;
                        observer?.disconnect();
                        observer = null;
                        runAnimation(0, value, DURATION.count);
                    }
                },
                { threshold: 0.2 },
            );
            observer.observe(el);
        }

        return () => {
            controls?.stop();
            observer?.disconnect();
        };
    }, [
        value,
        isValid,
        finalText,
        fallback,
        prefix,
        suffix,
        format,
        useBanglaDigits,
        reducedMotion,
    ]);

    return (
        <span
            ref={containerRef}
            className={`inline-grid font-mono tabular-nums ${className}`}
            style={{
                fontFamily:
                    "'Geist Mono Variable', 'Anek Bangla Variable', ui-monospace, monospace",
            }}
        >
            <span
                aria-hidden="true"
                className="invisible col-start-1 row-start-1 select-none"
            >
                {finalText}
            </span>
            <span
                ref={visualRef}
                aria-hidden="true"
                className="col-start-1 row-start-1"
            >
                {finalText}
            </span>
            <span className="sr-only">{finalText}</span>
        </span>
    );
}
