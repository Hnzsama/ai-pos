import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    BarChart3,
    Bell,
    Camera,
    ClipboardList,
    Crown,
    LayoutGrid,
    Lock,
    LogOut,
    MoreHorizontal,
    Package,
    PanelLeftClose,
    PanelLeftOpen,
    ReceiptText,
    Settings,
    Store,
    Tag,
    Truck,
    Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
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
import { Separator } from '@/components/ui/separator';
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
import type { SubscriptionSummary, SupplierProfileSummary, User } from '@/types/auth';

type SharedProps = {
    auth: { user: User };
    supplier: SupplierProfileSummary | null;
    subscription?: SubscriptionSummary | null;
    lowStockCount?: number;
};

const navGroups = [
    {
        label: 'Utama',
        items: [
            { title: 'Beranda', href: '/supplier', icon: LayoutGrid },
            { title: 'Pesanan Masuk', href: '/supplier/orders', icon: ClipboardList },
        ],
    },
    {
        label: 'Usaha',
        items: [
            { title: 'Katalog Grosir', href: '/supplier/catalog', icon: Package },
            { title: 'Kategori & Satuan', href: '/supplier/categories', icon: Tag },
            { title: 'Stok & AI Scan', href: '/supplier/stock-in', icon: Camera },
            { title: 'Toko Langganan', href: '/supplier/stores', icon: Store },
        ],
    },
    {
        label: 'Keuangan',
        items: [
            { title: 'Tagihan & Tempo', href: '/supplier/invoices', icon: ReceiptText },
            { title: 'Metode Pembayaran', href: '/supplier/payment-methods', icon: Wallet },
            { title: 'Laporan', href: '/supplier/reports', icon: BarChart3 },
        ],
    },
    {
        label: 'Sistem',
        items: [
            { title: 'Langganan AI', href: '/supplier/subscription', icon: Crown },
            { title: 'Profil Supplier', href: '/supplier/settings/profile', icon: Settings },
        ],
    },
];

const mobileBottomNav = [
    { title: 'Beranda', href: '/supplier', icon: LayoutGrid },
    { title: 'Pesanan', href: '/supplier/orders', icon: ClipboardList },
    { title: 'Katalog', href: '/supplier/catalog', icon: Package },
    { title: 'Toko', href: '/supplier/stores', icon: Store },
];

const mobileMoreItems = [
    { title: 'Kategori & Satuan', href: '/supplier/categories', icon: Tag },
    { title: 'Stok & AI Scan', href: '/supplier/stock-in', icon: Camera },
    { title: 'Langganan AI', href: '/supplier/subscription', icon: Crown },
    { title: 'Tagihan & Tempo', href: '/supplier/invoices', icon: ReceiptText },
    { title: 'Metode Pembayaran', href: '/supplier/payment-methods', icon: Wallet },
    { title: 'Laporan Supplier', href: '/supplier/reports', icon: BarChart3 },
    { title: 'Profil Supplier', href: '/supplier/settings/profile', icon: Settings },
];

export default function SupplierLayout({ children }: { children: ReactNode }) {
    useFlashToast();
    const page = usePage<SharedProps>();
    const { props } = page;
    const currentUrl = page.url;
    const supplier = props.supplier;
    const lowStockCount = props.lowStockCount ?? 0;
    const pendingInvoicesCount = props.pendingInvoicesCount ?? 0;
    const totalAlerts = lowStockCount + pendingInvoicesCount;

    const [collapsed, setCollapsed] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);

    useEffect(() => {
        try {
            const saved = window.localStorage.getItem('supplier-sidebar-collapsed');
            if (saved === '1') {
                setCollapsed(true);
            }
        } catch {
            // ignore storage errors
        }
    }, []);

    const toggleSidebar = () => {
        setCollapsed((prev) => {
            const next = !prev;
            try {
                window.localStorage.setItem('supplier-sidebar-collapsed', next ? '1' : '0');
            } catch {
                // ignore storage errors
            }
            return next;
        });
    };

    const isActive = (href: string): boolean => {
        if (href === '/supplier') {
            return currentUrl === '/supplier' || currentUrl === '/supplier/';
        }
        return currentUrl.startsWith(href);
    };

    const moreIsActive = mobileMoreItems.some((item) => isActive(item.href));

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
                    <div
                        className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs"
                        title={supplier?.name ?? 'Portal Supplier'}
                    >
                        <Truck className="size-4.5" />
                    </div>
                    {!collapsed && (
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold leading-tight tracking-tight">
                                {supplier?.name ?? 'Portal Supplier'}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] font-medium text-primary">
                                {supplier?.supplier_type ?? 'Supplier'}
                            </p>
                        </div>
                    )}
                </div>

                <nav
                    className={cn(
                        'flex-1 overflow-y-auto py-3',
                        collapsed ? 'space-y-2 px-2' : 'space-y-4 px-2.5',
                    )}
                >
                    {navGroups.map((group, groupIdx) => (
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
                                const isLocked =
                                    item.href === '/supplier/payment-methods' &&
                                    !(supplier as { midtrans_configured?: boolean } | null)
                                        ?.midtrans_configured;
                                const showLowStockBadge =
                                    item.href === '/supplier/catalog' && lowStockCount > 0;

                                if (isLocked) {
                                    return (
                                        <Button
                                            key={item.href}
                                            type="button"
                                            variant="ghost"
                                            disabled
                                            title="Konfigurasi Midtrans terlebih dahulu di Profil Supplier"
                                            className={cn(
                                                'relative h-9 w-full cursor-not-allowed rounded-lg text-[13px] font-medium text-muted-foreground/50 opacity-60',
                                                collapsed
                                                    ? 'justify-center px-0'
                                                    : 'justify-start gap-2.5 px-2.5',
                                            )}
                                        >
                                            <item.icon className="size-4 shrink-0" strokeWidth={1.8} />
                                            {!collapsed && (
                                                <>
                                                    <span className="flex-1 truncate text-left">
                                                        {item.title}
                                                    </span>
                                                    <Lock className="size-3 shrink-0" />
                                                </>
                                            )}
                                        </Button>
                                    );
                                }

                                return (
                                    <Button
                                        key={item.href}
                                        asChild
                                        variant="ghost"
                                        title={collapsed ? item.title : undefined}
                                        className={cn(
                                            'relative h-9 w-full rounded-lg text-[13px] font-medium transition-colors',
                                            collapsed
                                                ? 'justify-center px-0'
                                                : 'justify-start gap-2.5 px-2.5',
                                            active
                                                ? 'bg-primary/12 font-semibold text-primary hover:bg-primary/15 hover:text-primary'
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
                                                    active && 'text-primary',
                                                )}
                                                strokeWidth={active ? 2.2 : 1.8}
                                            />
                                            {!collapsed && (
                                                <span className="flex-1 truncate text-left">
                                                    {item.title}
                                                </span>
                                            )}
                                            {showLowStockBadge &&
                                                (collapsed ? (
                                                    <span className="absolute top-1.5 right-2 size-2 rounded-full bg-destructive" />
                                                ) : (
                                                    <Badge
                                                        variant="destructive"
                                                        className="h-4.5 min-w-4.5 justify-center rounded-full px-1.5 text-[10px]"
                                                    >
                                                        {lowStockCount > 9 ? '9+' : lowStockCount}
                                                    </Badge>
                                                ))}
                                        </Link>
                                    </Button>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                <div className={cn('border-t', collapsed ? 'p-2' : 'p-3')}>
                    <div
                        className={cn(
                            'flex items-center rounded-lg',
                            collapsed ? 'flex-col gap-1.5 py-0.5' : 'gap-2 px-1 py-0.5',
                        )}
                    >
                        <Avatar className="size-8 shrink-0 border" title={props.auth?.user?.name}>
                            <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
                                {(props.auth?.user?.name ?? 'S').slice(0, 2).toUpperCase()}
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
                            onClick={() => router.post(logout().url)}
                        >
                            <LogOut className="size-3.5" />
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
                <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b bg-background/95 px-3.5 backdrop-blur-md sm:px-5">
                    <div className="flex min-w-0 items-center gap-2">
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
                        <Link href="/supplier" className="flex min-w-0 items-center gap-2.5">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground lg:hidden">
                                {(supplier?.name ?? 'SP').slice(0, 2).toUpperCase()}
                            </div>
                            <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate text-sm font-bold tracking-tight">
                                    {supplier?.name ?? 'Portal Supplier'}
                                </span>
                                <Badge
                                    variant="secondary"
                                    className="hidden h-5 rounded-full bg-primary/10 px-2 text-[10px] font-medium text-primary sm:inline-flex"
                                >
                                    Supplier
                                </Badge>
                            </div>
                        </Link>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="relative size-9 rounded-full"
                                    aria-label="Notifikasi"
                                >
                                    <Bell className="size-4.5" />
                                    {totalAlerts > 0 && (
                                        <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                                            {totalAlerts > 9 ? '9+' : totalAlerts}
                                        </span>
                                    )}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-72">
                                <DropdownMenuLabel className="flex items-center justify-between text-xs font-semibold">
                                    <span>Notifikasi</span>
                                    {totalAlerts > 0 && (
                                        <Badge
                                            variant="destructive"
                                            className="h-4.5 rounded-full px-1.5 text-[10px]"
                                        >
                                            {totalAlerts} alert
                                        </Badge>
                                    )}
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {pendingInvoicesCount > 0 && (
                                    <DropdownMenuItem asChild className="cursor-pointer p-2.5">
                                        <Link
                                            href="/supplier/subscription"
                                            className="flex items-start gap-2.5"
                                        >
                                            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                                                <Crown className="size-4" />
                                            </div>
                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                <p className="text-xs font-semibold">
                                                    Tagihan Langganan AI
                                                </p>
                                                <p className="text-[11px] leading-snug text-muted-foreground">
                                                    {pendingInvoicesCount} tagihan perpanjangan menunggu pembayaran.
                                                </p>
                                            </div>
                                        </Link>
                                    </DropdownMenuItem>
                                )}
                                {lowStockCount > 0 && (
                                    <DropdownMenuItem asChild className="cursor-pointer p-2.5">
                                        <Link
                                            href="/supplier/catalog?tab=low_stock"
                                            className="flex items-start gap-2.5"
                                        >
                                            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-destructive/15 text-destructive">
                                                <AlertTriangle className="size-4" />
                                            </div>
                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                <p className="text-xs font-semibold">
                                                    Stok Grosir Menipis
                                                </p>
                                                <p className="text-[11px] leading-snug text-muted-foreground">
                                                    {lowStockCount} produk aktif perlu segera di-restok.
                                                </p>
                                            </div>
                                        </Link>
                                    </DropdownMenuItem>
                                )}
                                {totalAlerts === 0 && (
                                    <div className="px-3 py-5 text-center text-xs text-muted-foreground">
                                        Tidak ada notifikasi baru saat ini.
                                    </div>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild className="justify-center text-xs font-medium text-primary">
                                    <Link href="/supplier/catalog?tab=low_stock">
                                        Lihat Stok Menipis
                                    </Link>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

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
                                            {(props.auth?.user?.name ?? 'S').slice(0, 2).toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuLabel className="font-normal">
                                    <p className="truncate text-xs font-semibold">
                                        {props.auth?.user?.name}
                                    </p>
                                    <p className="truncate text-[11px] text-muted-foreground">
                                        {props.auth?.user?.email}
                                    </p>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href="/settings/profile">Akun & Sandi</Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    className="text-destructive focus:text-destructive"
                                    onClick={() => router.post(logout().url)}
                                >
                                    <LogOut className="mr-2 size-4" />
                                    Keluar
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                <main className="w-full flex-1 p-3 pb-20 sm:p-4 lg:pb-6">{children}</main>
            </div>

            {/* Mobile Bottom Navigation + "Lainnya" Sheet */}
            <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur-md lg:hidden">
                <div className="grid grid-cols-5">
                    {mobileBottomNav.map((item) => {
                        const active = isActive(item.href);
                        const showDot =
                            item.href === '/supplier/catalog' && lowStockCount > 0;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-medium transition-colors',
                                    active ? 'text-primary' : 'text-muted-foreground',
                                )}
                            >
                                <span className="relative">
                                    <item.icon className="size-4.5" strokeWidth={active ? 2.2 : 1.8} />
                                    {showDot && (
                                        <span className="absolute -top-1 -right-1.5 size-2 rounded-full bg-destructive" />
                                    )}
                                </span>
                                <span className="truncate">{item.title}</span>
                            </Link>
                        );
                    })}

                    <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
                        <SheetTrigger asChild>
                            <Button
                                type="button"
                                variant="ghost"
                                className={cn(
                                    'flex h-auto min-h-14 flex-col items-center justify-center gap-0.5 rounded-none px-1 text-[10px] font-medium hover:bg-transparent',
                                    moreIsActive ? 'text-primary' : 'text-muted-foreground',
                                )}
                            >
                                <MoreHorizontal className="size-4.5" />
                                <span>Lainnya</span>
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="bottom" className="rounded-t-2xl pb-6">
                            <SheetHeader className="text-left">
                                <SheetTitle className="text-base">Menu Lainnya</SheetTitle>
                            </SheetHeader>
                            <div className="mt-3 grid grid-cols-2 gap-2 px-4">
                                {mobileMoreItems.map((item) => {
                                    const active = isActive(item.href);
                                    const isLocked =
                                        item.href === '/supplier/payment-methods' &&
                                        !(supplier as { midtrans_configured?: boolean } | null)
                                            ?.midtrans_configured;

                                    if (isLocked) {
                                        return (
                                            <Button
                                                key={item.href}
                                                type="button"
                                                variant="outline"
                                                disabled
                                                className="h-12 justify-start gap-2.5 rounded-xl px-3 text-xs font-medium opacity-60"
                                            >
                                                <item.icon className="size-4 shrink-0" />
                                                <span className="flex-1 truncate text-left">
                                                    {item.title}
                                                </span>
                                                <Lock className="size-3 shrink-0" />
                                            </Button>
                                        );
                                    }

                                    return (
                                        <Button
                                            key={item.href}
                                            asChild
                                            variant={active ? 'default' : 'outline'}
                                            className={cn(
                                                'h-12 justify-start gap-2.5 rounded-xl px-3 text-xs font-medium',
                                                active && 'bg-primary text-primary-foreground',
                                            )}
                                            onClick={() => setMoreOpen(false)}
                                        >
                                            <Link href={item.href}>
                                                <item.icon className="size-4 shrink-0" />
                                                <span className="truncate">{item.title}</span>
                                            </Link>
                                        </Button>
                                    );
                                })}
                            </div>
                            <div className="mt-4 px-4">
                                <Button
                                    variant="outline"
                                    className="h-11 w-full justify-center gap-2 rounded-xl text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => {
                                        setMoreOpen(false);
                                        router.post(logout().url);
                                    }}
                                >
                                    <LogOut className="size-4" />
                                    Keluar dari Akun
                                </Button>
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>
            </nav>
        </div>
    );
}
