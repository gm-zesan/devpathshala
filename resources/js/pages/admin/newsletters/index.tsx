import { Head, Link, router } from '@inertiajs/react';
import { Eye, Mail, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import {
    AdminPagination,
    type PaginationLink,
} from '@/components/admin-pagination';

type CampaignRow = {
    id: number;
    subject: string;
    locale: string;
    status: string;
    recipients_count: number;
    sent_count: number;
    failed_count?: number;
    sent_date: string | null;
    created_date: string | null;
};

type PaginatedCampaigns = {
    data: CampaignRow[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    total: number;
};

function statusDotClass(status: string): string {
    if (status === 'sent') return 'bg-[#16A34A]';
    if (status === 'sending' || status === 'sent_with_errors')
        return 'bg-[#D97706]';
    if (status === 'failed') return 'bg-[#DC2626]';
    return 'bg-zinc-400';
}

function statusLabel(status: string): string {
    if (status === 'sent') return 'Sent';
    if (status === 'sent_with_errors') return 'Sent with errors';
    if (status === 'failed') return 'Failed';
    if (status === 'sending') return 'Sending';
    return 'Draft';
}

export default function AdminNewslettersIndex({
    campaigns,
    audience = { all: 0, bn: 0, en: 0 },
}: {
    campaigns: PaginatedCampaigns;
    audience?: { all: number; bn: number; en: number };
}) {
    const sendCampaign = (campaign: CampaignRow) => {
        const targetCount =
            campaign.locale === 'bn'
                ? audience.bn
                : campaign.locale === 'en'
                  ? audience.en
                  : audience.all;

        if (
            !window.confirm(
                `Send "${campaign.subject}" to ${targetCount} active subscribers?`,
            )
        ) {
            return;
        }

        router.post(
            `/admin/newsletters/${campaign.id}/send`,
            {},
            { preserveScroll: true },
        );
    };

    const deleteCampaign = (campaign: CampaignRow) => {
        if (!window.confirm(`Delete "${campaign.subject}"?`)) {
            return;
        }

        router.delete(`/admin/newsletters/${campaign.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Newsletters — DevPathshala Admin" />
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                            Newsletter Campaigns
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            Compose and send Markdown email updates to active
                            subscribers.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link
                            href="/admin/subscribers"
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-[13px] font-medium text-zinc-700 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700"
                        >
                            <Mail className="size-3.5" />
                            Subscribers ({audience.all})
                        </Link>
                        <Link
                            href="/admin/newsletters/create"
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-zinc-950"
                        >
                            <Plus className="size-3.5" />
                            New Campaign
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            Active Subscribers (All)
                        </p>
                        <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {audience.all}
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            Bangla (bn) Active
                        </p>
                        <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {audience.bn}
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            English (en) Active
                        </p>
                        <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {audience.en}
                        </p>
                    </div>
                </div>

                {campaigns.data.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200/80 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                        <Send className="mx-auto size-6 text-zinc-400" />
                        <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            No newsletter campaigns yet.
                        </p>
                        <Link
                            href="/admin/newsletters/create"
                            className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-950 px-3 text-xs font-medium text-white hover:opacity-90 dark:bg-white dark:text-zinc-950"
                        >
                            <Plus className="size-3.5" />
                            Create first campaign
                        </Link>
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead className="border-b border-zinc-200/80 bg-zinc-50/70 text-[11px] font-medium tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                                    <tr>
                                        <th className="px-4 py-3">Subject</th>
                                        <th className="px-4 py-3">Audience</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Delivery</th>
                                        <th className="px-4 py-3">Date</th>
                                        <th className="px-4 py-3 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                                    {campaigns.data.map((row) => (
                                        <tr
                                            key={row.id}
                                            className="group transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                        >
                                            <td className="px-4 py-3.5 font-medium text-zinc-900 dark:text-zinc-100">
                                                <Link
                                                    href={`/admin/newsletters/${row.id}`}
                                                    className="hover:underline"
                                                >
                                                    {row.subject}
                                                </Link>
                                            </td>
                                            <td className="px-4 py-3.5 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                                                {row.locale}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <span className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                                                    <span
                                                        className={`size-1.5 rounded-full ${statusDotClass(row.status)}`}
                                                    />
                                                    {statusLabel(row.status)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 font-mono text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                                {row.status === 'draft'
                                                    ? '—'
                                                    : `${row.sent_count}/${row.recipients_count}${row.failed_count ? ` (${row.failed_count} failed)` : ''}`}
                                            </td>
                                            <td className="px-4 py-3.5 text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
                                                {row.sent_date ??
                                                    row.created_date ??
                                                    ''}
                                            </td>
                                            <td className="px-4 py-3.5 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <Link
                                                        href={`/admin/newsletters/${row.id}`}
                                                        aria-label={`View ${row.subject}`}
                                                        className="inline-flex size-8 items-center justify-center rounded-md text-zinc-400 opacity-70 transition-colors group-hover:opacity-100 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                                                    >
                                                        <Eye className="size-3.5" />
                                                    </Link>
                                                    {(row.status === 'draft' ||
                                                        row.status ===
                                                            'failed') && (
                                                        <>
                                                            <Link
                                                                href={`/admin/newsletters/${row.id}/edit`}
                                                                aria-label={`Edit ${row.subject}`}
                                                                className="inline-flex size-8 items-center justify-center rounded-md text-zinc-400 opacity-70 transition-colors group-hover:opacity-100 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                                                            >
                                                                <Pencil className="size-3.5" />
                                                            </Link>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    sendCampaign(
                                                                        row,
                                                                    )
                                                                }
                                                                className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                                                            >
                                                                <Send className="size-3" />
                                                                Send
                                                            </button>
                                                        </>
                                                    )}
                                                    {row.status !==
                                                        'sending' && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                deleteCampaign(
                                                                    row,
                                                                )
                                                            }
                                                            aria-label={`Delete ${row.subject}`}
                                                            className="inline-flex size-8 items-center justify-center rounded-md text-zinc-400 opacity-70 transition-colors group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                <AdminPagination links={campaigns.links} />
            </div>
        </>
    );
}
