import { useEffect, useRef } from 'react';

type LatticePoint = {
    x: number;
    y: number;
    z: number;
    isGuide: boolean;
    phase: number;
};

function hashSlug(slug: string): number {
    let h = 2166136261;
    for (let i = 0; i < slug.length; i++) {
        h ^= slug.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }

    return h >>> 0;
}

function buildFibonacciSphere(count: number, seeds: string[]): LatticePoint[] {
    const guideIndices = new Set<number>();
    const seedList =
        seeds.length > 0
            ? seeds
            : Array.from({ length: 40 }, (_, i) => `guide-${i}`);

    for (let i = 0; i < Math.min(40, seedList.length); i++) {
        const idx = hashSlug(seedList[i]) % count;
        guideIndices.add(idx);
    }

    let fallbackStep = 0;
    while (guideIndices.size < Math.min(40, count)) {
        guideIndices.add((fallbackStep * 137) % count);
        fallbackStep++;
    }

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const points: LatticePoint[] = [];

    for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 2;
        const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        const x = Math.cos(theta) * radiusAtY;
        const z = Math.sin(theta) * radiusAtY;
        const isGuide = guideIndices.has(i);

        points.push({
            x,
            y,
            z,
            isGuide,
            phase: (i * 0.37) % (Math.PI * 2),
        });
    }

    return points;
}

export default function DotGlobe({
    seeds = [],
    reducedMotion = false,
}: {
    seeds?: string[];
    reducedMotion?: boolean;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || typeof window === 'undefined') {
            return;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }

        const isMobile = window.innerWidth < 768;
        const pointCount = isMobile ? 2500 : 6000;
        const points = buildFibonacciSphere(pointCount, seeds);

        let dpr = Math.min(1.5, window.devicePixelRatio || 1);
        let width = canvas.clientWidth || (isMobile ? 460 : 900);
        let height = canvas.clientHeight || (isMobile ? 240 : 320);

        const resize = () => {
            if (!canvas) {
                return;
            }
            dpr = Math.min(1.5, window.devicePixelRatio || 1);
            width = canvas.clientWidth || (isMobile ? 460 : 900);
            height = canvas.clientHeight || (isMobile ? 240 : 320);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
        };
        resize();

        let isVisible = true;
        let isTabVisible = !document.hidden;
        let isDark = document.documentElement.classList.contains('dark');
        let rafId: number | null = null;
        let lastTime = performance.now();
        let yaw = 0.4;
        let targetTiltX = 0;
        let targetTiltY = 0;
        let currentTiltX = 0;
        let currentTiltY = 0;

        const maxTiltRad = (4 * Math.PI) / 180;
        const baseTiltX = 0.22;

        const onPointerMove = (event: PointerEvent) => {
            if (reducedMotion) {
                return;
            }
            const rect = canvas.getBoundingClientRect();
            const nx =
                ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) *
                2;
            const ny =
                ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) *
                2;
            targetTiltY = Math.max(-1, Math.min(1, nx)) * maxTiltRad;
            targetTiltX = Math.max(-1, Math.min(1, ny)) * maxTiltRad;
        };

        const observer = new IntersectionObserver(
            (entries) => {
                isVisible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.02 },
        );
        observer.observe(canvas);

        const onVisibilityChange = () => {
            isTabVisible = !document.hidden;
            if (isTabVisible) {
                lastTime = performance.now();
            }
        };

        const classObserver = new MutationObserver(() => {
            isDark = document.documentElement.classList.contains('dark');
            if (reducedMotion) {
                rafId = window.requestAnimationFrame(renderFrame);
            }
        });
        classObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
        });

        window.addEventListener('resize', resize, { passive: true });
        window.addEventListener('pointermove', onPointerMove, {
            passive: true,
        });
        document.addEventListener('visibilitychange', onVisibilityChange);

        const renderFrame = (now: number) => {
            const dt = Math.min(0.1, (now - lastTime) / 1000);
            lastTime = now;

            if (!isVisible || !isTabVisible) {
                rafId = window.requestAnimationFrame(renderFrame);
                return;
            }

            if (!reducedMotion) {
                yaw += ((Math.PI * 2) / 60) * dt;
                currentTiltX += (targetTiltX - currentTiltX) * 0.06;
                currentTiltY += (targetTiltY - currentTiltY) * 0.06;
            }

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, width, height);

            const cx = width * 0.5;
            // Horizon style: ~60% of the globe visible rising cleanly from the bottom edge
            const radius = Math.max(140, Math.min(width * 0.45, height * 1.18));
            const cy = radius * 1.05;

            const cosY = Math.cos(yaw + currentTiltY);
            const sinY = Math.sin(yaw + currentTiltY);
            const cosX = Math.cos(baseTiltX + currentTiltX);
            const sinX = Math.sin(baseTiltX + currentTiltX);

            const pulseTime = now * 0.0022;

            for (let i = 0; i < points.length; i++) {
                const p = points[i];

                const x1 = p.x * cosY - p.z * sinY;
                const z1 = p.x * sinY + p.z * cosY;

                const y2 = p.y * cosX - z1 * sinX;
                const z2 = p.y * sinX + z1 * cosX;

                const depth = (z2 + 1) * 0.5;
                if (depth < 0.12) {
                    continue;
                }

                const screenX = cx + x1 * radius;
                const screenY = cy - y2 * radius;
                if (screenY > height + 4 || screenY < -4) {
                    continue;
                }

                const rgb = isDark ? '255, 255, 255' : '9, 9, 11';

                if (p.isGuide) {
                    const pulse = reducedMotion
                        ? 0.92
                        : 0.78 + 0.22 * Math.sin(pulseTime + p.phase);
                    const alpha = Math.min(
                        0.95,
                        (isDark ? 0.28 + depth * 0.67 : 0.35 + depth * 0.6) *
                            pulse,
                    );
                    ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
                    if (isDark) {
                        ctx.fillRect(screenX - 1.25, screenY - 2, 2.5, 4);
                    } else {
                        ctx.fillRect(screenX - 1.5, screenY - 2.25, 3, 4.5);
                    }
                } else {
                    const alpha = isDark
                        ? 0.06 + depth * 0.29
                        : 0.2 + depth * 0.55;
                    ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
                    if (isDark) {
                        ctx.fillRect(screenX, screenY - 1, 1.3, 2.2);
                    } else {
                        ctx.fillRect(screenX - 0.2, screenY - 1.2, 1.7, 2.6);
                    }
                }
            }

            if (!reducedMotion) {
                rafId = window.requestAnimationFrame(renderFrame);
            }
        };

        rafId = window.requestAnimationFrame(renderFrame);

        return () => {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
            }
            observer.disconnect();
            classObserver.disconnect();
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', onPointerMove);
            document.removeEventListener(
                'visibilitychange',
                onVisibilityChange,
            );
        };
    }, [seeds, reducedMotion]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="h-full w-full max-w-[900px]"
        />
    );
}
