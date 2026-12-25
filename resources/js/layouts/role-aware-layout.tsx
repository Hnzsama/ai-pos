import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import AdminLayout from '@/layouts/admin-layout';
import AppLayout from '@/layouts/app-layout';
import SupplierLayout from '@/layouts/supplier-layout';
import TenantLayout from '@/layouts/tenant-layout';
import type { User } from '@/types/auth';

export default function RoleAwareLayout({ children }: { children: ReactNode }) {
    const { props } = usePage<{ auth?: { user?: User | null } }>();
    const role = props.auth?.user?.role;

    if (role === 'admin') {
        return <AdminLayout>{children}</AdminLayout>;
    }

    if (role === 'tenant') {
        return <TenantLayout>{children}</TenantLayout>;
    }

    if (role === 'supplier') {
        return <SupplierLayout>{children}</SupplierLayout>;
    }

    return <AppLayout>{children}</AppLayout>;
}
