import { useForm, usePage } from '@inertiajs/react';
import { ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import { useLocale } from '@/hooks/use-locale';
import type { SharedKbProps } from '@/types/kb';

export function NewsletterSection() {
    const { props } = usePage<SharedKbProps>();
    const { t, localeUrl } = useLocale();
    const [submittedState, setSubmittedState] = useState<string | null>(null);
    const [rateLimitError, setRateLimitError] = useState<string | null>(null);

    const form = useForm({
        email: '',
        source: 'footer',
        website: '',
    });

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        setSubmittedState(null);
        setRateLimitError(null);

        form.post(localeUrl('/subscribe'), {
            preserveScroll: true,
            preserveState: true,
            onHttpException: (response) => {
                if (response.status === 429) {
                    setRateLimitError(t('newsletter.rate_limited'));
                    return false;
                }
            },
            onSuccess: (page) => {
                const flash = page.props.flash as
                    | SharedKbProps['flash']
                    | undefined;
                setSubmittedState(
                    flash?.subscribeStatus ?? 'pending_confirmation',
                );
                form.reset('email', 'website');
            },
        });
    };

    const activeStatus = submittedState ?? props.flash?.subscribeStatus ?? null;
    const displayError = rateLimitError ?? form.errors.email;

    return (
        <div
            aria-labelledby="newsletter-heading"
            className="grid grid-cols-12 items-start gap-x-6 gap-y-8 py-14 lg:items-center lg:gap-x-8 lg:py-16"
        >
            {/* Left 6 cols: Editorial copy */}
            <div className="col-span-12 lg:col-span-6">
                <p className="font-mono text-[11px] font-medium tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                    {t('newsletter.eyebrow')}
                </p>
                <h2
                    id="newsletter-heading"
                    className="mt-2 font-sans text-2xl leading-[1.25] font-semibold tracking-[-0.03em] text-zinc-950 sm:text-[26px] dark:text-white"
                >
                    {t('newsletter.title')}
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {t('newsletter.subtitle')}
                </p>
            </div>

            {/* Right 6 cols: Integrated Pure Mono input + button frame */}
            <div className="col-span-12 lg:col-span-6">
                <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="w-full lg:ml-auto lg:max-w-[440px]"
                >
                    {/* Honeypot field for bot filtering */}
                    <input
                        type="text"
                        name="website"
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        value={form.data.website}
                        onChange={(e) =>
                            form.setData('website', e.target.value)
                        }
                        className="hidden"
                    />

                    <label htmlFor="newsletter-email" className="sr-only">
                        {t('newsletter.email_label')}
                    </label>

                    <div
                        className={`flex items-center gap-2 rounded-xl border bg-zinc-50/70 p-1.5 transition-colors focus-within:bg-white dark:bg-zinc-900/60 dark:focus-within:bg-zinc-950 ${
                            displayError
                                ? 'border-[#DC2626] focus-within:border-[#DC2626]'
                                : 'border-zinc-200 focus-within:border-zinc-950 dark:border-zinc-800 dark:focus-within:border-white'
                        }`}
                    >
                        <input
                            id="newsletter-email"
                            type="email"
                            name="email"
                            required
                            autoComplete="email"
                            value={form.data.email}
                            onChange={(e) => {
                                form.setData('email', e.target.value);
                                if (form.errors.email) {
                                    form.clearErrors('email');
                                }
                                if (rateLimitError) {
                                    setRateLimitError(null);
                                }
                            }}
                            placeholder={t('newsletter.placeholder')}
                            aria-invalid={Boolean(displayError)}
                            className="h-9 min-w-0 flex-1 bg-transparent px-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 dark:text-white dark:placeholder:text-zinc-500"
                        />

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="group inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-zinc-950 px-4 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-white dark:text-zinc-950"
                        >
                            <span>
                                {form.processing
                                    ? t('newsletter.submitting')
                                    : t('newsletter.submit')}
                            </span>
                            <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                        </button>
                    </div>

                    {displayError && (
                        <p
                            role="alert"
                            className="mt-2.5 text-xs font-medium text-[#DC2626]"
                        >
                            {displayError}
                        </p>
                    )}

                    {!displayError && activeStatus && (
                        <p
                            role="status"
                            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100"
                        >
                            <Check
                                className="size-3.5 shrink-0 text-zinc-950 dark:text-white"
                                aria-hidden="true"
                            />
                            <span>
                                {activeStatus === 'already_subscribed'
                                    ? t('newsletter.already')
                                    : t('newsletter.success')}
                            </span>
                        </p>
                    )}

                    {!displayError && !activeStatus && (
                        <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                            {t('newsletter.privacy')}
                        </p>
                    )}
                </form>
            </div>
        </div>
    );
}
