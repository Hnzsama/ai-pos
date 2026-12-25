import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    CreditCard,
    LayoutGrid,
    Package,
    Store,
    Wallet,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavItem, User } from '@/types';

const adminNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: '/admin',
        icon: LayoutGrid,
    },
    {
        title: 'Tenant',
        href: '/admin/tenants',
        icon: Store,
    },
    {
        title: 'Paket Langganan',
        href: '/admin/plans',
        icon: Package,
    },
    {
        title: 'Subscription',
        href: '/admin/subscriptions',
        icon: CreditCard,
    },
    {
        title: 'Metode Pembayaran',
        href: '/admin/payment-methods',
        icon: Wallet,
    },
    {
        title: 'Monitoring AI',
        href: '/admin/ai-logs',
        icon: Activity,
    },
];

const defaultNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
];

export function AppSidebar() {
    const { props } = usePage<{ auth: { user: User } }>();
    const isAdmin = props.auth?.user?.role === 'admin';

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={isAdmin ? '/admin' : dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={isAdmin ? adminNavItems : defaultNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
