import { AlertTriangle, Clock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
    DURATION,
    EASE_ENTER,
    useSafeReducedMotion,
} from '@/components/motion';
import type { LastUpdated, Locale } from '@/types/data';

export function formatDhakaDateTime(
    isoUtc: string | null,
    locale: Locale,
): string {
    if (!isoUtc) {
        return locale === 'en' ? 'Not yet updated' : 'এখনো হালনাগাদ হয়নি';
    }

    const date = new Date(isoUtc);
    if (Number.isNaN(date.getTime())) {
        return isoUtc;
    }

    try {
        const formatted = new Intl.DateTimeFormat(
            locale === 'en' ? 'en-GB' : 'bn-BD',
            {
                timeZone: 'Asia/Dhaka',
                year: 'numeric',
                month: 'short',
                day: '2-digit',
                hour: 'numeric',
                minute: '2-digit',
                hour12: true,
            },
        ).format(date);

        return locale === 'en'
            ? `${formatted} (Dhaka time)`
            : `${formatted} (ঢাকা সময়)`;
    } catch {
        return isoUtc;
    }
}

export function LastUpdatedBadge({
    lastUpdated,
    locale,
}: {
    lastUpdated: LastUpdated;
    locale: Locale;
}) {
    const reducedMotion = useSafeReducedMotion();
    const label = locale === 'en' ? 'Last updated:' : 'সর্বশেষ হালনাগাদ:';

    return (
        <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                <Clock className="size-3.5 shrink-0 text-zinc-500" />
                <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                        key={lastUpdated.at ?? 'none'}
                        initial={
                            reducedMotion ? { opacity: 1 } : { opacity: 0 }
                        }
                        animate={{
                            opacity: 1,
                            transition: reducedMotion
                                ? { duration: 0 }
                                : {
                                      duration: DURATION.color,
                                      ease: EASE_ENTER,
                                  },
                        }}
                        exit={
                            reducedMotion
                                ? { opacity: 0, transition: { duration: 0 } }
                                : {
                                      opacity: 0,
                                      transition: { duration: 0.1 },
                                  }
                        }
                    >
                        {label} {formatDhakaDateTime(lastUpdated.at, locale)}
                    </motion.span>
                </AnimatePresence>
            </div>

            {lastUpdated.lastRunFailed && (
                <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-lg border border-zinc-300 bg-zinc-50 p-3 text-sm text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-zinc-600 dark:text-zinc-400" />
                    <span>
                        {locale === 'en'
                            ? 'The latest refresh failed. Showing the last successful data.'
                            : 'সর্বশেষ হালনাগাদ ব্যর্থ হয়েছে, আগের সফল ডেটা দেখানো হচ্ছে।'}
                    </span>
                </div>
            )}

            {lastUpdated.stale && !lastUpdated.lastRunFailed && (
                <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                >
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-zinc-500" />
                    <span>
                        {locale === 'en'
                            ? 'Data is older than 48 hours. Showing the last captured snapshot.'
                            : 'এই ডেটা ৪৮ ঘণ্টার বেশি পুরোনো। সর্বশেষ সংরক্ষিত snapshot দেখানো হচ্ছে।'}
                    </span>
                </div>
            )}
        </div>
    );
}
