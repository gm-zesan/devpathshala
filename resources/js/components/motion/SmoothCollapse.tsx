import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { DURATION, EASE_ENTER, EASE_EXIT } from './tokens';
import { useSafeReducedMotion } from './useSafeReducedMotion';

export function SmoothCollapse({
    open,
    id,
    children,
    className = '',
}: {
    open: boolean;
    id: string;
    children: ReactNode;
    className?: string;
}) {
    const reducedMotion = useSafeReducedMotion();

    return (
        <AnimatePresence initial={false}>
            {open && (
                <motion.div
                    id={id}
                    key="collapse-panel"
                    initial={
                        reducedMotion
                            ? { height: 'auto', opacity: 1 }
                            : { height: 0, opacity: 0 }
                    }
                    animate={{
                        height: 'auto',
                        opacity: 1,
                        transition: reducedMotion
                            ? { duration: 0 }
                            : {
                                  height: {
                                      duration: DURATION.collapseOpen,
                                      ease: EASE_ENTER,
                                  },
                                  opacity: {
                                      duration: DURATION.collapseOpen,
                                      ease: EASE_ENTER,
                                  },
                              },
                    }}
                    exit={
                        reducedMotion
                            ? {
                                  height: 0,
                                  opacity: 0,
                                  transition: { duration: 0 },
                              }
                            : {
                                  height: 0,
                                  opacity: 0,
                                  transition: {
                                      height: {
                                          duration: DURATION.collapseClose,
                                          ease: EASE_EXIT,
                                      },
                                      opacity: {
                                          duration: DURATION.collapseClose,
                                          ease: EASE_EXIT,
                                      },
                                  },
                              }
                    }
                    aria-hidden={!open}
                    inert={!open ? true : undefined}
                    className={`overflow-hidden ${className}`.trim()}
                >
                    <div>{children}</div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
