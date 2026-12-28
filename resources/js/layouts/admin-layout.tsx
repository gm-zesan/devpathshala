import type { ReactNode } from 'react';
import { useCurrentUrl } from '@/hooks/use-current-url';
import AppSidebarLayout from '@/layouts/app/app-sidebar-layout';
import type { BreadcrumbItem } from '@/types';

function buildAdminBreadcrumbs(pathname: string): BreadcrumbItem[] {
    const items: BreadcrumbItem[] = [{ title: 'Admin', href: '/admin' }];

    if (pathname === '/admin') {
        items.push({ title: 'ড্যাশবোর্ড', href: '/admin' });
        return items;
    }

    if (pathname.startsWith('/admin/articles')) {
        items.push({ title: 'আর্টিকেলসমূহ', href: '/admin/articles' });
        if (pathname.endsWith('/edit')) {
            items.push({ title: 'এডিট', href: pathname });
        } else if (pathname !== '/admin/articles') {
            items.push({ title: 'বিস্তারিত', href: pathname });
        }
        return items;
    }

    if (pathname.startsWith('/admin/quick-tips')) {
        items.push({ title: 'Quick Tips', href: '/admin/quick-tips' });
        return items;
    }

    if (pathname.startsWith('/admin/tracks')) {
        items.push({ title: 'ট্র্যাক ও মডিউল', href: '/admin/tracks' });
        return items;
    }

    if (pathname.startsWith('/admin/sync')) {
        items.push({ title: 'KB Sync', href: '/admin/sync' });
        if (pathname !== '/admin/sync') {
            items.push({ title: 'রান লগ', href: pathname });
        }
        return items;
    }

    if (pathname.startsWith('/admin/preview')) {
        items.push({ title: 'প্রিভিউ', href: '/admin/preview' });
        return items;
    }

    if (pathname.startsWith('/admin/search-health')) {
        items.push({ title: 'Search Health', href: '/admin/search-health' });
        return items;
    }

    return items;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
    const { currentUrl } = useCurrentUrl();
    const breadcrumbs = buildAdminBreadcrumbs(currentUrl);

    return (
        <AppSidebarLayout breadcrumbs={breadcrumbs}>
            <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                {children}
            </div>
        </AppSidebarLayout>
    );
}
