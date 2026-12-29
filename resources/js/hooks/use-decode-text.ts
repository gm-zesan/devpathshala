import { useEffect, useMemo, useRef, useState } from 'react';

const SCRAMBLE_GLYPHS = ['▌', '▐', '█', '▓', '▒', '░', '|', '/', '\\'] as const;
const TRANSITION_DURATION_MS = 600;

export type DecodeSegment = {
    char: string;
    isScrambling: boolean;
    opacity: number;
};

function segmentGraphemes(text: string, locale: string): string[] {
    if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
        const segmenter = new Intl.Segmenter(locale, {
            granularity: 'grapheme',
        });
        return Array.from(segmenter.segment(text), (s) => s.segment);
    }

    return Array.from(text);
}

export function useDecodeText(
    words: readonly string[],
    intervalMs = 3000,
    locale = 'bn',
) {
    const [wordIndex, setWordIndex] = useState(0);
    const [reducedMotion, setReducedMotion] = useState(false);
    const [isTransitioning, setIsTransitioning] = useState(false);
    const [segments, setSegments] = useState<DecodeSegment[]>(() =>
        segmentGraphemes(words[0] ?? '', locale).map((char) => ({
            char,
            isScrambling: false,
            opacity: 1,
        })),
    );

    const rafRef = useRef<number | null>(null);
    const currentIndexRef = useRef(0);

    const safeWords = useMemo(
        () => (words.length > 0 ? words : ['Laravel Rust']),
        [words],
    );

    // Sync initial word when words array or locale changes
    useEffect(() => {
        currentIndexRef.current = 0;
        setWordIndex(0);
        setIsTransitioning(false);
        setSegments(
            segmentGraphemes(safeWords[0], locale).map((char) => ({
                char,
                isScrambling: false,
                opacity: 1,
            })),
        );
    }, [safeWords, locale]);

    // Detect prefers-reduced-motion after hydration
    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        setReducedMotion(media.matches);
        const onChange = (event: MediaQueryListEvent) => {
            setReducedMotion(event.matches);
        };
        media.addEventListener('change', onChange);

        return () => media.removeEventListener('change', onChange);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined' || safeWords.length <= 1) {
            return;
        }

        const startDecode = (fromIdx: number, toIdx: number) => {
            const fromWord = safeWords[fromIdx] ?? '';
            const toWord = safeWords[toIdx] ?? '';

            if (reducedMotion) {
                setIsTransitioning(true);
                setWordIndex(toIdx);
                setSegments(
                    segmentGraphemes(toWord, locale).map((char) => ({
                        char,
                        isScrambling: false,
                        opacity: 1,
                    })),
                );
                window.setTimeout(() => setIsTransitioning(false), 180);
                return;
            }

            const fromGraphemes = segmentGraphemes(fromWord, locale);
            const toGraphemes = segmentGraphemes(toWord, locale);
            const maxLen = Math.max(fromGraphemes.length, toGraphemes.length);
            const startTime = performance.now();

            setIsTransitioning(true);
            setWordIndex(toIdx);

            const step = (now: number) => {
                const elapsed = now - startTime;
                const progress = Math.min(1, elapsed / TRANSITION_DURATION_MS);
                const resolvedCount = Math.floor(progress * toGraphemes.length);

                const nextSegments: DecodeSegment[] = [];
                const activeLen = Math.round(
                    fromGraphemes.length +
                        (toGraphemes.length - fromGraphemes.length) * progress,
                );
                const renderLen =
                    progress >= 1
                        ? toGraphemes.length
                        : Math.max(
                              activeLen,
                              Math.min(maxLen, resolvedCount + 3),
                          );

                for (let i = 0; i < renderLen; i++) {
                    if (i < resolvedCount && i < toGraphemes.length) {
                        nextSegments.push({
                            char: toGraphemes[i],
                            isScrambling: false,
                            opacity: 1,
                        });
                    } else if (i < resolvedCount + 3 || progress < 0.7) {
                        const targetChar =
                            toGraphemes[i] ?? fromGraphemes[i] ?? ' ';
                        if (targetChar === ' ') {
                            nextSegments.push({
                                char: ' ',
                                isScrambling: false,
                                opacity: 1,
                            });
                        } else {
                            const glyphIdx = Math.floor(
                                (elapsed * 0.04 + i * 3.7) %
                                    SCRAMBLE_GLYPHS.length,
                            );
                            const flicker =
                                0.55 +
                                0.45 * Math.sin(elapsed * 0.03 + i * 2.1);
                            nextSegments.push({
                                char: SCRAMBLE_GLYPHS[glyphIdx],
                                isScrambling: true,
                                opacity: flicker,
                            });
                        }
                    } else if (i < fromGraphemes.length) {
                        nextSegments.push({
                            char: fromGraphemes[i],
                            isScrambling: false,
                            opacity: 0.5,
                        });
                    }
                }

                setSegments(nextSegments);

                if (progress < 1) {
                    rafRef.current = window.requestAnimationFrame(step);
                } else {
                    setSegments(
                        toGraphemes.map((char) => ({
                            char,
                            isScrambling: false,
                            opacity: 1,
                        })),
                    );
                    setIsTransitioning(false);
                    rafRef.current = null;
                }
            };

            if (rafRef.current !== null) {
                window.cancelAnimationFrame(rafRef.current);
            }
            rafRef.current = window.requestAnimationFrame(step);
        };

        const timer = window.setInterval(() => {
            const fromIdx = currentIndexRef.current;
            const toIdx = (fromIdx + 1) % safeWords.length;
            currentIndexRef.current = toIdx;
            startDecode(fromIdx, toIdx);
        }, intervalMs);

        return () => {
            window.clearInterval(timer);
            if (rafRef.current !== null) {
                window.cancelAnimationFrame(rafRef.current);
            }
        };
    }, [safeWords, intervalMs, locale, reducedMotion]);

    return {
        segments,
        currentWord: safeWords[wordIndex] ?? safeWords[0],
        currentIndex: wordIndex,
        isTransitioning,
        reducedMotion,
    };
}
