export const EASE_ENTER = [0, 0, 0.2, 1] as const;
export const EASE_PREMIUM_ENTER = [0.16, 1, 0.3, 1] as const;
export const EASE_EXIT = [0.4, 0, 1, 1] as const;

export const SPRING_TAB = {
    type: 'spring' as const,
    stiffness: 420,
    damping: 34,
    mass: 1,
};

export const DURATION = {
    fast: 0.14,
    color: 0.15,
    collapseClose: 0.2,
    listChange: 0.3,
    collapseOpen: 0.28,
    enter: 0.48,
    bar: 0.75,
    count: 0.9,
    countUpdate: 0.45,
} as const;
