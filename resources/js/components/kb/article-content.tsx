import { useEffect, useRef } from 'react';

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

export function ArticleContent({ html }: { html: string }) {
    const containerRef = useRef<HTMLDivElement>(null);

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
            tablist.setAttribute('aria-label', 'কোড ভাষা তুলনা');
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

        // 2. Attach copy-to-clipboard behavior
        const copyButtons = Array.from(
            root.querySelectorAll<HTMLButtonElement>('[data-copy-code]'),
        );

        for (const button of copyButtons) {
            let timer: number | undefined;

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
                    button.textContent = 'কপি হয়েছে';
                    window.clearTimeout(timer);
                    timer = window.setTimeout(() => {
                        button.textContent = 'কপি';
                    }, 1800);
                } catch {
                    button.textContent = 'ব্যর্থ';
                }
            };

            button.addEventListener('click', onCopy);
            cleanups.push(() => {
                window.clearTimeout(timer);
                button.removeEventListener('click', onCopy);
            });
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
                    theme: isDark ? 'dark' : 'default',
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
    }, [html]);

    return (
        <div
            ref={containerRef}
            className="prose-devpathshala"
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
}
