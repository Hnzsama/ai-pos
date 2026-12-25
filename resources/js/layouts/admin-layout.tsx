import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    CreditCard,
    Crown,
    History,
    LayoutDashboard,
    LogOut,
    Megaphone,
    Menu,
    PanelLeftClose,
    PanelLeftOpen,
    ReceiptText,
    ScanLine,
    Server,
    Settings,
    ShieldCheck,
    Store,
    Truck,
    Users,
    Wallet,
} from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { cn } from '@/lib/utils';
import { logout } from '@/routes';
import type { User } from '@/types/auth';

type SharedProps = {
    auth: { user: User };
    name?: string;
};

const navGroups = [
    {
        label: 'Utama',
        items: [
            { title: 'Dashboard', href: '/admin', icon: LayoutDashboard },
            { title: 'Tenant Toko', href: '/admin/tenants', icon: Store },
            { title: 'Supplier Grosir', href: '/admin/suppliers', icon: Truck },
            { title: 'Pengguna', href: '/admin/users', icon: Users },
        ],
    },
    {
        label: 'Langganan & Biaya',
        items: [
            { title: 'Langganan', href: '/admin/subscriptions', icon: CreditCard },
            { title: 'Invoice Platform', href: '/admin/invoices', icon: ReceiptText },
            { title: 'Laporan SaaS', href: '/admin/reports', icon: BarChart3 },
            { title: 'Paket AI', href: '/admin/plans', icon: Crown },
            { title: 'Metode Pembayaran', href: '/admin/payment-methods', icon: Wallet },
        ],
    },
    {
        label: 'Sistem & Monitoring',
        items: [
            { title: 'Pengumuman', href: '/admin/announcements', icon: Megaphone },
            { title: 'Log Scan AI', href: '/admin/ai-logs', icon: ScanLine },
            { title: 'Log Aktivitas', href: '/admin/audit-logs', icon: History },
            { title: 'Status Sistem', href: '/admin/system', icon: Server },
        ],
    },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
    useFlashToast();
    const page = usePage<SharedProps>();
    const { props } = page;
    const currentUrl = page.url;

    const [collapsed, setCollapsed] = useState(false);
    const [sheetOpen, setSheetOpen] = useState(false);

    useEffect(() => {
        try {
            if (window.localStorage.getItem('admin-sidebar-collapsed') === '1') {
                setCollapsed(true);
            }
        } catch {
            // ignore
        }
    }, []);

    const toggleSidebar = () => {
        setCollapsed((prev) => {
            const next = !prev;
            try {
                window.localStorage.setItem('admin-sidebar-collapsed', next ? '1' : '0');
            } catch {
                // ignore
            }
            return next;
        });
    };

    const isActive = (href: string): boolean => {
        if (href === '/admin') {
            return currentUrl === '/admin' || currentUrl === '/admin/';
        }
        return currentUrl.startsWith(href);
    };

    const renderNavContent = (isCollapsedView: boolean, onNavigate?: () => void) => (
        <nav className={cn('flex-1 overflow-y-auto', isCollapsedView ? 'space-y-2 p-2' : 'space-y-4 p-3')}>
            {navGroups.map((group) => (
                <div key={group.label} className="space-y-1">
                    {!isCollapsedView && (
                        <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                            {group.label}
                        </p>
                    )}
                    {group.items.map((item) => {
                        const active = isActive(item.href);
                        return (
                            <Button
                                key={item.href}
                                asChild
                                variant="ghost"
                                title={isCollapsedView ? item.title : undefined}
                                className={cn(
                                    'relative h-9 w-full rounded-lg text-[13px] font-medium transition-colors',
                                    isCollapsedView
                                        ? 'justify-center px-0'
                                        : 'justify-start gap-2.5 px-2.5',
                                    active
                                        ? 'bg-primary/12 font-semibold text-primary hover:bg-primary/15 hover:text-primary'
                                        : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                                )}
                            >
                                <Link href={item.href} aria-label={item.title} onClick={onNavigate}>
                                    {active && (
                                        <span className="absolute left-0 h-5 w-[3px] rounded-r-full bg-primary" />
                                    )}
                                    <item.icon
                                        className={cn('size-4 shrink-0', active && 'text-primary')}
                                        strokeWidth={active ? 2.2 : 1.8}
                                    />
                                    {!isCollapsedView && (
                                        <span className="flex-1 truncate text-left">
                                            {item.title}
                                        </span>
                                    )}
                                </Link>
                            </Button>
                        );
                    })}
                </div>
            ))}
        </nav>
    );

    const user = props.auth?.user;

    return (
        <div className="min-h-screen bg-muted/30 text-foreground">
            {/* Desktop Sidebar */}
            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-30 hidden flex-col border-r bg-background transition-all duration-200 lg:flex',
                    collapsed ? 'w-[68px]' : 'w-60',
                )}
            >
                <div
                    className={cn(
                        'flex h-14 shrink-0 items-center border-b',
                        collapsed ? 'justify-center px-2' : 'gap-2.5 px-4',
                    )}
                >
                    <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                            <ShieldCheck className="size-4.5" />
                        </div>
                        {!collapsed && (
                            <div className="min-w-0">
                                <p className="truncate text-sm font-bold leading-tight tracking-tight">
                                    Inventrack
                                </p>
                                <p className="truncate text-[10px] text-muted-foreground">
                                    Super Admin
                                </p>
                            </div>
                        )}
                    </Link>
                </div>

                {renderNavContent(collapsed)}

                <div className={cn('border-t', collapsed ? 'p-2' : 'p-3')}>
                    <div
                        className={cn(
                            'flex items-center rounded-lg',
                            collapsed ? 'flex-col gap-1.5 py-0.5' : 'gap-2 px-1 py-0.5',
                        )}
                    >
                        <Avatar className="size-8 shrink-0 border" title={user?.name}>
                            <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
                                {(user?.name ?? 'AD').slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        {!collapsed && (
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold leading-tight">
                                    {user?.name}
                                </p>
                                <p className="truncate text-[10px] text-muted-foreground">
                                    {user?.email}
                                </p>
                            </div>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 shrink-0 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label="Keluar"
                            title="Keluar"
                            onClick={() => router.post(logout().url)}
                        >
                            <LogOut className="size-3.5" />
                        </Button>
                    </div>
                </div>
            </aside>

            {/* Main Content (No mobile bottom nav) */}
            <div
                className={cn(
                    'flex min-h-screen min-w-0 flex-col transition-all duration-200',
                    collapsed ? 'lg:pl-[68px]' : 'lg:pl-60',
                )}
            >
                <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b bg-background/95 px-4 backdrop-blur-md">
                    <div className="flex min-w-0 items-center gap-2">
                        {/* Desktop sidebar collapse toggle */}
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="hidden size-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground lg:inline-flex"
                            aria-label={collapsed ? 'Perluas sidebar' : 'Kecilkan sidebar'}
                            onClick={toggleSidebar}
                        >
                            {collapsed ? (
                                <PanelLeftOpen className="size-4" />
                            ) : (
                                <PanelLeftClose className="size-4" />
                            )}
                        </Button>

                        {/* Compact Sheet trigger on smaller screens (no bottom nav) */}
                        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                            <SheetTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-8 shrink-0 rounded-lg lg:hidden"
                                    aria-label="Buka menu"
                                >
                                    <Menu className="size-4" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="left" className="w-64 p-0">
                                <SheetHeader className="border-b px-4 py-3 text-left">
                                    <SheetTitle className="flex items-center gap-2 text-sm">
                                        <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                            <ShieldCheck className="size-4" />
                                        </span>
                                        Inventrack Admin
                                    </SheetTitle>
                                </SheetHeader>
                                {renderNavContent(false, () => setSheetOpen(false))}
                            </SheetContent>
                        </Sheet>

                        <Link href="/admin" className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-sm font-bold tracking-tight">
                                Panel Platform
                            </span>
                            <Badge
                                variant="secondary"
                                className="h-5 rounded-full bg-primary/10 px-2 text-[10px] font-medium text-primary"
                            >
                                Admin
                            </Badge>
                        </Link>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <ThemeToggle />
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-9 rounded-full"
                                    aria-label="Menu akun"
                                >
                                    <Avatar className="size-8 border">
                                        <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
                                            {(user?.name ?? 'AD').slice(0, 2).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuLabel>
                                    <p className="text-xs font-semibold">{user?.name}</p>
                                    <p className="text-[11px] font-normal text-muted-foreground">
                                        {user?.email}
                                    </p>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href="/settings/profile">Pengaturan Akun</Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    className="text-destructive focus:text-destructive"
                                    onClick={() => router.post(logout().url)}
                                >
                                    <LogOut className="mr-2 size-3.5" />
                                    Keluar
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-5">{children}</main>
            </div>
        </div>
    );
}
