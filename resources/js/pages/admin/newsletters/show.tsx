import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Pencil, Send, Trash2 } from 'lucide-react';

type CampaignDetail = {
    id: number;
    subject: string;
    locale: string;
    body_markdown: string;
    body_html: string;
    status: string;
    recipients_count: number;
    sent_count: number;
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
    const targetCount =
        campaign.locale === 'bn'
            ? audience.bn
            : campaign.locale === 'en'
              ? audience.en
              : audience.all;

    const sendCampaign = () => {
        if (
            !window.confirm(
                `Send "${campaign.subject}" to ${targetCount} active subscribers?`,
            )
        ) {
            return;
        }
        router.post(`/admin/newsletters/${campaign.id}/send`);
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
            ? 'bg-emerald-600'
            : campaign.status === 'sending'
              ? 'bg-amber-600'
              : 'bg-zinc-400';

    const statusLabel =
        campaign.status === 'sent'
            ? 'Sent'
            : campaign.status === 'sending'
              ? 'Sending'
              : 'Draft';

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
                                delivery:{' '}
                                {campaign.status === 'draft'
                                    ? `${targetCount} queued`
                                    : `${campaign.sent_count}/${campaign.recipients_count}`}
                            </span>
                            <span className="tabular-nums">
                                {campaign.sent_date ??
                                    campaign.created_date ??
                                    ''}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {campaign.status === 'draft' && (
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
                        <button
                            type="button"
                            onClick={deleteCampaign}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-[13px] font-medium text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-red-400 dark:hover:bg-red-950/30"
                        >
                            <Trash2 className="size-3.5" />
                            Delete
                        </button>
                    </div>
                </div>

                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-6 sm:p-10 dark:border-zinc-800 dark:bg-zinc-950/60">
                    <p className="mb-4 text-[11px] font-medium tracking-wider text-zinc-400 uppercase">
                        Email Preview
                    </p>
                    <div className="mx-auto max-w-[560px] rounded-xl border border-zinc-200 bg-white p-8 text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
                        <div className="border-b border-zinc-200 pb-5 dark:border-zinc-800">
                            <span className="inline-flex items-center gap-2 text-sm font-semibold">
                                <span className="inline-flex size-5 items-center justify-center rounded bg-zinc-950 text-[10px] font-semibold text-white dark:bg-white dark:text-zinc-950">
                                    DP
                                </span>
                                DevPathshala
                            </span>
                        </div>
                        <div className="py-6">
                            <h2 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                                {campaign.subject}
                            </h2>
                            <div
                                className="prose prose-zinc dark:prose-invert mt-4 max-w-none text-[15px] leading-relaxed"
                                dangerouslySetInnerHTML={{
                                    __html: campaign.body_html,
                                }}
                            />
                        </div>
                        <div className="border-t border-zinc-200 pt-4 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                            Unsubscribe link is automatically included at the
                            bottom of each delivered email.
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
