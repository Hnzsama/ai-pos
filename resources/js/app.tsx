import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AdminLayout from '@/layouts/admin-layout';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import RoleAwareLayout from '@/layouts/role-aware-layout';
import SettingsLayout from '@/layouts/settings/layout';
import SupplierLayout from '@/layouts/supplier-layout';
import TenantLayout from '@/layouts/tenant-layout';

const appName = import.meta.env.VITE_APP_NAME || 'Inventrack';

void createInertiaApp({
    title: (title) => {
        if (!title) return appName;
        return title.toLowerCase().includes(appName.toLowerCase()) ? title : `${title} - ${appName}`;
    },
    layout: (name) => {
        switch (true) {
            case name === 'welcome' || name.startsWith('public/'):
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('admin/'):
                return AdminLayout;
            case name.startsWith('tenant/'):
                return TenantLayout;
            case name.startsWith('supplier/'):
                return SupplierLayout;
            case name.startsWith('orders/'):
                return RoleAwareLayout;
            case name.startsWith('settings/'):
                return [RoleAwareLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: 'var(--primary)',
    },
});

initializeTheme();
