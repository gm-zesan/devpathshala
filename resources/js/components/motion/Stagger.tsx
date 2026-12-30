import {
    useEffect,
    useRef,
    useState,
    type ComponentPropsWithoutRef,
    type CSSProperties,
    type ElementType,
    type FocusEvent,
    type ReactNode,
} from 'react';
import { useSafeReducedMotion } from './useSafeReducedMotion';

type StaggerGroupProps<T extends ElementType = 'div'> = {
    as?: T;
    children: ReactNode;
    className?: string;
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'children' | 'className'>;

export function StaggerGroup<T extends ElementType = 'div'>({
    as,
    children,
    className,
    ...rest
}: StaggerGroupProps<T>) {
    const Component = (as ?? 'div') as ElementType;
    return (
        <Component className={className} {...rest}>
            {children}
        </Component>
    );
}

type StaggerItemProps<T extends ElementType = 'div'> = {
    as?: T;
    index?: number;
    delayMs?: number;
    children: ReactNode;
    className?: string;
    style?: CSSProperties;
} & Omit<
    ComponentPropsWithoutRef<T>,
    'as' | 'children' | 'className' | 'style'
>;

export function StaggerItem<T extends ElementType = 'div'>({
    as,
    index = 0,
    delayMs,
    children,
    className = '',
    style,
    onFocusCapture,
    ...rest
}: StaggerItemProps<T>) {
    const Component = (as ?? 'div') as ElementType;
    const reducedMotion = useSafeReducedMotion();
    const itemRef = useRef<HTMLElement | null>(null);
    const [phase, setPhase] = useState<
        'initial' | 'pending' | 'reveal' | 'done'
    >('initial');

    const computedDelay = Math.min(delayMs ?? index * 65, 260);

    useEffect(() => {
        if (reducedMotion) {
            setPhase('done');
            return;
        }

        const el = itemRef.current;
        if (!el || typeof window === 'undefined') {
            setPhase('done');
            return;
        }

        const rect = el.getBoundingClientRect();
        const isOutsideViewport =
            rect.top > window.innerHeight || rect.bottom < 0;

        if (!isOutsideViewport || typeof IntersectionObserver === 'undefined') {
            const failsafe = window.setTimeout(() => {
                setPhase('done');
            }, 1000);
            return () => window.clearTimeout(failsafe);
        }

        setPhase('pending');

        let failsafeTimer: number | null = null;
        const observer = new IntersectionObserver(
            (entries) => {
                const entry = entries[0];
                if (entry && entry.isIntersecting) {
                    setPhase('reveal');
                    observer.disconnect();
                    failsafeTimer = window.setTimeout(() => {
                        setPhase('done');
                    }, 1000);
                }
            },
            { threshold: 0.15 },
        );

        observer.observe(el);

        return () => {
            observer.disconnect();
            if (failsafeTimer !== null) {
                window.clearTimeout(failsafeTimer);
            }
        };
    }, [reducedMotion]);

    const handleAnimationEnd = () => {
        setPhase('done');
    };

    const handleFocusCapture = (event: FocusEvent<HTMLElement>) => {
        if (phase === 'pending' || phase === 'reveal') {
            setPhase('done');
        }
        onFocusCapture?.(event as never);
    };

    const shouldAnimate =
        !reducedMotion && (phase === 'initial' || phase === 'reveal');

    const animClass = shouldAnimate ? 'dp-stagger-item' : '';
    const mergedStyle: CSSProperties = {
        ...style,
        ...(shouldAnimate
            ? ({ '--dp-delay': `${computedDelay}ms` } as CSSProperties)
            : {}),
    };

    return (
        <Component
            ref={itemRef}
            className={`${animClass} ${className}`.trim()}
            style={mergedStyle}
            onAnimationEnd={handleAnimationEnd}
            onFocusCapture={handleFocusCapture}
            {...rest}
        >
            {children}
        </Component>
    );
}
