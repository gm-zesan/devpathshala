import { useEffect, useRef } from 'react';
import { useLocale } from '@/hooks/use-locale';

const COPY_ICON_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const CHECK_ICON_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

const CALLOUT_SVGS: Record<string, string> = {
    tip: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="callout-svg" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>',
    warning:
        '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="callout-svg" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    note: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="callout-svg" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
    important:
        '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="callout-svg" aria-hidden="true"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>',
    caution:
        '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="callout-svg" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>',
};

const LANG_STORAGE_KEY = 'devpathshala:code-lang';

function readPreferredLang(): string | null {
    if (typeof window === 'undefined') {
        return null;
    }

    try {
        return window.localStorage.getItem(LANG_STORAGE_KEY);
    } catch {
        return null;
    }
}

function writePreferredLang(lang: string): void {
    if (typeof window === 'undefined') {
        return;
    }

    try {
        window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
        // Ignore storage quota / privacy mode errors
    }
}

export function ArticleContent({
    html,
    contentLang,
}: {
    html: string;
    contentLang?: string;
}) {
    const containerRef = useRef<HTMLDivElement>(null);
    const { t, locale } = useLocale();
    const copyLabel = t('code.copy');
    const copiedLabel = t('code.copied');
    const copyFailedLabel = t('code.copy_failed');
    const copyAria = t('code.copy_aria');
    const compareAria = t('code.compare_aria');

    useEffect(() => {
        const root = containerRef.current;
        if (!root) {
            return;
        }

        const cleanups: Array<() => void> = [];

        // 1. Enhance code comparison groups into accessible tabs
        const compareGroups = Array.from(
            root.querySelectorAll<HTMLElement>('[data-code-compare]'),
        );

        const groupControllers: Array<{
            selectLang: (lang: string, persist?: boolean) => void;
            langs: string[];
        }> = [];

        const activateLanguageAcrossPage = (lang: string) => {
            writePreferredLang(lang);
            for (const controller of groupControllers) {
                if (controller.langs.includes(lang)) {
                    controller.selectLang(lang, false);
                }
            }
        };

        for (const group of compareGroups) {
            const panels = Array.from(
                group.querySelectorAll<HTMLElement>(
                    ':scope > section[data-lang]',
                ),
            );
            if (panels.length < 2) {
                continue;
            }

            const existingTablist = group.querySelector(
                ':scope > [role="tablist"]',
            );
            if (existingTablist) {
                existingTablist.remove();
            }

            const tablist = document.createElement('div');
            tablist.setAttribute('role', 'tablist');
            tablist.setAttribute('aria-label', compareAria);
            tablist.className = 'code-compare-tablist';

            const tabs: HTMLButtonElement[] = [];
            const langs: string[] = [];

            const selectLang = (targetLang: string, persist = true) => {
                panels.forEach((panel, idx) => {
                    const panelLang = panel.dataset.lang || '';
                    const isActive = panelLang === targetLang;
                    panel.hidden = !isActive;
                    const tab = tabs[idx];
                    if (tab) {
                        tab.setAttribute(
                            'aria-selected',
                            isActive ? 'true' : 'false',
                        );
                        tab.tabIndex = isActive ? 0 : -1;
                    }
                });
                if (persist) {
                    activateLanguageAcrossPage(targetLang);
                }
            };

            panels.forEach((panel, index) => {
                const lang = panel.dataset.lang || `lang-${index}`;
                const label = panel.dataset.label || lang.toUpperCase();
                langs.push(lang);

                const tabId = `tab-${Math.random().toString(36).slice(2, 8)}-${index}`;
                const panelId = `panel-${Math.random().toString(36).slice(2, 8)}-${index}`;
                panel.id = panelId;
                panel.setAttribute('role', 'tabpanel');
                panel.setAttribute('aria-labelledby', tabId);

                const tab = document.createElement('button');
                tab.type = 'button';
                tab.id = tabId;
                tab.className = 'code-compare-tab';
                tab.setAttribute('role', 'tab');
                tab.setAttribute('aria-controls', panelId);
                tab.textContent = label;

                const onClick = () => selectLang(lang, true);
                const onKeyDown = (event: KeyboardEvent) => {
                    if (
                        event.key !== 'ArrowRight' &&
                        event.key !== 'ArrowLeft'
                    ) {
                        return;
                    }
                    event.preventDefault();
                    const dir = event.key === 'ArrowRight' ? 1 : -1;
                    const nextIdx = (index + dir + tabs.length) % tabs.length;
                    const nextLang = langs[nextIdx];
                    if (nextLang) {
                        selectLang(nextLang, true);
                        tabs[nextIdx]?.focus();
                    }
                };

                tab.addEventListener('click', onClick);
                tab.addEventListener('keydown', onKeyDown);
                cleanups.push(() => {
                    tab.removeEventListener('click', onClick);
                    tab.removeEventListener('keydown', onKeyDown);
                });

                tabs.push(tab);
                tablist.appendChild(tab);
            });

            group.insertBefore(tablist, group.firstChild);
            group.setAttribute('data-tabs-ready', 'true');

            groupControllers.push({ selectLang, langs });

            const preferred = readPreferredLang();
            const initialLang =
                preferred && langs.includes(preferred)
                    ? preferred
                    : langs[0] || '';
            if (initialLang) {
                selectLang(initialLang, false);
            }
        }

        // 2. Attach copy-to-clipboard behavior with icon + 1.5s checkmark morph
        const copyButtons = Array.from(
            root.querySelectorAll<HTMLButtonElement>('[data-copy-code]'),
        );

        const setCopyIdle = (btn: HTMLButtonElement) => {
            btn.removeAttribute('data-copied');
            btn.setAttribute('aria-label', copyAria);
            btn.innerHTML = `${COPY_ICON_SVG}<span>${copyLabel}</span>`;
        };

        for (const button of copyButtons) {
            let timer: number | undefined;
            setCopyIdle(button);

            const onCopy = async () => {
                const container = button.closest(
                    '.code-compare-panel, .code-block',
                );
                const codeEl = container?.querySelector('pre code');
                const text = codeEl?.textContent ?? '';
                if (!text) {
                    return;
                }

                try {
                    await navigator.clipboard.writeText(text);
                    button.setAttribute('data-copied', 'true');
                    button.innerHTML = `${CHECK_ICON_SVG}<span>${copiedLabel}</span>`;
                    window.clearTimeout(timer);
                    timer = window.setTimeout(() => {
                        setCopyIdle(button);
                    }, 1500);
                } catch {
                    button.textContent = copyFailedLabel;
                }
            };

            button.addEventListener('click', onCopy);
            cleanups.push(() => {
                window.clearTimeout(timer);
                button.removeEventListener('click', onCopy);
            });
        }

        // 2b. Enhance callouts with crisp Lucide SVG icons
        const callouts = Array.from(
            root.querySelectorAll<HTMLElement>('.callout[data-callout]'),
        );
        for (const callout of callouts) {
            const type = callout.dataset.callout || 'note';
            const titleEl =
                callout.querySelector<HTMLElement>('.callout-title');
            const svgMarkup = CALLOUT_SVGS[type] ?? CALLOUT_SVGS.note;
            if (titleEl && !titleEl.querySelector('.callout-svg')) {
                titleEl.insertAdjacentHTML('afterbegin', svgMarkup);
            }
        }

        // 3. Render Mermaid diagrams client-side with light/dark theme sync
        const mermaidNodes = Array.from(
            root.querySelectorAll<HTMLElement>('.mermaid-diagram pre.mermaid'),
        );
        const rawSources = mermaidNodes.map((node) => {
            if (!node.dataset.mermaidSource) {
                node.dataset.mermaidSource = node.textContent ?? '';
            }

            return node.dataset.mermaidSource;
        });

        let cancelled = false;
        const renderMermaidDiagrams = async () => {
            if (mermaidNodes.length === 0 || cancelled) {
                return;
            }

            try {
                const mermaidMod = await import('mermaid');
                const mermaid = mermaidMod.default;
                const isDark =
                    document.documentElement.classList.contains('dark');

                mermaid.initialize({
                    startOnLoad: false,
                    securityLevel: 'strict',
                    theme: 'base',
                    themeVariables: isDark
                        ? {
                              background: '#09090B',
                              primaryColor: '#18181B',
                              primaryTextColor: '#FAFAFA',
                              primaryBorderColor: '#3F3F46',
                              lineColor: '#A1A1AA',
                              secondaryColor: '#111113',
                              tertiaryColor: '#18181B',
                              clusterBkg: '#111113',
                              clusterBorder: '#27272A',
                              edgeLabelBackground: '#111113',
                              fontFamily:
                                  '"Geist Variable", "Anek Bangla Variable", sans-serif',
                          }
                        : {
                              background: '#FFFFFF',
                              primaryColor: '#FAFAFA',
                              primaryTextColor: '#09090B',
                              primaryBorderColor: '#D4D4D8',
                              lineColor: '#71717A',
                              secondaryColor: '#F4F4F5',
                              tertiaryColor: '#FAFAFA',
                              clusterBkg: '#FAFAFA',
                              clusterBorder: '#E4E4E7',
                              edgeLabelBackground: '#FFFFFF',
                              fontFamily:
                                  '"Geist Variable", "Anek Bangla Variable", sans-serif',
                          },
                });

                for (let i = 0; i < mermaidNodes.length; i++) {
                    if (cancelled) {
                        return;
                    }
                    const node = mermaidNodes[i];
                    const source = rawSources[i] ?? '';
                    if (!node || !source.trim()) {
                        continue;
                    }

                    try {
                        const renderId = `dp-mermaid-${Date.now()}-${i}`;
                        const { svg } = await mermaid.render(renderId, source);
                        if (!cancelled) {
                            const wrapper = node.parentElement;
                            if (wrapper) {
                                let svgHost =
                                    wrapper.querySelector<HTMLDivElement>(
                                        '.mermaid-svg',
                                    );
                                if (!svgHost) {
                                    svgHost = document.createElement('div');
                                    svgHost.className = 'mermaid-svg';
                                    wrapper.appendChild(svgHost);
                                }
                                svgHost.innerHTML = svg;
                                node.hidden = true;
                            }
                        }
                    } catch (err) {
                        console.warn('Mermaid render fallback:', err);
                        node.hidden = false;
                        node.textContent = source;
                    }
                }
            } catch (err) {
                console.warn('Failed to load Mermaid:', err);
            }
        };

        void renderMermaidDiagrams();

        const observer = new MutationObserver(() => {
            void renderMermaidDiagrams();
        });
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
        });

        return () => {
            cancelled = true;
            observer.disconnect();
            for (const cleanup of cleanups) {
                cleanup();
            }
        };
    }, [html, copyLabel, copiedLabel, copyFailedLabel, copyAria, compareAria]);

    return (
        <div
            ref={containerRef}
            lang={contentLang ?? locale}
            className="prose-devpathshala"
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
}
