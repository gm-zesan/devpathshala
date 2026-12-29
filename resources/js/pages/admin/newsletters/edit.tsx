import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save, Send } from 'lucide-react';
import type { FormEvent } from 'react';

type EditableCampaign = {
    id: number;
    subject: string;
    locale: string;
    body_markdown: string;
    status: string;
};

export default function AdminNewslettersEdit({
    campaign,
    audience = { all: 0, bn: 0, en: 0 },
}: {
    campaign: EditableCampaign;
    audience?: { all: number; bn: number; en: number };
}) {
    const form = useForm({
        subject: campaign.subject,
        locale: campaign.locale,
        body_markdown: campaign.body_markdown,
        action: 'draft' as 'draft' | 'send',
    });

    const targetCount =
        form.data.locale === 'bn'
            ? audience.bn
            : form.data.locale === 'en'
              ? audience.en
              : audience.all;

    const submit = (action: 'draft' | 'send', event?: FormEvent) => {
        event?.preventDefault();
        if (
            action === 'send' &&
            !window.confirm(
                `Queue and send this newsletter to ${targetCount} active subscribers?`,
            )
        ) {
            return;
        }
        form.transform((data) => ({ ...data, action }));
        form.put(`/admin/newsletters/${campaign.id}`);
    };

    return (
        <>
            <Head title={`Edit: ${campaign.subject} — DevPathshala Admin`} />
            <div className="mx-auto max-w-3xl space-y-6">
                <div>
                    <Link
                        href={`/admin/newsletters/${campaign.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                    >
                        <ArrowLeft className="size-3.5" />
                        Back to Preview
                    </Link>
                    <h1 className="mt-2 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        Edit Campaign
                    </h1>
                </div>

                <form
                    onSubmit={(e) => submit('draft', e)}
                    className="space-y-5 rounded-xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/40"
                >
                    <div>
                        <label
                            htmlFor="subject"
                            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                            Subject
                        </label>
                        <input
                            id="subject"
                            type="text"
                            value={form.data.subject}
                            onChange={(e) =>
                                form.setData('subject', e.target.value)
                            }
                            className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:focus:border-white"
                        />
                        {form.errors.subject && (
                            <p className="mt-1.5 text-xs text-red-600">
                                {form.errors.subject}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="locale"
                            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                            Target Audience
                        </label>
                        <select
                            id="locale"
                            value={form.data.locale}
                            onChange={(e) =>
                                form.setData('locale', e.target.value)
                            }
                            className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:focus:border-white"
                        >
                            <option value="all">
                                All active subscribers ({audience.all})
                            </option>
                            <option value="bn">
                                Bangla subscribers only ({audience.bn})
                            </option>
                            <option value="en">
                                English subscribers only ({audience.en})
                            </option>
                        </select>
                        {form.errors.locale && (
                            <p className="mt-1.5 text-xs text-red-600">
                                {form.errors.locale}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="body_markdown"
                            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                        >
                            Body (Markdown)
                        </label>
                        <textarea
                            id="body_markdown"
                            rows={12}
                            value={form.data.body_markdown}
                            onChange={(e) =>
                                form.setData('body_markdown', e.target.value)
                            }
                            className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white p-3 font-mono text-[13px] leading-relaxed text-zinc-950 outline-none focus:border-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:focus:border-white"
                        />
                        {form.errors.body_markdown && (
                            <p className="mt-1.5 text-xs text-red-600">
                                {form.errors.body_markdown}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-200/70 pt-4 dark:border-zinc-800">
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-4 text-[13px] font-medium text-zinc-700 transition-colors hover:border-zinc-300 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                        >
                            <Save className="size-3.5" />
                            Save Changes
                        </button>
                        <button
                            type="button"
                            disabled={form.processing || targetCount === 0}
                            onClick={() => submit('send')}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-4 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-zinc-950"
                        >
                            <Send className="size-3.5" />
                            Save & Send ({targetCount})
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
}
