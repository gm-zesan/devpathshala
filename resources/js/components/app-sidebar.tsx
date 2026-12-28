import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    BookText,
    Eye,
    ExternalLink,
    FolderTree,
    LayoutDashboard,
    LayoutGrid,
    Lightbulb,
    RefreshCw,
} from 'lucide-react';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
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

const adminNavItems: Array<NavItem & { exact?: boolean }> = [
    {
        title: 'ড্যাশবোর্ড',
        href: '/admin',
        icon: LayoutDashboard,
        exact: true,
    },
    {
        title: 'আর্টিকেলসমূহ',
        href: '/admin/articles',
        icon: BookText,
    },
    {
        title: 'Quick Tips',
        href: '/admin/quick-tips',
        icon: Lightbulb,
    },
    {
        title: 'ট্র্যাক ও মডিউল',
        href: '/admin/tracks',
        icon: FolderTree,
    },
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
];

const userNavItems: Array<NavItem & { exact?: boolean }> = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
        exact: true,
    },
];

export function AppSidebar() {
    const { props } = usePage<SharedKbProps>();
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const isAdmin = Boolean(props.auth?.user?.is_admin);
    const items = isAdmin ? adminNavItems : userNavItems;
    const homeHref = isAdmin ? '/admin' : dashboard();

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={homeHref} prefetch>
                                <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-sidebar-primary font-mono text-xs font-semibold text-sidebar-primary-foreground">
                                    DP
                                </div>
                                <div className="ml-1 grid flex-1 text-left text-sm">
                                    <span className="truncate leading-tight font-semibold">
                                        {props.appName || 'DevPathshala'}
                                    </span>
                                    {isAdmin && (
                                        <span className="truncate font-mono text-[11px] text-muted-foreground">
                                            Admin Panel
                                        </span>
                                    )}
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup className="px-2 py-0 group-data-[collapsible=icon]:px-1.5">
                    <SidebarGroupLabel>
                        {isAdmin ? 'কনটেন্ট ও সিস্টেম' : 'Platform'}
                    </SidebarGroupLabel>
                    <SidebarMenu>
                        {items.map((item) => {
                            const active = item.exact
                                ? isCurrentUrl(item.href)
                                : isCurrentOrParentUrl(item.href);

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
            </SidebarContent>

            <SidebarFooter>
                <SidebarGroup className="group-data-[collapsible=icon]:p-0">
                    <SidebarGroupContent>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    asChild
                                    tooltip={{ children: 'View Public Site' }}
                                >
                                    <Link href="/">
                                        <ExternalLink className="h-4 w-4" />
                                        <span>সাইট দেখো</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
