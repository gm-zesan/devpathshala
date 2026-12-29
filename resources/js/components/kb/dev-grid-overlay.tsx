import { useEffect, useState } from 'react';
import { Container } from '@/components/kb/container';

export function DevGridOverlay() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!import.meta.env.DEV) {
            return;
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (
                event.ctrlKey &&
                !event.metaKey &&
                !event.altKey &&
                event.key.toLowerCase() === 'g'
            ) {
                event.preventDefault();
                setVisible((prev) => !prev);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    if (!import.meta.env.DEV || !visible) {
        return null;
    }

    return (
        <>
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-[100]"
            >
                <Container className="h-full">
                    <div className="grid h-full grid-cols-12 gap-x-6 lg:gap-x-8">
                        {Array.from({ length: 12 }).map((_, index) => (
                            <div
                                key={index}
                                className="h-full border-x border-zinc-500/20 bg-zinc-500/[0.04]"
                            />
                        ))}
                    </div>
                </Container>
            </div>
            <div className="pointer-events-none fixed right-4 bottom-4 z-[101] rounded-md border border-zinc-700 bg-zinc-950/90 px-2.5 py-1 font-mono text-[11px] text-zinc-200">
                12-col grid (Ctrl+G)
            </div>
        </>
    );
}
