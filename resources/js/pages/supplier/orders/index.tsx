import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    CheckCircle2,
    ChevronRight,
    ClipboardList,
    Clock,
    FileText,
    MapPin,
    MessageCircle,
    PackageCheck,
    RotateCcw,
    Truck,
    XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Combobox } from '@/components/combobox';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import {
    PeriodFilterButton,
    type PeriodPreset,
} from '@/components/tenant/period-filter-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Drawer,
    DrawerContent,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui/drawer';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { buildWhatsAppUrl, formatDate, formatDateTime, formatNumber, formatRupiah } from '@/lib/format';

type OrderItem = {
    id: number;
    product_name: string;
    unit: string;
    qty: number;
    unit_price: number;
    subtotal: number;
};

type OrderRow = {
    id: number;
    order_number: string;
    tenant_name: string;
    tenant_phone: string | null;
    tenant_address: string | null;
    distance_km: number | null;
    status: 'pending' | 'confirmed' | 'shipped' | 'received' | 'cancelled';
    payment_status: 'unpaid' | 'paid';
    due_date: string | null;
    paid_at: string | null;
    subtotal_amount: number;
    shipping_distance_km: number | null;
    shipping_cost: number;
    shipping_method: string | null;
    total_amount: number;
    notes: string | null;
    supplier_notes: string | null;
    created_at: string;
    items: OrderItem[];
};

type Props = {
    orders: OrderRow[];
    summary: {
        pending_count: number;
        confirmed_count: number;
        shipped_count: number;
        received_amount: number;
    };
    stores: Array<{ id: number; name: string }>;
    filters: {
        period: string;
        from: string;
        to: string;
        status: string;
        payment_status: string;
        tenant_id: string;
    };
};

const statusMeta: Record<
    OrderRow['status'],
    { label: string; className: string; icon: typeof Clock; step: number }
> = {
    pending: { label: 'Menunggu', className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', icon: Clock, step: 1 },
    confirmed: { label: 'Diproses', className: 'bg-primary/15 text-primary', icon: CheckCircle2, step: 2 },
    shipped: { label: 'Dikirim', className: 'bg-sky-500/15 text-sky-700 dark:text-sky-300', icon: Truck, step: 3 },
    received: { label: 'Selesai', className: 'bg-primary/15 text-primary', icon: PackageCheck, step: 4 },
    cancelled: { label: 'Batal', className: 'bg-destructive/15 text-destructive', icon: XCircle, step: 0 },
};

const timelineSteps = [
    { key: 'pending', label: 'Masuk', step: 1 },
    { key: 'confirmed', label: 'Diproses', step: 2 },
    { key: 'shipped', label: 'Dikirim', step: 3 },
    { key: 'received', label: 'Selesai', step: 4 },
];

export default function SupplierOrdersIndex({ orders, summary, stores, filters }: Props) {
    const [detailTarget, setDetailTarget] = useState<OrderRow | null>(null);
    const [supplierNote, setSupplierNote] = useState('');

    const openDetail = (order: OrderRow) => {
        setSupplierNote(order.supplier_notes ?? '');
        setDetailTarget(order);
    };

    const applyFilters = (patch: Partial<Props['filters']>) => {
        const next = { ...filters, ...patch };
        const params: Record<string, string> = {};

        if (next.period && next.period !== 'year') params.period = next.period;
        if (next.period === 'custom') {
            if (next.from) params.from = next.from;
            if (next.to) params.to = next.to;
        }
        if (next.status && next.status !== 'all') params.status = next.status;
        if (next.payment_status && next.payment_status !== 'all') {
            params.payment_status = next.payment_status;
        }
        if (next.tenant_id) params.tenant_id = next.tenant_id;

        router.get('/supplier/orders', params, {
            preserveState: true,
            replace: true,
            preserveScroll: true,
        });
    };

    const changeStatusFilter = (status: string) => {
        applyFilters({ status });
    };

    const hasActiveFilters =
        filters.period !== 'year' ||
        filters.status !== 'all' ||
        filters.payment_status !== 'all' ||
        filters.tenant_id !== '';

    const storeOptions = useMemo(
        () => [
            { value: 'all', label: 'Semua Toko' },
            ...stores.map((s) => ({ value: String(s.id), label: s.name })),
        ],
        [stores],
    );

    const updateOrderStatus = (
        order: OrderRow,
        status: 'confirmed' | 'shipped' | 'cancelled',
        noteOverride?: string,
    ) => {
        router.patch(
            `/supplier/orders/${order.id}/status`,
            { status, supplier_notes: noteOverride ?? (supplierNote || undefined) },
            {
                onSuccess: () => {
                    setDetailTarget(null);
                    setSupplierNote('');
                },
            },
        );
    };

    const markPaid = (order: OrderRow) => {
        router.patch(
            `/supplier/orders/${order.id}/paid`,
            {},
            { onSuccess: () => setDetailTarget(null) },
        );
    };

    const columns = useMemo<ColumnDef<OrderRow>[]>(
        () => [
            {
                accessorKey: 'order_number',
                header: 'No. PO & Waktu',
                cell: ({ row }) => {
                    const o = row.original;
                    return (
                        <button
                            type="button"
                            className="block text-left hover:underline"
                            onClick={() => openDetail(o)}
                        >
                            <p className="font-mono text-xs font-bold">{o.order_number}</p>
                            <p className="text-[11px] font-normal text-muted-foreground tabular-nums">
                                {formatDateTime(o.created_at)}
                            </p>
                        </button>
                    );
                },
            },
            {
                accessorKey: 'tenant_name',
                header: 'Toko Pemesan',
                cell: ({ row }) => {
                    const o = row.original;
                    return (
                        <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">{o.tenant_name}</p>
                            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                <span>{o.items.length} item</span>
                                {o.distance_km !== null && (
                                    <>
                                        <span>·</span>
                                        <MapPin className="size-3 text-primary" />
                                        <span className="tabular-nums">{o.distance_km} km</span>
                                    </>
                                )}
                            </p>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => {
                    const m = statusMeta[row.original.status];
                    const Icon = m.icon;
                    return (
                        <Badge variant="secondary" className={`h-5 gap-1 rounded-md px-2 text-[10px] ${m.className}`}>
                            <Icon className="size-3" />
                            {m.label}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'payment_status',
                header: 'Pembayaran',
                cell: ({ row }) => {
                    const paid = row.original.payment_status === 'paid';
                    return (
                        <Badge
                            variant="secondary"
                            className={
                                paid
                                    ? 'h-5 rounded-md bg-primary/15 px-2 text-[10px] text-primary'
                                    : 'h-5 rounded-md bg-muted px-2 text-[10px] text-muted-foreground'
                            }
                        >
                            {paid ? 'Lunas' : 'Tempo'}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'due_date',
                header: 'Jatuh Tempo',
                cell: ({ row }) => (
                    <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                        {row.original.due_date ? formatDate(row.original.due_date) : '-'}
                    </span>
                ),
            },
            {
                accessorKey: 'total_amount',
                header: 'Total',
                cell: ({ row }) => {
                    const o = row.original;
                    return (
                        <div className="text-xs tabular-nums">
                            <p className="font-bold text-primary">
                                {formatRupiah(o.total_amount)}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                                {o.shipping_cost > 0
                                    ? `Ongkir ${formatRupiah(o.shipping_cost)}`
                                    : 'Gratis Ongkir'}
                            </p>
                        </div>
                    );
                },
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => {
                    const o = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1">
                            {o.status === 'pending' && (
                                <Button
                                    size="sm"
                                    className="h-7 rounded-md bg-primary px-2 text-[11px] text-primary-foreground hover:bg-primary/90"
                                    onClick={() => updateOrderStatus(o, 'confirmed', '')}
                                >
                                    Proses
                                </Button>
                            )}
                            {o.status === 'confirmed' && (
                                <Button
                                    size="sm"
                                    className="h-7 rounded-md bg-primary px-2 text-[11px] text-primary-foreground hover:bg-primary/90"
                                    onClick={() => updateOrderStatus(o, 'shipped', '')}
                                >
                                    Kirim
                                </Button>
                            )}
                            {o.tenant_phone && (
                                <Button
                                    asChild
                                    size="icon"
                                    variant="outline"
                                    className="size-7 rounded-md"
                                    aria-label={`Chat WA ${o.tenant_name}`}
                                >
                                    <a
                                        href={buildWhatsAppUrl(
                                            o.tenant_phone,
                                            `Halo ${o.tenant_name}, terkait pesanan ${o.order_number}...`,
                                        )}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <MessageCircle className="size-3.5 text-primary" />
                                    </a>
                                </Button>
                            )}
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 gap-0.5 rounded-md px-2 text-[11px]"
                                onClick={() => openDetail(o)}
                            >
                                Detail
                                <ChevronRight className="size-3" />
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Pesanan Masuk" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={ClipboardList}
                    title="Pesanan Masuk (PO)"
                    description="Konfirmasi, kirim barang, dan pantau pembayaran dari toko langganan."
                    action={
                        <PeriodFilterButton
                            period={filters.period}
                            from={filters.from}
                            to={filters.to}
                            onApply={(next: {
                                period: PeriodPreset;
                                from?: string;
                                to?: string;
                            }) =>
                                applyFilters({
                                    period: next.period,
                                    from: next.from ?? '',
                                    to: next.to ?? '',
                                })
                            }
                        />
                    }
                />

                {/* Summary Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Menunggu</p>
                        <p className="mt-0.5 text-sm font-bold text-amber-600 tabular-nums sm:text-base dark:text-amber-400">
                            {summary.pending_count}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Diproses</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {summary.confirmed_count}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Sedang Dikirim</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {summary.shipped_count}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total Selesai</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {formatRupiah(summary.received_amount)}
                        </p>
                    </div>
                </div>

                {/* Extra Filters: Store & Payment Status */}
                <div className="flex flex-wrap items-center gap-2">
                    {stores.length > 0 && (
                        <div className="w-full sm:w-52">
                            <Combobox
                                options={storeOptions}
                                value={filters.tenant_id || 'all'}
                                onValueChange={(v) =>
                                    applyFilters({ tenant_id: v === 'all' ? '' : v })
                                }
                                placeholder="Semua Toko"
                                searchPlaceholder="Cari toko..."
                                className="h-9 rounded-lg bg-card text-xs"
                            />
                        </div>
                    )}
                    <Select
                        value={filters.payment_status}
                        onValueChange={(v) => applyFilters({ payment_status: v })}
                    >
                        <SelectTrigger className="h-9 w-40 rounded-lg bg-card text-xs">
                            <SelectValue placeholder="Status bayar" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Semua Pembayaran</SelectItem>
                            <SelectItem value="unpaid">Belum Lunas</SelectItem>
                            <SelectItem value="paid">Lunas</SelectItem>
                        </SelectContent>
                    </Select>
                    {hasActiveFilters && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-9 gap-1 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                            onClick={() =>
                                router.get('/supplier/orders', {}, { replace: true })
                            }
                        >
                            <RotateCcw className="size-3.5" />
                            Reset
                        </Button>
                    )}
                </div>

                {/* Scrollable Status Filter Tabs (all 6 visible on mobile too!) */}
                <Tabs value={filters.status} onValueChange={changeStatusFilter}>
                    <div className="overflow-x-auto pb-1">
                        <TabsList className="inline-flex h-9 w-max min-w-full rounded-xl sm:min-w-0">
                            <TabsTrigger value="all" className="rounded-lg px-3 text-xs">Semua</TabsTrigger>
                            <TabsTrigger value="pending" className="rounded-lg px-3 text-xs">Menunggu</TabsTrigger>
                            <TabsTrigger value="confirmed" className="rounded-lg px-3 text-xs">Diproses</TabsTrigger>
                            <TabsTrigger value="shipped" className="rounded-lg px-3 text-xs">Dikirim</TabsTrigger>
                            <TabsTrigger value="received" className="rounded-lg px-3 text-xs">Selesai</TabsTrigger>
                            <TabsTrigger value="cancelled" className="rounded-lg px-3 text-xs">Batal</TabsTrigger>
                        </TabsList>
                    </div>
                </Tabs>

                {/* Desktop DataTable */}
                <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                    <DataTable
                        columns={columns}
                        data={orders}
                        searchPlaceholder="Cari nomor PO atau nama toko..."
                        emptyMessage="Belum ada pesanan pada status ini."
                        pageSize={10}
                    />
                </div>

                {/* Mobile Compact List */}
                <div className="md:hidden">
                    {orders.length === 0 ? (
                        <TenantEmptyState
                            icon={ClipboardList}
                            title="Belum ada pesanan"
                            description="Pesanan Purchase Order dari toko langganan akan tampil di sini."
                        />
                    ) : (
                        <div className="divide-y overflow-hidden rounded-xl border bg-card">
                            {orders.map((o) => {
                                const m = statusMeta[o.status];
                                return (
                                    <div key={o.id} className="space-y-2 p-3.5" onClick={() => openDetail(o)}>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-xs font-bold">{o.order_number}</span>
                                            <div className="flex items-center gap-1.5">
                                                <Badge variant="secondary" className={`h-5 px-1.5 text-[10px] ${m.className}`}>
                                                    {m.label}
                                                </Badge>
                                                <Badge
                                                    variant="secondary"
                                                    className={
                                                        o.payment_status === 'paid'
                                                            ? 'h-5 bg-primary/15 px-1.5 text-[10px] text-primary'
                                                            : 'h-5 bg-muted px-1.5 text-[10px] text-muted-foreground'
                                                    }
                                                >
                                                    {o.payment_status === 'paid' ? 'Lunas' : 'Tempo'}
                                                </Badge>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-medium">{o.tenant_name}</p>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {o.items.length} item
                                                    {o.distance_km !== null ? ` · ${o.distance_km} km` : ''}
                                                    {' · '}
                                                    {formatDate(o.created_at)}
                                                </p>
                                            </div>
                                            <span className="shrink-0 text-sm font-bold text-primary tabular-nums">
                                                {formatRupiah(o.total_amount)}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Detail & Management Drawer */}
            <Drawer open={detailTarget !== null} onOpenChange={(next) => !next && setDetailTarget(null)}>
                <DrawerContent className="max-h-[92vh] md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-lg md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <div className="flex items-center justify-between gap-2">
                            <DrawerTitle className="font-mono text-base">
                                {detailTarget?.order_number}
                            </DrawerTitle>
                            {detailTarget && (
                                <Badge variant="secondary" className={`text-[10px] ${statusMeta[detailTarget.status].className}`}>
                                    {statusMeta[detailTarget.status].label}
                                </Badge>
                            )}
                        </div>
                    </DrawerHeader>
                    {detailTarget && (
                        <div className="space-y-3.5 overflow-y-auto px-4 pb-4">
                            {/* Status Progress Timeline */}
                            {detailTarget.status !== 'cancelled' && (
                                <div className="grid grid-cols-4 gap-1 rounded-xl border bg-muted/20 p-2.5">
                                    {timelineSteps.map((s) => {
                                        const currentStep = statusMeta[detailTarget.status].step;
                                        const reached = currentStep >= s.step;
                                        return (
                                            <div key={s.key} className="flex flex-col items-center gap-1 text-center">
                                                <div
                                                    className={`flex size-6 items-center justify-center rounded-full text-[10px] font-bold ${
                                                        reached
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-muted text-muted-foreground'
                                                    }`}
                                                >
                                                    {s.step}
                                                </div>
                                                <span
                                                    className={`text-[10px] font-medium ${
                                                        reached ? 'text-primary' : 'text-muted-foreground'
                                                    }`}
                                                >
                                                    {s.label}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="space-y-1.5 rounded-xl border bg-muted/20 p-3 text-xs">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="font-bold">{detailTarget.tenant_name}</p>
                                        {detailTarget.tenant_address && (
                                            <p className="mt-0.5 text-muted-foreground">
                                                {detailTarget.tenant_address}
                                            </p>
                                        )}
                                    </div>
                                    {detailTarget.tenant_phone && (
                                        <Button asChild size="sm" variant="outline" className="h-7 shrink-0 gap-1 rounded-lg px-2 text-[11px]">
                                            <a
                                                href={buildWhatsAppUrl(
                                                    detailTarget.tenant_phone,
                                                    `Halo ${detailTarget.tenant_name}, terkait pesanan ${detailTarget.order_number}...`,
                                                )}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <MessageCircle className="size-3.5 text-primary" />
                                                WA
                                            </a>
                                        </Button>
                                    )}
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    Jatuh tempo: {detailTarget.due_date ? formatDate(detailTarget.due_date) : '-'}
                                    {detailTarget.distance_km !== null ? ` · Jarak ${detailTarget.distance_km} km` : ''}
                                </p>
                                {detailTarget.notes && (
                                    <p className="rounded-lg bg-background/70 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                                        Catatan toko: {detailTarget.notes}
                                    </p>
                                )}
                            </div>

                            <div className="divide-y overflow-hidden rounded-xl border">
                                {detailTarget.items.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between gap-2 p-2.5 text-xs">
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold">{item.product_name}</p>
                                            <p className="text-[11px] text-muted-foreground tabular-nums">
                                                {formatNumber(item.qty)} {item.unit} × {formatRupiah(item.unit_price)}
                                            </p>
                                        </div>
                                        <span className="shrink-0 font-bold tabular-nums">
                                            {formatRupiah(item.subtotal)}
                                        </span>
                                    </div>
                                ))}
                                {detailTarget.shipping_cost > 0 && (
                                    <div className="space-y-1 bg-muted/15 px-3 py-2 text-xs">
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>Subtotal Barang</span>
                                            <span className="tabular-nums">
                                                {formatRupiah(detailTarget.subtotal_amount)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>
                                                Ongkir
                                                {detailTarget.shipping_distance_km !== null
                                                    ? ` (${detailTarget.shipping_distance_km} km)`
                                                    : ''}
                                                {detailTarget.shipping_method ? ` · ${detailTarget.shipping_method}` : ''}
                                            </span>
                                            <span className="tabular-nums">
                                                {formatRupiah(detailTarget.shipping_cost)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                                <div className="flex items-center justify-between bg-muted/30 p-3 text-sm font-bold">
                                    <span>Total PO</span>
                                    <span className="text-primary tabular-nums">
                                        {formatRupiah(detailTarget.total_amount)}
                                    </span>
                                </div>
                            </div>

                            {detailTarget.status !== 'received' && detailTarget.status !== 'cancelled' && (
                                <div className="space-y-1.5">
                                    <Label className="text-xs">Catatan Supplier (Opsional)</Label>
                                    <Textarea
                                        value={supplierNote}
                                        onChange={(e) => setSupplierNote(e.target.value)}
                                        placeholder="Info pengiriman, no. resi, atau nama kurir..."
                                        rows={2}
                                        className="rounded-xl"
                                    />
                                </div>
                            )}

                            <Separator />

                            <DrawerFooter className="gap-2 px-0 pt-0">
                                <Button asChild variant="outline" className="h-9 w-full gap-1.5 rounded-xl text-xs">
                                    <Link href={`/supplier/orders/${detailTarget.id}/invoice`}>
                                        <FileText className="size-3.5" />
                                        Lihat / Cetak Invoice
                                    </Link>
                                </Button>
                                {detailTarget.status === 'pending' && (
                                    <div className="grid grid-cols-2 gap-2">
                                        <Button
                                            variant="outline"
                                            className="h-10 rounded-xl text-destructive hover:text-destructive"
                                            onClick={() => updateOrderStatus(detailTarget, 'cancelled')}
                                        >
                                            Tolak PO
                                        </Button>
                                        <Button
                                            className="h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                                            onClick={() => updateOrderStatus(detailTarget, 'confirmed')}
                                        >
                                            Konfirmasi & Proses
                                        </Button>
                                    </div>
                                )}
                                {detailTarget.status === 'confirmed' && (
                                    <Button
                                        className="h-10 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                                        onClick={() => updateOrderStatus(detailTarget, 'shipped')}
                                    >
                                        <Truck className="mr-1.5 size-4" />
                                        Tandai Sedang Dikirim
                                    </Button>
                                )}
                                {detailTarget.payment_status === 'unpaid' && detailTarget.status !== 'cancelled' && (
                                    <Button
                                        variant="outline"
                                        className="h-10 w-full rounded-xl"
                                        onClick={() => markPaid(detailTarget)}
                                    >
                                        Tandai Pembayaran Lunas
                                    </Button>
                                )}
                            </DrawerFooter>
                        </div>
                    )}
                </DrawerContent>
            </Drawer>
        </>
    );
}
