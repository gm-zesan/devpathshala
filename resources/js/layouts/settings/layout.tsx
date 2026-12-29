import { Link } from '@inertiajs/react';
import { Palette, Shield, User } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profile',
        href: edit(),
        icon: User,
    },
    {
        title: 'Security',
        href: editSecurity(),
        icon: Shield,
    },
    {
        title: 'Appearance',
        href: editAppearance(),
        icon: Palette,
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <div className="w-full">
            <header className="mb-8 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
                <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                    Account & Settings
                </h1>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    Manage your profile details, password security, and theme
                    preferences.
                </p>
            </header>

            <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
                <aside className="w-full shrink-0 lg:w-52">
                    <nav
                        className="flex flex-row gap-1 overflow-x-auto lg:flex-col"
                        aria-label="Settings"
                    >
                        {sidebarNavItems.map((item, index) => {
                            const active = isCurrentOrParentUrl(item.href);

                            return (
                                <Link
                                    key={`${toUrl(item.href)}-${index}`}
                                    href={item.href}
                                    className={cn(
                                        'inline-flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                                        active
                                            ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800/80 dark:text-white'
                                            : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white',
                                    )}
                                >
                                    {item.icon && (
                                        <item.icon className="size-4 shrink-0" />
                                    )}
                                    <span>{item.title}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </aside>

                <div className="min-w-0 flex-1">
                    <section className="max-w-2xl [&>:not(.sr-only)+:not(.sr-only)]:mt-8 [&>:not(.sr-only)+:not(.sr-only)]:border-t [&>:not(.sr-only)+:not(.sr-only)]:border-zinc-200/70 [&>:not(.sr-only)+:not(.sr-only)]:pt-8 dark:[&>:not(.sr-only)+:not(.sr-only)]:border-zinc-800">
                        {children}
                    </section>
                </div>
            </div>
        </div>
    );
}
