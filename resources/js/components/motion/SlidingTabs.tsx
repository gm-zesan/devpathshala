import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { SPRING_TAB } from './tokens';
import { useSafeReducedMotion } from './useSafeReducedMotion';

export function SlidingIndicator({
    layoutId,
    variant = 'solid',
    className = '',
}: {
    layoutId: string;
    variant?: 'solid' | 'surface';
    className?: string;
}) {
    const reducedMotion = useSafeReducedMotion();
    const variantClass =
        variant === 'surface'
            ? 'bg-white shadow-2xs dark:bg-zinc-800'
            : 'bg-zinc-950 dark:bg-white';

    return (
        <motion.span
            aria-hidden="true"
            layoutId={layoutId}
            transition={reducedMotion ? { duration: 0 } : SPRING_TAB}
            style={{ borderRadius: 6 }}
            className={`pointer-events-none absolute inset-0 -z-10 ${variantClass} ${className}`.trim()}
        />
    );
}

export function SlidingTabs({
    children,
    className = '',
    ...rest
}: {
    children: ReactNode;
    className?: string;
} & React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div className={className} {...rest}>
            {children}
        </div>
    );
}
