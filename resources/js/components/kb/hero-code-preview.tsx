import { Check, Copy } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

type TabKey = 'php' | 'rust' | 'go';

type SnippetTab = {
    key: TabKey;
    label: string;
    filename: string;
    rawCode: string;
    renderCode: () => ReactNode;
};

const SNIPPETS: SnippetTab[] = [
    {
        key: 'php',
        label: 'Laravel PHP',
        filename: 'app/Http/Controllers/ParcelController.php',
        rawCode: `Route::post('/parcels/{tracking}/deliver', function (string $tracking, Request $request) {
    $parcel = Parcel::where('tracking_code', $tracking)->firstOrFail();

    $parcel->update([
        'status' => 'delivered',
        'delivered_at' => now(),
    ]);

    return response()->json([
        'tracking' => $parcel->tracking_code,
        'status' => 'delivered',
    ]);
});`,
        renderCode: () => (
            <>
                <span className="text-sky-300">Route</span>
                <span className="text-zinc-400">::</span>
                <span className="text-teal-300">post</span>
                <span className="text-zinc-400">(</span>
                <span className="text-emerald-300">
                    &apos;/parcels/&#123;tracking&#125;/deliver&apos;
                </span>
                <span className="text-zinc-400">, </span>
                <span className="text-rose-300">function</span>
                <span className="text-zinc-400"> (</span>
                <span className="text-sky-300">string</span>{' '}
                <span className="text-cyan-200">$tracking</span>
                <span className="text-zinc-400">, </span>
                <span className="text-sky-300">Request</span>{' '}
                <span className="text-cyan-200">$request</span>
                <span className="text-zinc-400">) &#123;</span>
                {'\n    '}
                <span className="text-cyan-200">$parcel</span>{' '}
                <span className="text-zinc-400">= </span>
                <span className="text-sky-300">Parcel</span>
                <span className="text-zinc-400">::</span>
                <span className="text-teal-300">where</span>
                <span className="text-zinc-400">(</span>
                <span className="text-emerald-300">
                    &apos;tracking_code&apos;
                </span>
                <span className="text-zinc-400">, </span>
                <span className="text-cyan-200">$tracking</span>
                <span className="text-zinc-400">)-&gt;</span>
                <span className="text-teal-300">firstOrFail</span>
                <span className="text-zinc-400">();</span>
                {'\n\n    '}
                <span className="text-cyan-200">$parcel</span>
                <span className="text-zinc-400">-&gt;</span>
                <span className="text-teal-300">update</span>
                <span className="text-zinc-400">([</span>
                {'\n        '}
                <span className="text-emerald-300">
                    &apos;status&apos;
                </span>{' '}
                <span className="text-zinc-400">=&gt; </span>
                <span className="text-emerald-300">&apos;delivered&apos;</span>
                <span className="text-zinc-400">,</span>
                {'\n        '}
                <span className="text-emerald-300">
                    &apos;delivered_at&apos;
                </span>{' '}
                <span className="text-zinc-400">=&gt; </span>
                <span className="text-teal-300">now</span>
                <span className="text-zinc-400">(),</span>
                {'\n    '}
                <span className="text-zinc-400">]);</span>
                {'\n\n    '}
                <span className="text-rose-300">return</span>{' '}
                <span className="text-teal-300">response</span>
                <span className="text-zinc-400">()-&gt;</span>
                <span className="text-teal-300">json</span>
                <span className="text-zinc-400">([</span>
                {'\n        '}
                <span className="text-emerald-300">
                    &apos;tracking&apos;
                </span>{' '}
                <span className="text-zinc-400">=&gt; </span>
                <span className="text-cyan-200">$parcel</span>
                <span className="text-zinc-400">-&gt;tracking_code,</span>
                {'\n        '}
                <span className="text-emerald-300">
                    &apos;status&apos;
                </span>{' '}
                <span className="text-zinc-400">=&gt; </span>
                <span className="text-emerald-300">&apos;delivered&apos;</span>
                <span className="text-zinc-400">,</span>
                {'\n    '}
                <span className="text-zinc-400">]);</span>
                {'\n'}
                <span className="text-zinc-400">&#125;);</span>
            </>
        ),
    },
    {
        key: 'rust',
        label: 'Laravel Rust',
        filename: 'src/controllers/parcel.rs',
        rawCode: `async fn deliver(
    Path(tracking): Path<String>,
    State(ctx): State<AppContext>,
) -> Result<Json<Value>> {
    let parcel = parcels::Entity::find_by_tracking(&ctx.db, &tracking).await?;

    let updated = parcel.mark_delivered(&ctx.db).await?;

    format::json(json!({
        "tracking": updated.tracking_code,
        "status": "delivered",
    }))
}`,
        renderCode: () => (
            <>
                <span className="text-rose-300">async fn</span>{' '}
                <span className="text-teal-300">deliver</span>
                <span className="text-zinc-400">(</span>
                {'\n    '}
                <span className="text-sky-300">Path</span>
                <span className="text-zinc-400">(tracking): </span>
                <span className="text-sky-300">Path</span>
                <span className="text-zinc-400">&lt;</span>
                <span className="text-sky-300">String</span>
                <span className="text-zinc-400">&gt;,</span>
                {'\n    '}
                <span className="text-sky-300">State</span>
                <span className="text-zinc-400">(ctx): </span>
                <span className="text-sky-300">State</span>
                <span className="text-zinc-400">&lt;</span>
                <span className="text-sky-300">AppContext</span>
                <span className="text-zinc-400">&gt;,</span>
                {'\n'}
                <span className="text-zinc-400">) -&gt; </span>
                <span className="text-sky-300">Result</span>
                <span className="text-zinc-400">&lt;</span>
                <span className="text-sky-300">Json</span>
                <span className="text-zinc-400">&lt;</span>
                <span className="text-sky-300">Value</span>
                <span className="text-zinc-400">&gt;&gt; &#123;</span>
                {'\n    '}
                <span className="text-rose-300">let</span>{' '}
                <span className="text-zinc-100">parcel</span>{' '}
                <span className="text-zinc-400">= </span>
                <span className="text-sky-300">parcels::Entity</span>
                <span className="text-zinc-400">::</span>
                <span className="text-teal-300">find_by_tracking</span>
                <span className="text-zinc-400">
                    (&amp;ctx.db, &amp;tracking).
                </span>
                <span className="text-rose-300">await</span>
                <span className="text-zinc-400">?;</span>
                {'\n\n    '}
                <span className="text-rose-300">let</span>{' '}
                <span className="text-zinc-100">updated</span>{' '}
                <span className="text-zinc-400">= parcel.</span>
                <span className="text-teal-300">mark_delivered</span>
                <span className="text-zinc-400">(&amp;ctx.db).</span>
                <span className="text-rose-300">await</span>
                <span className="text-zinc-400">?;</span>
                {'\n\n    '}
                <span className="text-teal-300">format::json</span>
                <span className="text-zinc-400">(</span>
                <span className="text-violet-300">json!</span>
                <span className="text-zinc-400">(&#123;</span>
                {'\n        '}
                <span className="text-emerald-300">&quot;tracking&quot;</span>
                <span className="text-zinc-400">: updated.tracking_code,</span>
                {'\n        '}
                <span className="text-emerald-300">&quot;status&quot;</span>
                <span className="text-zinc-400">: </span>
                <span className="text-emerald-300">&quot;delivered&quot;</span>
                <span className="text-zinc-400">,</span>
                {'\n    '}
                <span className="text-zinc-400">&#125;))</span>
                {'\n'}
                <span className="text-zinc-400">&#125;</span>
            </>
        ),
    },
    {
        key: 'go',
        label: 'Laravel Go',
        filename: 'internal/handlers/parcel.go',
        rawCode: `func (h *ParcelHandler) Deliver(c *gin.Context) {
    tracking := c.Param("tracking")
    parcel, err := h.repo.FindByTracking(c.Request.Context(), tracking)
    if err != nil {
        c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
        return
    }

    _ = h.repo.MarkDelivered(c.Request.Context(), parcel.ID, time.Now())

    c.JSON(http.StatusOK, gin.H{
        "tracking": parcel.TrackingCode,
        "status":   "delivered",
    })
}`,
        renderCode: () => (
            <>
                <span className="text-rose-300">func</span>{' '}
                <span className="text-zinc-400">(h *</span>
                <span className="text-sky-300">ParcelHandler</span>
                <span className="text-zinc-400">) </span>
                <span className="text-teal-300">Deliver</span>
                <span className="text-zinc-400">(c *</span>
                <span className="text-sky-300">gin.Context</span>
                <span className="text-zinc-400">) &#123;</span>
                {'\n    '}
                <span className="text-zinc-100">tracking</span>{' '}
                <span className="text-zinc-400">:= c.</span>
                <span className="text-teal-300">Param</span>
                <span className="text-zinc-400">(</span>
                <span className="text-emerald-300">&quot;tracking&quot;</span>
                <span className="text-zinc-400">)</span>
                {'\n    '}
                <span className="text-zinc-100">parcel, err</span>{' '}
                <span className="text-zinc-400">:= h.repo.</span>
                <span className="text-teal-300">FindByTracking</span>
                <span className="text-zinc-400">
                    (c.Request.Context(), tracking)
                </span>
                {'\n    '}
                <span className="text-rose-300">if</span>{' '}
                <span className="text-zinc-100">err</span>{' '}
                <span className="text-zinc-400">!= </span>
                <span className="text-amber-300">nil</span>{' '}
                <span className="text-zinc-400">&#123;</span>
                {'\n        '}
                <span className="text-zinc-100">c.</span>
                <span className="text-teal-300">JSON</span>
                <span className="text-zinc-400">
                    (http.StatusNotFound, gin.H&#123;
                </span>
                <span className="text-emerald-300">&quot;error&quot;</span>
                <span className="text-zinc-400">: </span>
                <span className="text-emerald-300">&quot;not found&quot;</span>
                <span className="text-zinc-400">&#125;)</span>
                {'\n        '}
                <span className="text-rose-300">return</span>
                {'\n    '}
                <span className="text-zinc-400">&#125;</span>
                {'\n\n    '}
                <span className="text-zinc-400">_ = h.repo.</span>
                <span className="text-teal-300">MarkDelivered</span>
                <span className="text-zinc-400">
                    (c.Request.Context(), parcel.ID, time.
                </span>
                <span className="text-teal-300">Now</span>
                <span className="text-zinc-400">())</span>
                {'\n\n    '}
                <span className="text-zinc-100">c.</span>
                <span className="text-teal-300">JSON</span>
                <span className="text-zinc-400">
                    (http.StatusOK, gin.H&#123;
                </span>
                {'\n        '}
                <span className="text-emerald-300">&quot;tracking&quot;</span>
                <span className="text-zinc-400">: parcel.TrackingCode,</span>
                {'\n        '}
                <span className="text-emerald-300">&quot;status&quot;</span>
                <span className="text-zinc-400">: </span>
                <span className="text-emerald-300">&quot;delivered&quot;</span>
                <span className="text-zinc-400">,</span>
                {'\n    '}
                <span className="text-zinc-400">&#125;)</span>
                {'\n'}
                <span className="text-zinc-400">&#125;</span>
            </>
        ),
    },
];

export function HeroCodePreview() {
    const [activeTab, setActiveTab] = useState<TabKey>('rust');
    const [copied, setCopied] = useState(false);
    const timerRef = useRef<number | undefined>(undefined);

    const current = SNIPPETS.find((s) => s.key === activeTab) ?? SNIPPETS[0];

    useEffect(() => {
        return () => window.clearTimeout(timerRef.current);
    }, []);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(current.rawCode);
            setCopied(true);
            window.clearTimeout(timerRef.current);
            timerRef.current = window.setTimeout(() => {
                setCopied(false);
            }, 1500);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-1.5 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#0C0C0E] shadow-[0_12px_36px_-10px_rgba(9,9,11,0.22)]">
                {/* Header bar with language tabs + copy */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/90 bg-zinc-950/70 px-3 py-2">
                    <div
                        role="tablist"
                        aria-label="DeshCourier কোড তুলনা"
                        className="flex items-center gap-1"
                    >
                        {SNIPPETS.map((tab) => {
                            const selected = tab.key === activeTab;

                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    onClick={() => {
                                        setActiveTab(tab.key);
                                        setCopied(false);
                                    }}
                                    className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors duration-150 ${
                                        selected
                                            ? 'bg-zinc-800 font-medium text-zinc-100'
                                            : 'text-zinc-400 hover:text-zinc-200'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={handleCopy}
                        aria-label="কোড কপি করো"
                        className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 ${
                            copied
                                ? 'border-teal-500/40 bg-teal-500/10 text-teal-400'
                                : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white'
                        }`}
                    >
                        {copied ? (
                            <>
                                <Check className="size-3.5 text-teal-400" />
                                <span>কপি হয়েছে</span>
                            </>
                        ) : (
                            <>
                                <Copy className="size-3.5" />
                                <span>কপি</span>
                            </>
                        )}
                    </button>
                </div>

                {/* File path bar */}
                <div className="flex items-center justify-between border-b border-zinc-800/60 bg-[#0C0C0E] px-4 py-2">
                    <span className="font-mono text-[11px] text-zinc-400">
                        {current.filename}
                    </span>
                    <span className="font-mono text-[11px] text-teal-400/90">
                        DeshCourier
                    </span>
                </div>

                {/* Highlighted code body */}
                <div className="overflow-x-auto p-4 sm:p-5">
                    <pre className="m-0 bg-transparent p-0 font-mono text-[13px] leading-[1.65] text-zinc-100">
                        <code>{current.renderCode()}</code>
                    </pre>
                </div>
            </div>
        </div>
    );
}
