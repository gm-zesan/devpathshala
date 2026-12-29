import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowUpRight,
    BookText,
    Eye,
    FolderTree,
    LayoutDashboard,
    LayoutGrid,
    Lightbulb,
    Mail,
    Moon,
    RefreshCw,
    Settings,
    Sun,
} from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
} from '@/components/ui/sidebar';
import { useAppearance } from '@/hooks/use-appearance';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';
import type { SharedKbProps } from '@/types/kb';

type SidebarNavItem = NavItem & {
    exact?: boolean;
    matchPrefix?: string;
    external?: boolean;
};

const adminOverviewItems: SidebarNavItem[] = [
    {
        title: 'ড্যাশবোর্ড',
        href: '/admin',
        icon: LayoutDashboard,
        exact: true,
    },
];

const adminContentItems: SidebarNavItem[] = [
    {
        title: 'ট্র্যাক ও মডিউল',
        href: '/admin/tracks',
        icon: FolderTree,
    },
    {
        title: 'গাইড ও আর্টিকেল',
        href: '/admin/articles',
        icon: BookText,
    },
    {
        title: 'Quick Tips',
        href: '/admin/quick-tips',
        icon: Lightbulb,
    },
    {
        title: 'Subscribers',
        href: '/admin/subscribers',
        icon: Mail,
    },
];

const adminSystemItems: SidebarNavItem[] = [
    {
        title: 'KB Sync',
        href: '/admin/sync',
        icon: RefreshCw,
    },
    {
        title: 'প্রিভিউ',
        href: '/admin/preview',
        icon: Eye,
    },
    {
        title: 'Search Health',
        href: '/admin/search-health',
        icon: Activity,
    },
    {
        title: 'Settings',
        href: '/settings/profile',
        matchPrefix: '/settings',
        icon: Settings,
    },
];

const userNavItems: SidebarNavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
        exact: true,
    },
    {
        title: 'Settings',
        href: '/settings/profile',
        matchPrefix: '/settings',
        icon: Settings,
    },
];

export function AppSidebar() {
    const { props } = usePage<SharedKbProps>();
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const isAdmin = Boolean(props.auth?.user?.is_admin);
    const homeHref = isAdmin ? '/admin' : dashboard();

    const isItemActive = (item: SidebarNavItem) => {
        if (item.exact) {
            return isCurrentUrl(item.href);
        }
        if (item.matchPrefix) {
            return isCurrentOrParentUrl(item.matchPrefix);
        }

        return isCurrentOrParentUrl(item.href);
    };

    const renderGroup = (label: string, items: SidebarNavItem[]) => (
        <SidebarGroup className="px-2 py-1.5 group-data-[collapsible=icon]:px-1.5">
            <SidebarGroupLabel className="mb-1.5 h-auto px-2.5 text-[11px] font-medium tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
                {label}
            </SidebarGroupLabel>
            <SidebarMenu className="gap-0.5">
                {items.map((item) => {
                    const active = isItemActive(item);

                    return (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                asChild
                                isActive={active}
                                tooltip={{ children: item.title }}
                            >
                                <Link href={item.href} prefetch>
                                    {item.icon && <item.icon />}
                                    <span>{item.title}</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    );
                })}
            </SidebarMenu>
        </SidebarGroup>
    );

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader className="px-2 pt-3 pb-2 group-data-[collapsible=icon]:px-1.5">
                <div className="flex items-center justify-between gap-1 group-data-[collapsible=icon]:justify-center">
                    <SidebarMenu className="min-w-0 flex-1 group-data-[collapsible=icon]:flex-none">
                        <SidebarMenuItem>
                            <SidebarMenuButton
                                size="lg"
                                asChild
                                className="h-10 px-2 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50"
                                tooltip={{ children: 'DevPathshala Admin' }}
                            >
                                <Link href={homeHref} prefetch>
                                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
                                        <AppLogoIcon className="size-4" />
                                    </div>
                                    <div className="ml-1 flex min-w-0 flex-1 items-center gap-1.5 text-left group-data-[collapsible=icon]:hidden">
                                        <span className="truncate text-[13.5px] font-semibold tracking-tight text-zinc-950 dark:text-white">
                                            {props.appName || 'DevPathshala'}
                                        </span>
                                        {isAdmin && (
                                            <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                                                Admin
                                            </span>
                                        )}
                                    </div>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>

                    <SidebarTrigger
                        aria-label="সাইডবার টগল করো"
                        className="hidden size-7 shrink-0 text-zinc-500 group-data-[collapsible=icon]:hidden hover:bg-zinc-200/60 hover:text-zinc-900 md:inline-flex dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                    />
                </div>
            </SidebarHeader>

            <SidebarContent className="gap-1 py-1">
                {isAdmin ? (
                    <>
                        {renderGroup('OVERVIEW', adminOverviewItems)}
                        {renderGroup('CONTENT', adminContentItems)}
                        {renderGroup('SYSTEM', adminSystemItems)}
                        <SidebarGroup className="px-2 pt-0 pb-1.5 group-data-[collapsible=icon]:px-1.5">
                            <SidebarMenu>
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        tooltip={{ children: 'Public Site' }}
                                    >
                                        <Link href="/">
                                            <ArrowUpRight />
                                            <span>Public Site</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            </SidebarMenu>
                        </SidebarGroup>
                    </>
                ) : (
                    renderGroup('PLATFORM', userNavItems)
                )}
            </SidebarContent>

            <SidebarFooter className="border-t border-zinc-200/70 p-2 group-data-[collapsible=icon]:px-1.5 dark:border-zinc-800/80">
                <div className="flex items-center gap-1.5">
                    <div className="min-w-0 flex-1">
                        <NavUser />
                    </div>
                    <button
                        type="button"
                        onClick={() =>
                            updateAppearance(
                                resolvedAppearance === 'dark'
                                    ? 'light'
                                    : 'dark',
                            )
                        }
                        aria-label={
                            resolvedAppearance === 'dark'
                                ? 'লাইট থিম চালু করো'
                                : 'ডার্ক থিম চালু করো'
                        }
                        title={
                            resolvedAppearance === 'dark'
                                ? 'লাইট থিম চালু করো'
                                : 'ডার্ক থিম চালু করো'
                        }
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors group-data-[collapsible=icon]:hidden hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                    >
                        {resolvedAppearance === 'dark' ? (
                            <Sun className="size-4" />
                        ) : (
                            <Moon className="size-4" />
                        )}
                    </button>
                </div>
            </SidebarFooter>
        </Sidebar>
    );
}
