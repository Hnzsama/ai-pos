import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Bell,
    Boxes,
    Camera,
    ClipboardCheck,
    Crown,
    LayoutDashboard,
    LogOut,
    Menu,
    Package,
    PanelLeftClose,
    PanelLeftOpen,
    Receipt,
    ReceiptText,
    Settings,
    ShoppingCart,
    Store,
    Tag,
    Truck,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from '@/components/ui/drawer';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { cn } from '@/lib/utils';
import type { SubscriptionSummary, TenantSummary, User } from '@/types/auth';

type SharedProps = {
    auth: { user: User };
    tenant: TenantSummary | null;
    subscription: SubscriptionSummary | null;
    unreadNotificationsCount: number;
    lowStockCount: number;
    pendingInvoicesCount: number;
};

const desktopNavGroups = [
    {
        label: 'Utama',
        items: [
            { title: 'Beranda', href: '/tenant', icon: LayoutDashboard },
            { title: 'Kasir POS', href: '/tenant/pos', icon: ShoppingCart },
            { title: 'Stok & AI Scan', href: '/tenant/stock', icon: Camera },
        ],
    },
    {
        label: 'Inventori',
        items: [
            { title: 'Produk & Jasa', href: '/tenant/products', icon: Package },
            { title: 'Kategori & Satuan', href: '/tenant/categories', icon: Tag },
            { title: 'Supplier & WA', href: '/tenant/suppliers', icon: Truck },
            { title: 'Pesanan PO', href: '/tenant/orders', icon: ReceiptText },
            { title: 'Stok Opname', href: '/tenant/opname', icon: ClipboardCheck },
        ],
    },
    {
        label: 'Keuangan',
        items: [
            { title: 'Pengeluaran', href: '/tenant/expenses', icon: Receipt },
            { title: 'Laporan', href: '/tenant/reports', icon: BarChart3 },
        ],
    },
    {
        label: 'Sistem',
        items: [
            { title: 'Notifikasi', href: '/tenant/notifications', icon: Bell },
            { title: 'Tagihan', href: '/tenant/invoices', icon: ReceiptText },
            { title: 'Langganan AI', href: '/tenant/subscription', icon: Crown },
            { title: 'Pengaturan Toko', href: '/tenant/settings/store', icon: Settings },
        ],
    },
];

const mobileBottomNav = [
    { title: 'Beranda', href: '/tenant', icon: LayoutDashboard },
    { title: 'Kasir', href: '/tenant/pos', icon: ShoppingCart },
    { title: 'Scan AI', href: '/tenant/stock', icon: Camera },
    { title: 'Produk', href: '/tenant/products', icon: Package },
];

export default function TenantLayout({ children }: { children: ReactNode }) {
    useFlashToast();
    const { url, props } = usePage<SharedProps>();
    const [moreOpen, setMoreOpen] = useState(false);
    const [collapsed, setCollapsed] = useState<boolean>(() => {
        if (typeof window === 'undefined') return false;
        return window.localStorage.getItem('tenant-sidebar-collapsed') === 'true';
    });

    const toggleSidebar = () => {
        setCollapsed((prev) => {
            const next = !prev;
            window.localStorage.setItem('tenant-sidebar-collapsed', String(next));
            return next;
        });
    };

    const tenant = props.tenant;
    const subscription = props.subscription;
    const unreadCount = props.unreadNotificationsCount ?? 0;
    const lowStockCount = props.lowStockCount ?? 0;
    const pendingInvoicesCount = props.pendingInvoicesCount ?? 0;
    const alertBadge = unreadCount > 0 ? unreadCount : lowStockCount;

    const isActive = (href: string) =>
        href === '/tenant' ? url === '/tenant' : url.startsWith(href);

    return (
        <div className="min-h-screen overflow-x-clip bg-muted/40">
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
                    <div
                        className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs"
                        title={tenant?.name ?? 'Toko Saya'}
                    >
                        <Store className="size-4.5" />
                    </div>
                    {!collapsed && (
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold leading-tight tracking-tight">
                                {tenant?.name ?? 'Toko Saya'}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-primary">
                                <Crown className="size-3 shrink-0" />
                                <span className="truncate">
                                    {subscription?.plan_name ?? 'Free / Basic'}
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                <nav className={cn('flex-1 overflow-y-auto py-3', collapsed ? 'space-y-2 px-2' : 'space-y-4 px-2.5')}>
                    {desktopNavGroups.map((group, groupIdx) => (
                        <div key={group.label} className="space-y-0.5">
                            {collapsed ? (
                                groupIdx > 0 && <Separator className="my-2" />
                            ) : (
                                <p className="mb-1 px-2.5 text-[10px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
                                    {group.label}
                                </p>
                            )}
                            {group.items.map((item) => {
                                const active = isActive(item.href);
                                const showAlertBadge = item.href === '/tenant/notifications' && alertBadge > 0;
                                const showInvoiceBadge = item.href === '/tenant/invoices' && pendingInvoicesCount > 0;

                                return (
                                    <Button
                                        key={item.href}
                                        asChild
                                        variant="ghost"
                                        title={collapsed ? item.title : undefined}
                                        className={cn(
                                            'relative h-9 w-full rounded-lg text-[13px] font-medium transition-colors',
                                            collapsed ? 'justify-center px-0' : 'justify-start gap-2.5 px-2.5',
                                            active
                                                ? 'bg-primary/12 font-semibold text-primary hover:bg-primary/15 hover:text-primary/80   '
                                                : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                                        )}
                                    >
                                        <Link href={item.href} aria-label={item.title}>
                                            {active && (
                                                <span className="absolute left-0 h-5 w-[3px] rounded-r-full bg-primary" />
                                            )}
                                            <item.icon
                                                className={cn(
                                                    'size-4 shrink-0',
                                                    active && 'text-primary ',
                                                )}
                                                strokeWidth={active ? 2.2 : 1.8}
                                            />
                                            {!collapsed && (
                                                <span className="flex-1 truncate text-left">
                                                    {item.title}
                                                </span>
                                            )}
                                            {showAlertBadge &&
                                                (collapsed ? (
                                                    <span className="absolute top-1.5 right-2 size-2 rounded-full bg-destructive" />
                                                ) : (
                                                    <Badge
                                                        variant="destructive"
                                                        className="h-4.5 min-w-4.5 justify-center rounded-full px-1.5 text-[10px]"
                                                    >
                                                        {alertBadge > 9 ? '9+' : alertBadge}
                                                    </Badge>
                                                ))}
                                            {showInvoiceBadge &&
                                                (collapsed ? (
                                                    <span className="absolute top-1.5 right-2 size-2 rounded-full bg-amber-500" />
                                                ) : (
                                                    <Badge className="h-4.5 min-w-4.5 justify-center rounded-full bg-amber-500 px-1.5 text-[10px] text-white hover:bg-amber-500">
                                                        {pendingInvoicesCount > 9 ? '9+' : pendingInvoicesCount}
                                                    </Badge>
                                                ))}
                                        </Link>
                                    </Button>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                <div className={cn('space-y-2.5 border-t', collapsed ? 'p-2' : 'p-3')}>
                    {collapsed ? (
                        <Button
                            asChild
                            variant="outline"
                            size="icon"
                            title={`Kuota AI: ${subscription?.is_unlimited_ai ? 'Unlimited' : subscription?.ai_quota_limit ? `${subscription.ai_quota_remaining ?? 0}/${subscription.ai_quota_limit}` : 'Nonaktif'}`}
                            className="mx-auto flex size-9 rounded-lg border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
                        >
                            <Link href="/tenant/subscription">
                                <Crown className="size-4" />
                            </Link>
                        </Button>
                    ) : (
                        <Link
                            href="/tenant/subscription"
                            className="block space-y-2 rounded-xl border bg-muted/30 p-3 transition-colors hover:border-primary/40 hover:bg-muted/50"
                        >
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="flex items-center gap-1.5 font-semibold text-foreground">
                                    <Crown className="size-3.5 text-primary" />
                                    Kuota AI
                                </span>
                                <span className="text-[11px] font-semibold text-primary">
                                    {subscription?.is_unlimited_ai
                                        ? 'Unlimited'
                                        : subscription?.ai_quota_limit
                                          ? `${subscription.ai_quota_remaining ?? 0}/${subscription.ai_quota_limit}`
                                          : 'Nonaktif'}
                                </span>
                            </div>
                            {!subscription?.is_unlimited_ai && (subscription?.ai_quota_limit ?? 0) > 0 && (
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full rounded-full bg-primary transition-all"
                                        style={{
                                            width: `${Math.min(
                                                100,
                                                Math.max(
                                                    0,
                                                    ((subscription?.ai_quota_remaining ?? 0) /
                                                        Math.max(1, subscription?.ai_quota_limit ?? 1)) *
                                                        100,
                                                ),
                                            )}%`,
                                        }}
                                    />
                                </div>
                            )}
                            <p className="text-[10px] text-muted-foreground">
                                {subscription?.is_unlimited_ai
                                    ? 'Scan kamera tanpa batas'
                                    : (subscription?.ai_quota_limit ?? 0) > 0
                                      ? `Terpakai ${subscription?.ai_quota_used ?? 0} scan bulan ini`
                                      : 'Upgrade untuk fitur scan AI'}
                            </p>
                        </Link>
                    )}

                    <div
                        className={cn(
                            'flex items-center rounded-lg',
                            collapsed ? 'flex-col gap-1.5 py-0.5' : 'gap-2 px-1 py-0.5',
                        )}
                    >
                        <Avatar className="size-8 shrink-0 border" title={props.auth?.user?.name}>
                            <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
                                {(props.auth?.user?.name ?? 'U').slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        {!collapsed && (
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold leading-tight">
                                    {props.auth?.user?.name}
                                </p>
                                <p className="truncate text-[10px] text-muted-foreground">
                                    {props.auth?.user?.email}
                                </p>
                            </div>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 shrink-0 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label="Keluar"
                            title="Keluar"
                            onClick={() => router.post('/logout')}
                        >
                            <LogOut className="size-4" />
                        </Button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div
                className={cn(
                    'flex min-h-screen min-w-0 flex-col transition-all duration-200',
                    collapsed ? 'lg:pl-[68px]' : 'lg:pl-60',
                )}
            >
                {/* Crisp App Top Navbar */}
                <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b bg-background/95 px-3.5 backdrop-blur-md sm:px-5">
                    <div className="flex min-w-0 items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="hidden size-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground lg:inline-flex"
                            aria-label={collapsed ? 'Perluas sidebar' : 'Kecilkan sidebar'}
                            title={collapsed ? 'Perluas sidebar' : 'Kecilkan sidebar'}
                            onClick={toggleSidebar}
                        >
                            {collapsed ? (
                                <PanelLeftOpen className="size-4" />
                            ) : (
                                <PanelLeftClose className="size-4" />
                            )}
                        </Button>
                        <Link
                            href="/tenant"
                            className="flex min-w-0 items-center gap-2.5"
                        >
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground lg:hidden">
                                {(tenant?.name ?? 'TK').slice(0, 2).toUpperCase()}
                            </div>
                            <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate text-sm font-bold tracking-tight">
                                    {tenant?.name ?? 'Toko Saya'}
                                </span>
                                <Badge
                                    variant="secondary"
                                    className="hidden h-5 rounded-full bg-primary/10 px-2 text-[10px] font-medium text-primary sm:inline-flex"
                                >
                                    {subscription?.plan_name ?? 'Basic'}
                                </Badge>
                            </div>
                        </Link>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <ThemeToggle />
                        <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="relative size-9 rounded-full bg-muted/60 hover:bg-muted"
                            aria-label="Notifikasi"
                        >
                            <Link href="/tenant/notifications">
                                <Bell className="size-4" />
                                {alertBadge > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
                                        {alertBadge > 9 ? '9+' : alertBadge}
                                    </span>
                                )}
                            </Link>
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-9 rounded-full p-0"
                                    aria-label="Menu akun"
                                >
                                    <Avatar className="size-8 border">
                                        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                                            {(props.auth?.user?.name ?? 'U').slice(0, 2).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuLabel className="font-normal">
                                    <p className="truncate text-sm font-semibold">
                                        {props.auth?.user?.name}
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {subscription?.plan_name ?? 'Free / Basic'}
                                    </p>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href="/tenant/settings/store">
                                        <Settings className="mr-2 size-4" />
                                        Pengaturan Toko
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href="/tenant/invoices">
                                        <ReceiptText className="mr-2 size-4" />
                                        Tagihan
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href="/tenant/subscription">
                                        <Crown className="mr-2 size-4" />
                                        Langganan AI
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href="/settings/profile">
                                        <Boxes className="mr-2 size-4" />
                                        Profil Akun
                                    </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={() => router.post('/logout')}
                                    className="text-destructive focus:text-destructive"
                                >
                                    <LogOut className="mr-2 size-4" />
                                    Keluar
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                <main className="w-full min-w-0 flex-1 overflow-x-clip p-3 pb-20 sm:p-4 lg:pb-6">
                    {children}
                </main>
            </div>

            {/* Clean Uniform Mobile Bottom Navigation Bar */}
            <nav
                aria-label="Navigasi Mobile"
                className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur-md lg:hidden"
            >
                <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-stretch">
                    {mobileBottomNav.map((item) => {
                        const active = isActive(item.href);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'relative flex min-h-11 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                                    active
                                        ? 'text-primary '
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {active && (
                                    <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />
                                )}
                                <item.icon
                                    className="size-5"
                                    strokeWidth={active ? 2.25 : 1.75}
                                />
                                <span className={cn('truncate', active && 'font-semibold')}>
                                    {item.title}
                                </span>
                            </Link>
                        );
                    })}

                    <Drawer open={moreOpen} onOpenChange={setMoreOpen}>
                        <DrawerTrigger asChild>
                            <Button
                                variant="ghost"
                                className="relative flex h-full min-h-11 flex-col items-center justify-center gap-1 rounded-none text-[11px] font-medium text-muted-foreground hover:bg-transparent hover:text-foreground"
                            >
                                <Menu className="size-5" strokeWidth={1.75} />
                                <span>Lainnya</span>
                            </Button>
                        </DrawerTrigger>
                        <DrawerContent>
                            <DrawerHeader className="text-left">
                                <DrawerTitle>Menu Toko</DrawerTitle>
                                <DrawerDescription>
                                    {tenant?.name ?? 'Toko Anda'}
                                </DrawerDescription>
                            </DrawerHeader>
                            <div className="grid grid-cols-2 gap-2 px-4 pb-5">
                                {[
                                    { title: 'Kategori & Satuan', href: '/tenant/categories', icon: Tag },
                                    { title: 'Supplier & WA', href: '/tenant/suppliers', icon: Truck },
                                    { title: 'Stok Opname', href: '/tenant/opname', icon: ClipboardCheck },
                                    { title: 'Pengeluaran', href: '/tenant/expenses', icon: Receipt },
                                    { title: 'Laporan', href: '/tenant/reports', icon: BarChart3 },
                                    { title: 'Notifikasi', href: '/tenant/notifications', icon: Bell },
                                    { title: 'Tagihan', href: '/tenant/invoices', icon: ReceiptText },
                                    { title: 'Langganan AI', href: '/tenant/subscription', icon: Crown },
                                    { title: 'Pengaturan Toko', href: '/tenant/settings/store', icon: Settings },
                                    { title: 'Profil Akun', href: '/settings/profile', icon: Boxes },
                                ].map((item) => (
                                    <Button
                                        key={item.href}
                                        asChild
                                        variant={isActive(item.href) ? 'secondary' : 'outline'}
                                        className="h-11 justify-start gap-2 rounded-lg text-xs"
                                        onClick={() => setMoreOpen(false)}
                                    >
                                        <Link href={item.href}>
                                            <item.icon className="size-4 shrink-0 text-primary" />
                                            <span className="truncate">{item.title}</span>
                                        </Link>
                                    </Button>
                                ))}
                            </div>
                            <Separator />
                            <div className="p-4">
                                <Button
                                    variant="destructive"
                                    className="h-10 w-full gap-2 rounded-lg"
                                    onClick={() => router.post('/logout')}
                                >
                                    <LogOut className="size-4" />
                                    Keluar
                                </Button>
                            </div>
                        </DrawerContent>
                    </Drawer>
                </div>
            </nav>
        </div>
    );
}
