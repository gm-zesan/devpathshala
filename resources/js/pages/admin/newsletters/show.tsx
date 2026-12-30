import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Mail, Pencil, Send, Trash2 } from 'lucide-react';
import { SlidingIndicator } from '@/components/motion';

type CampaignDetail = {
    id: number;
    subject: string;
    locale: string;
    body_markdown: string;
    body_html: string;
    rendered_email_html: string;
    preview_locale: 'bn' | 'en';
    status: string;
    recipients_count: number;
    sent_count: number;
    failed_count: number;
    pending_count: number;
    sent_date: string | null;
    created_date: string | null;
};

export default function AdminNewslettersShow({
    campaign,
    audience = { all: 0, bn: 0, en: 0 },
}: {
    campaign: CampaignDetail;
    audience?: { all: number; bn: number; en: number };
}) {
    const testForm = useForm({
        email: '',
    });

    const targetCount =
        campaign.locale === 'bn'
            ? audience.bn
            : campaign.locale === 'en'
              ? audience.en
              : audience.all;

    const sendCampaign = () => {
        if (
            !window.confirm(
                `Send "${campaign.subject}" to ${targetCount} confirmed active subscribers?`,
            )
        ) {
            return;
        }
        router.post(`/admin/newsletters/${campaign.id}/send`);
    };

    const sendTestEmail = (event: React.FormEvent) => {
        event.preventDefault();
        testForm.post(`/admin/newsletters/${campaign.id}/test`, {
            preserveScroll: true,
        });
    };

    const deleteCampaign = () => {
        if (!window.confirm(`Delete "${campaign.subject}"?`)) {
            return;
        }
        router.delete(`/admin/newsletters/${campaign.id}`, {
            onSuccess: () => router.visit('/admin/newsletters'),
        });
    };

    const dotClass =
        campaign.status === 'sent'
            ? 'bg-[#16A34A]'
            : campaign.status === 'sending' ||
                campaign.status === 'sent_with_errors'
              ? 'bg-[#D97706]'
              : campaign.status === 'failed'
                ? 'bg-[#DC2626]'
                : 'bg-zinc-400';

    const statusLabel =
        campaign.status === 'sent'
            ? 'Sent'
            : campaign.status === 'sent_with_errors'
              ? 'Sent with errors'
              : campaign.status === 'failed'
                ? 'Failed'
                : campaign.status === 'sending'
                  ? 'Sending'
                  : 'Draft';

    const canEditOrSend =
        campaign.status === 'draft' || campaign.status === 'failed';

    return (
        <>
            <Head title={`${campaign.subject} — DevPathshala Admin`} />
            <div className="mx-auto max-w-4xl space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link
                            href="/admin/newsletters"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                        >
                            <ArrowLeft className="size-3.5" />
                            Back to Campaigns
                        </Link>
                        <h1 className="mt-2 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                            {campaign.subject}
                        </h1>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                            <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                                <span
                                    className={`size-1.5 rounded-full ${dotClass}`}
                                />
                                {statusLabel}
                            </span>
                            <span className="font-mono">
                                audience: {campaign.locale}
                            </span>
                            <span className="font-mono tabular-nums">
                                {campaign.status === 'draft'
                                    ? `${targetCount} recipients`
                                    : `${campaign.sent_count} sent · ${campaign.failed_count} failed · ${campaign.pending_count} pending`}
                            </span>
                            <span className="tabular-nums">
                                {campaign.sent_date ??
                                    campaign.created_date ??
                                    ''}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {canEditOrSend && (
                            <>
                                <Link
                                    href={`/admin/newsletters/${campaign.id}/edit`}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-[13px] font-medium text-zinc-700 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                                >
                                    <Pencil className="size-3.5" />
                                    Edit
                                </Link>
                                <button
                                    type="button"
                                    onClick={sendCampaign}
                                    disabled={targetCount === 0}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-zinc-950"
                                >
                                    <Send className="size-3.5" />
                                    Send ({targetCount})
                                </button>
                            </>
                        )}
                        {campaign.status !== 'sending' && (
                            <button
                                type="button"
                                onClick={deleteCampaign}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-[13px] font-medium text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-red-400 dark:hover:bg-red-950/30"
                            >
                                <Trash2 className="size-3.5" />
                                Delete
                            </button>
                        )}
                    </div>
                </div>

                {/* Send Test Email */}
                <form
                    onSubmit={sendTestEmail}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-zinc-900/40"
                >
                    <div>
                        <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                            Send test email
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            Delivers to a single address without changing
                            campaign status or contacting subscribers.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            type="email"
                            value={testForm.data.email}
                            onChange={(e) =>
                                testForm.setData('email', e.target.value)
                            }
                            placeholder="Optional email (default: you)"
                            className="h-8 w-56 rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-950 outline-none focus:border-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:focus:border-white"
                        />
                        <button
                            type="submit"
                            disabled={testForm.processing}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 hover:border-zinc-300 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                        >
                            <Mail className="size-3.5" />
                            Send Test
                        </button>
                    </div>
                </form>

                {/* Rendered Email Template Preview */}
                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-950/60">
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <p className="text-[11px] font-medium tracking-wider text-zinc-400 uppercase">
                            Email Template Preview
                        </p>
                        <div className="inline-flex items-center rounded-lg bg-zinc-200/70 p-0.5 text-xs dark:bg-zinc-800">
                            <Link
                                href={`/admin/newsletters/${campaign.id}?preview_locale=bn`}
                                className={`relative isolate rounded-md px-2.5 py-1 font-medium transition-colors duration-150 ${
                                    campaign.preview_locale === 'bn'
                                        ? 'text-zinc-950 dark:text-white'
                                        : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                }`}
                            >
                                {campaign.preview_locale === 'bn' && (
                                    <SlidingIndicator
                                        layoutId="admin-newsletter-preview-locale"
                                        variant="surface"
                                        className="dark:bg-zinc-900"
                                    />
                                )}
                                <span className="relative z-10">Bangla</span>
                            </Link>
                            <Link
                                href={`/admin/newsletters/${campaign.id}?preview_locale=en`}
                                className={`relative isolate rounded-md px-2.5 py-1 font-medium transition-colors duration-150 ${
                                    campaign.preview_locale === 'en'
                                        ? 'text-zinc-950 dark:text-white'
                                        : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                }`}
                            >
                                {campaign.preview_locale === 'en' && (
                                    <SlidingIndicator
                                        layoutId="admin-newsletter-preview-locale"
                                        variant="surface"
                                        className="dark:bg-zinc-900"
                                    />
                                )}
                                <span className="relative z-10">English</span>
                            </Link>
                        </div>
                    </div>
                    <iframe
                        title="Rendered Email Preview"
                        srcDoc={campaign.rendered_email_html}
                        sandbox=""
                        className="h-[520px] w-full rounded-xl border border-zinc-200 bg-white dark:border-zinc-800"
                    />
                </div>
            </div>
        </>
    );
}
