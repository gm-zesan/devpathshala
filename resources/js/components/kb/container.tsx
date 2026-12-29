import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';
import { cn } from '@/lib/utils';

type ContainerProps<T extends ElementType = 'div'> = {
    as?: T;
    children: ReactNode;
    className?: string;
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'children' | 'className'>;

export function Container<T extends ElementType = 'div'>({
    as,
    children,
    className,
    ...rest
}: ContainerProps<T>) {
    const Component = as ?? 'div';

    return (
        <Component
            className={cn(
                'mx-auto w-full max-w-[1280px] px-6 lg:px-8',
                className,
            )}
            {...rest}
        >
            {children}
        </Component>
    );
}
