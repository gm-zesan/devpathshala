import { createInertiaApp } from '@inertiajs/react';
import createServer from '@inertiajs/react/server';
import { MotionConfig } from 'motion/react';
import ReactDOMServer from 'react-dom/server';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import AdminLayout from '@/layouts/admin-layout';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import PublicLayout from '@/layouts/public-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'DevPathshala';

createServer((page) =>
    createInertiaApp({
        page,
        render: ReactDOMServer.renderToString,
        title: (title) => {
            if (!title) return appName;
            return title.includes(appName) ? title : `${title} | ${appName}`;
        },
        resolve: (name) => {
            const pages = import.meta.glob<{ default: React.ComponentType }>(
                './pages/**/*.tsx',
                { eager: true },
            );

            return pages[`./pages/${name}.tsx`];
        },
        setup({ App, props }) {
            return (
                <MotionConfig reducedMotion="user">
                    <TooltipProvider delayDuration={0}>
                        <App {...props} />
                        <Toaster />
                    </TooltipProvider>
                </MotionConfig>
            );
        },
        layout: (name) => {
            switch (true) {
                case name === 'welcome':
                    return null;
                case name.startsWith('public/') ||
                    name.startsWith('data/') ||
                    name.startsWith('errors/'):
                    return PublicLayout;
                case name.startsWith('admin/'):
                    return AdminLayout;
                case name.startsWith('auth/'):
                    return AuthLayout;
                case name.startsWith('settings/'):
                    return [AppLayout, SettingsLayout];
                default:
                    return AppLayout;
            }
        },
    }),
);
