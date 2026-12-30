import { Link, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    BookText,
    FolderTree,
    GitBranch,
    LayoutDashboard,
    LayoutGrid,
    Lightbulb,
    Link2,
    Mail,
    Newspaper,
    RefreshCw,
    Send,
    Settings,
} from 'lucide-react';
import { motion } from 'motion/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { SPRING_TAB, useSafeReducedMotion } from '@/components/motion';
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
} from '@/components/ui/sidebar';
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
        title: 'Dashboard',
        href: '/admin',
        icon: LayoutDashboard,
        exact: true,
    },
];

const adminContentItems: SidebarNavItem[] = [
    {
        title: 'Tracks & Modules',
        href: '/admin/tracks',
        icon: FolderTree,
    },
    {
        title: 'Guides & Articles',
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
    {
        title: 'Newsletters',
        href: '/admin/newsletters',
        icon: Send,
    },
];

const adminSystemItems: SidebarNavItem[] = [
    {
        title: 'KB Sync',
        href: '/admin/sync',
        icon: RefreshCw,
    },
];

const adminDataItems: SidebarNavItem[] = [
    {
        title: 'Blog',
        href: '/admin/blog',
        matchPrefix: '/admin/blog',
        icon: Newspaper,
    },
    {
        title: 'Resources',
        href: '/admin/resources',
        icon: Link2,
    },
    {
        title: 'Releases',
        href: '/admin/releases',
        icon: GitBranch,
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
    const reducedMotion = useSafeReducedMotion();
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
            <SidebarGroupLabel className="mb-1.5 h-auto px-2.5 text-[11px] font-medium tracking-wider text-zinc-400 uppercase group-data-[collapsible=icon]:hidden dark:text-zinc-500">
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
                                className="relative isolate overflow-visible data-[active=true]:bg-transparent data-[active=true]:shadow-none data-[active=true]:ring-0 dark:data-[active=true]:bg-transparent dark:data-[active=true]:ring-0"
                            >
                                <Link href={item.href} prefetch>
                                    {active && (
                                        <motion.span
                                            aria-hidden="true"
                                            layoutId="admin-sidebar-active-pill"
                                            transition={
                                                reducedMotion
                                                    ? { duration: 0 }
                                                    : SPRING_TAB
                                            }
                                            style={{ borderRadius: 8 }}
                                            className="pointer-events-none absolute inset-0 -z-10 bg-white shadow-xs ring-1 ring-zinc-300/80 dark:bg-zinc-800 dark:ring-zinc-700"
                                        />
                                    )}
                                    {item.icon && (
                                        <item.icon className="relative z-10" />
                                    )}
                                    <span className="relative z-10 truncate group-data-[collapsible=icon]:hidden">
                                        {item.title}
                                    </span>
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
                                className="h-11 px-2 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50"
                                tooltip={{ children: 'DevPathshala Admin' }}
                            >
                                <Link href={homeHref} prefetch>
                                    <AppLogoIcon className="size-6 shrink-0 text-zinc-950 group-data-[collapsible=icon]:size-5 dark:text-white" />
                                    <div className="ml-1.5 flex min-w-0 flex-1 items-center gap-1.5 text-left group-data-[collapsible=icon]:hidden">
                                        <span className="truncate text-[15.5px] font-semibold tracking-tight text-zinc-950 dark:text-white">
                                            {props.appName || 'DevPathshala'}
                                        </span>
                                    </div>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </div>
            </SidebarHeader>

            <SidebarContent className="gap-1 py-1">
                {isAdmin ? (
                    <>
                        {renderGroup('OVERVIEW', adminOverviewItems)}
                        {renderGroup('CONTENT', adminContentItems)}
                        {renderGroup('DATA PAGES', adminDataItems)}
                        {renderGroup('SYSTEM', adminSystemItems)}
                        <SidebarGroup className="px-2 pt-0 pb-1.5 group-data-[collapsible=icon]:px-1.5">
                            <SidebarMenu>
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        asChild
                                        tooltip={{ children: 'Public Site' }}
                                    >
                                        <a
                                            href="/"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <ArrowUpRight />
                                            <span className="group-data-[collapsible=icon]:hidden">
                                                Public Site
                                            </span>
                                        </a>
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
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
