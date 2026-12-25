import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    AlertTriangle,
    Bell,
    Check,
    CheckCheck,
    CheckCircle2,
    MessageCircle,
    Package,
    ReceiptText,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { buildWhatsAppUrl, formatDateTime, formatNumber } from '@/lib/format';

type NotificationRow = {
    id: number;
    type: string;
    title: string;
    message: string;
    is_read: boolean;
    product_id: number | null;
    product_name?: string | null;
    supplier_name: string | null;
    supplier_whatsapp: string | null;
    created_at: string;
};

type LowStockRow = {
    id: number;
    name: string;
    category_name: string | null;
    unit: string;
    stock: number;
    min_stock: number;
    supplier_name: string | null;
    supplier_whatsapp: string | null;
};

type Props = {
    notifications: NotificationRow[];
    lowStockProducts: LowStockRow[];
};

type InboxFilter = 'all' | 'unread' | 'low_stock' | 'billing';

export default function TenantNotificationsIndex({
    notifications,
    lowStockProducts,
}: Props) {
    const [inboxFilter, setInboxFilter] = useState<InboxFilter>('all');

    const outOfStockCount = lowStockProducts.filter((p) => p.stock <= 0).length;
    const unreadCount = notifications.filter((n) => !n.is_read).length;

    const filteredNotifications = useMemo(() => {
        if (inboxFilter === 'unread') {
            return notifications.filter((n) => !n.is_read);
        }
        if (inboxFilter === 'billing') {
            return notifications.filter((n) => n.type === 'billing');
        }
        if (inboxFilter === 'low_stock') {
            return notifications.filter((n) => n.type === 'low_stock' || n.product_id !== null);
        }
        return notifications;
    }, [notifications, inboxFilter]);

    const lowStockColumns = useMemo<ColumnDef<LowStockRow>[]>(
        () => [
            {
                accessorKey: 'name',
                header: 'Barang',
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">{p.name}</p>
                            {p.category_name && (
                                <p className="text-[11px] text-muted-foreground">
                                    {p.category_name}
                                </p>
                            )}
                        </div>
                    );
                },
            },
            {
                id: 'status',
                header: 'Status',
                cell: ({ row }) => {
                    const isEmpty = row.original.stock <= 0;
                    return (
                        <Badge
                            variant="secondary"
                            className={
                                isEmpty
                                    ? 'h-5 rounded-md bg-destructive/15 px-2 text-[10px] font-semibold text-destructive'
                                    : 'h-5 rounded-md bg-amber-500/15 px-2 text-[10px] font-semibold text-amber-700 dark:text-amber-300'
                            }
                        >
                            {isEmpty ? 'Habis' : 'Menipis'}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'stock',
                header: 'Stok / Batas Min',
                cell: ({ row }) => {
                    const p = row.original;
                    const ratio =
                        p.min_stock > 0
                            ? Math.min(100, Math.max(0, Math.round((p.stock / p.min_stock) * 100)))
                            : 0;
                    const isEmpty = p.stock <= 0;
                    return (
                        <div className="min-w-[140px] space-y-1">
                            <div className="flex items-center justify-between text-[11px] tabular-nums">
                                <span
                                    className={
                                        isEmpty
                                            ? 'font-bold text-destructive'
                                            : 'font-bold text-amber-600 dark:text-amber-400'
                                    }
                                >
                                    {formatNumber(p.stock)} {p.unit}
                                </span>
                                <span className="text-muted-foreground">
                                    min {formatNumber(p.min_stock)}
                                </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                    className={`h-full rounded-full ${
                                        isEmpty ? 'bg-destructive' : 'bg-amber-500'
                                    }`}
                                    style={{ width: `${ratio}%` }}
                                />
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'supplier_name',
                header: 'Supplier',
                cell: ({ row }) => (
                    <span className="text-xs text-muted-foreground">
                        {row.original.supplier_name || '-'}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1.5">
                            {p.supplier_whatsapp && (
                                <Button
                                    asChild
                                    size="icon"
                                    variant="outline"
                                    className="size-7 rounded-md"
                                    aria-label={`Chat WhatsApp ${p.supplier_name ?? 'Supplier'}`}
                                >
                                    <a
                                        href={buildWhatsAppUrl(
                                            p.supplier_whatsapp,
                                            `Halo ${p.supplier_name ?? 'Supplier'}, saya ingin memesan kembali stok ${p.name} (sisa ${p.stock} ${p.unit}). Mohon info ketersediaannya.`,
                                        )}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <MessageCircle className="size-3.5 text-primary" />
                                    </a>
                                </Button>
                            )}
                            <Button
                                asChild
                                size="sm"
                                className="h-7 rounded-md bg-primary px-2.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90"
                            >
                                <Link href={`/tenant/stock?mode=stock_in&product_id=${p.id}`}>
                                    Restock
                                </Link>
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [],
    );

    const filterChips: Array<{ value: InboxFilter; label: string }> = [
        { value: 'all', label: `Semua (${notifications.length})` },
        { value: 'unread', label: `Belum Dibaca (${unreadCount})` },
        {
            value: 'low_stock',
            label: `Stok (${notifications.filter((n) => n.type === 'low_stock' || n.product_id !== null).length})`,
        },
        {
            value: 'billing',
            label: `Tagihan (${notifications.filter((n) => n.type === 'billing').length})`,
        },
    ];

    return (
        <>
            <Head title="Notifikasi & Stok Kritikal" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Bell}
                    title="Notifikasi & Stok"
                    description="Pantau stok menipis, info tagihan, dan aktivitas toko."
                    action={
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={unreadCount === 0}
                            className="h-8 rounded-lg px-2.5 text-xs font-medium text-primary hover:text-primary/80"
                            onClick={() => router.post('/tenant/notifications/read-all')}
                        >
                            <CheckCheck className="mr-1.5 size-3.5" />
                            Baca Semua
                        </Button>
                    }
                />

                {/* Compact Summary Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Stok Kritikal</p>
                        <p className="mt-0.5 text-sm font-bold text-amber-600 tabular-nums sm:text-base dark:text-amber-400">
                            {lowStockProducts.length}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Stok Habis (0)</p>
                        <p
                            className={`mt-0.5 text-sm font-bold tabular-nums sm:text-base ${
                                outOfStockCount > 0 ? 'text-destructive' : ''
                            }`}
                        >
                            {outOfStockCount}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Belum Dibaca</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {unreadCount}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total Notifikasi</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {notifications.length}
                        </p>
                    </div>
                </div>

                <Tabs defaultValue="low-stock">
                    <TabsList className="grid h-10 w-full grid-cols-2 rounded-xl sm:inline-grid sm:w-auto">
                        <TabsTrigger value="low-stock" className="gap-1.5 rounded-lg px-4 text-xs">
                            <AlertTriangle className="size-3.5" />
                            Stok Kritikal ({lowStockProducts.length})
                        </TabsTrigger>
                        <TabsTrigger value="inbox" className="gap-1.5 rounded-lg px-4 text-xs">
                            <Bell className="size-3.5" />
                            Notifikasi ({notifications.length})
                            {unreadCount > 0 && (
                                <span className="ml-0.5 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold leading-none text-primary-foreground">
                                    {unreadCount}
                                </span>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="low-stock" className="mt-3">
                        {/* Desktop DataTable */}
                        <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                            <DataTable
                                columns={lowStockColumns}
                                data={lowStockProducts}
                                searchPlaceholder="Cari nama barang, kategori, atau supplier..."
                                emptyMessage="Semua stok aman. Tidak ada barang di bawah batas minimum."
                                pageSize={10}
                            />
                        </div>

                        {/* Mobile Compact List */}
                        <div className="md:hidden">
                            {lowStockProducts.length === 0 ? (
                                <TenantEmptyState
                                    icon={CheckCircle2}
                                    title="Semua stok aman"
                                    description="Tidak ada barang yang menyentuh batas minimum."
                                />
                            ) : (
                                <div className="divide-y overflow-hidden rounded-xl border bg-card">
                                    {lowStockProducts.map((p) => {
                                        const isEmpty = p.stock <= 0;
                                        const ratio =
                                            p.min_stock > 0
                                                ? Math.min(
                                                      100,
                                                      Math.max(
                                                          0,
                                                          Math.round((p.stock / p.min_stock) * 100),
                                                      ),
                                                  )
                                                : 0;
                                        return (
                                            <div key={p.id} className="space-y-2 p-3.5">
                                                <div className="flex items-start justify-between gap-2.5">
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <div
                                                            className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                                                isEmpty
                                                                    ? 'bg-destructive/12 text-destructive'
                                                                    : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                                                            }`}
                                                        >
                                                            <Package className="size-4" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-semibold leading-snug">
                                                                {p.name}
                                                            </p>
                                                            <p className="truncate text-xs text-muted-foreground">
                                                                {p.supplier_name || p.category_name || 'Tanpa supplier'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Badge
                                                        variant="secondary"
                                                        className={
                                                            isEmpty
                                                                ? 'h-5 shrink-0 bg-destructive/15 px-1.5 text-[10px] text-destructive'
                                                                : 'h-5 shrink-0 bg-amber-500/15 px-1.5 text-[10px] text-amber-700 dark:text-amber-300'
                                                        }
                                                    >
                                                        {isEmpty ? 'Habis' : 'Menipis'}
                                                    </Badge>
                                                </div>

                                                <div className="space-y-1">
                                                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                                                        <span
                                                            className={
                                                                isEmpty
                                                                    ? 'font-bold text-destructive'
                                                                    : 'font-bold text-amber-600 dark:text-amber-400'
                                                            }
                                                        >
                                                            Sisa {formatNumber(p.stock)} {p.unit}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            Min {formatNumber(p.min_stock)} {p.unit}
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className={`h-full rounded-full ${
                                                                isEmpty
                                                                    ? 'bg-destructive'
                                                                    : 'bg-amber-500'
                                                            }`}
                                                            style={{ width: `${ratio}%` }}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-end gap-1.5 pt-0.5">
                                                    {p.supplier_whatsapp && (
                                                        <Button
                                                            asChild
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                                                        >
                                                            <a
                                                                href={buildWhatsAppUrl(
                                                                    p.supplier_whatsapp,
                                                                    `Halo ${p.supplier_name ?? 'Supplier'}, saya ingin memesan kembali stok ${p.name} (sisa ${p.stock} ${p.unit}). Mohon info ketersediaannya.`,
                                                                )}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                            >
                                                                <MessageCircle className="size-3.5 text-primary" />
                                                                WA
                                                            </a>
                                                        </Button>
                                                    )}
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        className="h-8 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                                                    >
                                                        <Link href={`/tenant/stock?mode=stock_in&product_id=${p.id}`}>
                                                            Restock
                                                        </Link>
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="inbox" className="mt-3 space-y-2.5">
                        {/* Filter Chips */}
                        <div className="flex flex-wrap items-center gap-1.5">
                            {filterChips.map((chip) => {
                                const active = inboxFilter === chip.value;
                                return (
                                    <Button
                                        key={chip.value}
                                        type="button"
                                        size="sm"
                                        variant={active ? 'default' : 'outline'}
                                        className={
                                            active
                                                ? 'h-7 rounded-lg bg-primary px-2.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90'
                                                : 'h-7 rounded-lg px-2.5 text-[11px]'
                                        }
                                        onClick={() => setInboxFilter(chip.value)}
                                    >
                                        {chip.label}
                                    </Button>
                                );
                            })}
                        </div>

                        {filteredNotifications.length === 0 ? (
                            <TenantEmptyState
                                icon={Bell}
                                title="Tidak ada notifikasi"
                                description="Notifikasi stok dan tagihan yang sesuai filter akan muncul di sini."
                            />
                        ) : (
                            <div className="divide-y overflow-hidden rounded-xl border bg-card">
                                {filteredNotifications.map((n) => {
                                    const isBilling = n.type === 'billing';
                                    const isStock = n.type === 'low_stock' || n.product_id !== null;
                                    return (
                                        <div
                                            key={n.id}
                                            className={`flex items-start gap-3 px-3.5 py-3 transition-colors ${
                                                n.is_read ? 'opacity-65' : 'bg-primary/5'
                                            }`}
                                        >
                                            <div
                                                className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                                    n.is_read
                                                        ? 'bg-muted text-muted-foreground'
                                                        : isBilling
                                                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                                          : isStock
                                                            ? 'bg-destructive/12 text-destructive'
                                                            : 'bg-primary/12 text-primary '
                                                }`}
                                            >
                                                {isBilling ? (
                                                    <ReceiptText className="size-4" />
                                                ) : isStock ? (
                                                    <AlertTriangle className="size-4" />
                                                ) : (
                                                    <Bell className="size-4" />
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                <div className="flex items-center gap-2">
                                                    {!n.is_read && (
                                                        <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                                                    )}
                                                    <p className="truncate text-sm font-semibold leading-snug">
                                                        {n.title}
                                                    </p>
                                                </div>
                                                <p className="text-xs leading-relaxed text-muted-foreground">
                                                    {n.message}
                                                </p>
                                                <div className="flex flex-wrap items-center gap-3 pt-0.5">
                                                    <p className="text-[11px] text-muted-foreground/80">
                                                        {formatDateTime(n.created_at)}
                                                    </p>
                                                    {isBilling && (
                                                        <Button
                                                            asChild
                                                            size="sm"
                                                            variant="link"
                                                            className="h-auto p-0 text-[11px] font-semibold text-primary"
                                                        >
                                                            <Link href="/tenant/invoices">
                                                                Lihat Tagihan →
                                                            </Link>
                                                        </Button>
                                                    )}
                                                    {n.product_id && (
                                                        <Button
                                                            asChild
                                                            size="sm"
                                                            variant="link"
                                                            className="h-auto p-0 text-[11px] font-semibold text-primary"
                                                        >
                                                            <Link
                                                                href={`/tenant/stock?mode=stock_in&product_id=${n.product_id}`}
                                                            >
                                                                Restock Barang →
                                                            </Link>
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>

                                            {!n.is_read && (
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="size-8 shrink-0 rounded-lg text-primary hover:bg-primary/10 hover:text-primary/80"
                                                    aria-label="Tandai sudah dibaca"
                                                    onClick={() =>
                                                        router.post(
                                                            `/tenant/notifications/${n.id}/read`,
                                                        )
                                                    }
                                                >
                                                    <Check className="size-4" />
                                                </Button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </div>
        </>
    );
}
