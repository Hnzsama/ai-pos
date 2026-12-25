import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    BarChart3,
    Download,
    FileSpreadsheet,
    FileText,
    RotateCcw,
} from 'lucide-react';
import { useMemo } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    XAxis,
} from 'recharts';
import { Combobox } from '@/components/combobox';
import { DataTable } from '@/components/data-table';
import { TenantPageHeader } from '@/components/tenant/page-header';
import {
    PeriodFilterButton,
    type PeriodPreset,
} from '@/components/tenant/period-filter-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    type ChartConfig,
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate, formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type ProductReportRow = {
    product_name: string;
    unit: string;
    total_qty: number;
    total_sales: number;
    share_percent: number;
};

type StoreReportRow = {
    tenant_id: number | null;
    tenant_name: string;
    orders_count: number;
    shipping_total: number;
    paid_amount: number;
    unpaid_amount: number;
    total_amount: number;
};

type OrderDetailRow = {
    id: number;
    order_number: string;
    created_at: string | null;
    tenant_name: string;
    status: string;
    payment_status: 'paid' | 'unpaid';
    payment_method: 'cash' | 'midtrans';
    subtotal_amount: number;
    shipping_cost: number;
    total_amount: number;
};

type Props = {
    summary: {
        totalOrders: number;
        completedOrders: number;
        cancelledOrders: number;
        subtotalRevenue: number;
        shippingRevenue: number;
        totalRevenue: number;
        paidRevenue: number;
        unpaidRevenue: number;
        overdueAmount: number;
        overdueCount: number;
        avgOrderValue: number;
    };
    trend: Array<{
        date: string;
        label: string;
        revenue: number;
        shipping: number;
        orders: number;
    }>;
    paymentBreakdown: Array<{
        name: string;
        value: number;
        key: string;
    }>;
    topProducts: ProductReportRow[];
    topStores: StoreReportRow[];
    orderDetails: OrderDetailRow[];
    stores: Array<{ id: number; name: string }>;
    filters: {
        period: string;
        from: string;
        to: string;
        tenant_id: string;
        payment_status: string;
    };
};

const revenueChartConfig = {
    revenue: { label: 'Omzet', color: 'var(--primary)' },
    shipping: { label: 'Ongkir', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const productChartConfig = {
    total_sales: { label: 'Penjualan', color: 'var(--primary)' },
} satisfies ChartConfig;

const paymentChartConfig = {
    paid: { label: 'Lunas', color: 'var(--primary)' },
    unpaid: { label: 'Belum Lunas', color: 'var(--chart-2)' },
    overdue: { label: 'Jatuh Tempo', color: 'var(--destructive)' },
} satisfies ChartConfig;

const PIE_COLORS: Record<string, string> = {
    paid: 'var(--primary)',
    unpaid: 'var(--chart-2)',
    overdue: 'var(--destructive)',
};

const statusLabels: Record<string, string> = {
    pending: 'Menunggu',
    confirmed: 'Diproses',
    shipped: 'Dikirim',
    received: 'Selesai',
    cancelled: 'Batal',
};

export default function SupplierReportsIndex({
    summary,
    trend,
    paymentBreakdown,
    topProducts,
    topStores,
    orderDetails,
    stores,
    filters,
}: Props) {
    const buildQueryParams = (override: Partial<Props['filters']> = {}): Record<string, string> => {
        const next = { ...filters, ...override };
        const params: Record<string, string> = {};

        if (next.period && next.period !== 'year') params.period = next.period;
        if (next.period === 'custom') {
            if (next.from) params.from = next.from;
            if (next.to) params.to = next.to;
        }
        if (next.tenant_id) params.tenant_id = next.tenant_id;
        if (next.payment_status && next.payment_status !== 'all') {
            params.payment_status = next.payment_status;
        }
        return params;
    };

    const applyFilters = (patch: Partial<Props['filters']>) => {
        router.get('/supplier/reports', buildQueryParams(patch), {
            preserveState: true,
            replace: true,
            preserveScroll: true,
        });
    };

    const exportUrl = (format: 'csv' | 'excel'): string => {
        const qs = new URLSearchParams({ ...buildQueryParams(), format }).toString();
        return `/supplier/reports/export?${qs}`;
    };

    const hasActiveFilters =
        filters.period !== 'year' ||
        filters.tenant_id !== '' ||
        filters.payment_status !== 'all';

    const storeOptions = useMemo(
        () => [
            { value: 'all', label: 'Semua Toko' },
            ...stores.map((s) => ({ value: String(s.id), label: s.name })),
        ],
        [stores],
    );

    const activePieData = useMemo(
        () => paymentBreakdown.filter((item) => item.value > 0),
        [paymentBreakdown],
    );

    const productColumns = useMemo<ColumnDef<ProductReportRow>[]>(
        () => [
            {
                accessorKey: 'product_name',
                header: 'Produk',
                cell: ({ row }) => (
                    <span className="text-xs font-semibold">{row.original.product_name}</span>
                ),
            },
            {
                accessorKey: 'total_qty',
                header: 'Qty Terjual',
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums">
                        {formatNumber(row.original.total_qty)} {row.original.unit}
                    </span>
                ),
            },
            {
                accessorKey: 'share_percent',
                header: 'Kontribusi',
                cell: ({ row }) => (
                    <div className="flex min-w-[110px] items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${Math.min(100, row.original.share_percent)}%` }}
                            />
                        </div>
                        <span className="w-10 text-right text-[11px] text-muted-foreground tabular-nums">
                            {row.original.share_percent}%
                        </span>
                    </div>
                ),
            },
            {
                accessorKey: 'total_sales',
                header: 'Total Penjualan',
                cell: ({ row }) => (
                    <span className="text-xs font-bold text-primary tabular-nums">
                        {formatRupiah(row.original.total_sales)}
                    </span>
                ),
            },
        ],
        [],
    );

    const storeColumns = useMemo<ColumnDef<StoreReportRow>[]>(
        () => [
            {
                accessorKey: 'tenant_name',
                header: 'Toko Pelanggan',
                cell: ({ row }) => (
                    <span className="text-xs font-semibold">{row.original.tenant_name}</span>
                ),
            },
            {
                accessorKey: 'orders_count',
                header: 'Total PO',
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums">{row.original.orders_count} PO</span>
                ),
            },
            {
                accessorKey: 'shipping_total',
                header: 'Total Ongkir',
                cell: ({ row }) => (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {formatRupiah(row.original.shipping_total)}
                    </span>
                ),
            },
            {
                accessorKey: 'paid_amount',
                header: 'Lunas',
                cell: ({ row }) => (
                    <span className="text-xs text-primary tabular-nums">
                        {formatRupiah(row.original.paid_amount)}
                    </span>
                ),
            },
            {
                accessorKey: 'unpaid_amount',
                header: 'Piutang',
                cell: ({ row }) => (
                    <span className="text-xs text-amber-600 tabular-nums dark:text-amber-400">
                        {formatRupiah(row.original.unpaid_amount)}
                    </span>
                ),
            },
            {
                accessorKey: 'total_amount',
                header: 'Total Order',
                cell: ({ row }) => (
                    <span className="text-xs font-bold tabular-nums">
                        {formatRupiah(row.original.total_amount)}
                    </span>
                ),
            },
        ],
        [],
    );

    const orderColumns = useMemo<ColumnDef<OrderDetailRow>[]>(
        () => [
            {
                accessorKey: 'order_number',
                header: 'No. PO',
                cell: ({ row }) => (
                    <div>
                        <p className="font-mono text-xs font-bold">{row.original.order_number}</p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            {row.original.created_at ? formatDate(row.original.created_at) : '-'}
                        </p>
                    </div>
                ),
            },
            {
                accessorKey: 'tenant_name',
                header: 'Toko',
                cell: ({ row }) => <span className="text-xs font-medium">{row.original.tenant_name}</span>,
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => (
                    <Badge variant="secondary" className="h-5 rounded-md px-2 text-[10px]">
                        {statusLabels[row.original.status] ?? row.original.status}
                    </Badge>
                ),
            },
            {
                accessorKey: 'payment_status',
                header: 'Pembayaran',
                cell: ({ row }) => {
                    const paid = row.original.payment_status === 'paid';
                    return (
                        <Badge
                            variant="secondary"
                            className={cn(
                                'h-5 rounded-md px-2 text-[10px]',
                                paid
                                    ? 'bg-primary/15 text-primary'
                                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                            )}
                        >
                            {paid ? 'Lunas' : 'Belum Lunas'}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'subtotal_amount',
                header: 'Subtotal',
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums">{formatRupiah(row.original.subtotal_amount)}</span>
                ),
            },
            {
                accessorKey: 'shipping_cost',
                header: 'Ongkir',
                cell: ({ row }) => (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {formatRupiah(row.original.shipping_cost)}
                    </span>
                ),
            },
            {
                accessorKey: 'total_amount',
                header: 'Total',
                cell: ({ row }) => (
                    <span className="text-xs font-bold text-primary tabular-nums">
                        {formatRupiah(row.original.total_amount)}
                    </span>
                ),
            },
            {
                id: 'invoice',
                header: 'Invoice',
                enableHiding: false,
                cell: ({ row }) => (
                    <div className="flex justify-end">
                        <Button asChild size="sm" variant="outline" className="h-7 gap-1 rounded-md px-2 text-[11px]">
                            <Link href={`/supplier/orders/${row.original.id}/invoice`}>
                                <FileText className="size-3" />
                                PDF
                            </Link>
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Laporan Penjualan Supplier" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={BarChart3}
                    title="Laporan Supplier"
                    description="Analisis omzet grosir, ongkir, piutang, produk terlaris, dan toko pelanggan."
                    action={
                        <div className="flex flex-wrap items-center gap-2">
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
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        size="sm"
                                        className="h-8 gap-1.5 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                    >
                                        <Download className="size-3.5" />
                                        Unduh
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                    <DropdownMenuItem asChild className="cursor-pointer text-xs">
                                        <a href={exportUrl('excel')}>
                                            <FileSpreadsheet className="mr-2 size-4 text-primary" />
                                            Unduh Excel (.xls)
                                        </a>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild className="cursor-pointer text-xs">
                                        <a href={exportUrl('csv')}>
                                            <FileText className="mr-2 size-4 text-muted-foreground" />
                                            Unduh CSV (.csv)
                                        </a>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    }
                />

                {/* Filter Bar */}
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
                            <SelectItem value="paid">Lunas</SelectItem>
                            <SelectItem value="unpaid">Belum Lunas</SelectItem>
                        </SelectContent>
                    </Select>
                    {hasActiveFilters && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-9 gap-1 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                            onClick={() =>
                                router.get('/supplier/reports', {}, { replace: true })
                            }
                        >
                            <RotateCcw className="size-3.5" />
                            Reset
                        </Button>
                    )}
                </div>

                {/* Detailed Summary Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total Nilai Order</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {formatRupiah(summary.totalRevenue)}
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            Barang {formatRupiah(summary.subtotalRevenue)}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total PO Aktif</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {summary.totalOrders}{' '}
                            <span className="text-[11px] font-normal text-muted-foreground">
                                ({summary.completedOrders} selesai)
                            </span>
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            Rata-rata {formatRupiah(summary.avgOrderValue)}/PO
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Sudah Terbayar</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {formatRupiah(summary.paidRevenue)}
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            Total ongkir {formatRupiah(summary.shippingRevenue)}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Piutang Berjalan</p>
                        <p className="mt-0.5 text-sm font-bold text-amber-600 tabular-nums sm:text-base dark:text-amber-400">
                            {formatRupiah(summary.unpaidRevenue)}
                        </p>
                        <p
                            className={cn(
                                'text-[10px] tabular-nums',
                                summary.overdueCount > 0
                                    ? 'font-semibold text-destructive'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {summary.overdueCount > 0
                                ? `${summary.overdueCount} jatuh tempo (${formatRupiah(summary.overdueAmount)})`
                                : 'Tidak ada yang lewat tempo'}
                        </p>
                    </div>
                </div>

                {/* Charts Row */}
                <div className="grid gap-3.5 lg:grid-cols-12">
                    <div className="min-w-0 overflow-hidden rounded-xl border bg-card p-3.5 lg:col-span-5">
                        <div className="mb-3">
                            <h2 className="text-sm font-bold">Tren Omzet &amp; Ongkir</h2>
                            <p className="text-[11px] text-muted-foreground">
                                Perkembangan penjualan sesuai periode.
                            </p>
                        </div>
                        {trend.length === 0 ? (
                            <p className="py-10 text-center text-xs text-muted-foreground">
                                Belum ada data pada periode ini.
                            </p>
                        ) : (
                            <ChartContainer config={revenueChartConfig} className="h-[220px] w-full min-w-0">
                                <AreaChart data={trend}>
                                    <CartesianGrid vertical={false} />
                                    <XAxis dataKey="label" tickLine={false} axisLine={false} />
                                    <ChartTooltip content={<ChartTooltipContent />} />
                                    <Area
                                        type="monotone"
                                        dataKey="revenue"
                                        stroke="var(--color-revenue)"
                                        fill="var(--color-revenue)"
                                        fillOpacity={0.18}
                                        strokeWidth={2}
                                    />
                                </AreaChart>
                            </ChartContainer>
                        )}
                    </div>

                    <div className="min-w-0 overflow-hidden rounded-xl border bg-card p-3.5 lg:col-span-3">
                        <div className="mb-3">
                            <h2 className="text-sm font-bold">Status Pembayaran</h2>
                            <p className="text-[11px] text-muted-foreground">
                                Proporsi lunas &amp; piutang.
                            </p>
                        </div>
                        {activePieData.length === 0 ? (
                            <p className="py-10 text-center text-xs text-muted-foreground">
                                Belum ada transaksi.
                            </p>
                        ) : (
                            <ChartContainer config={paymentChartConfig} className="mx-auto h-[220px] w-full min-w-0">
                                <PieChart>
                                    <ChartTooltip content={<ChartTooltipContent />} />
                                    <Pie
                                        data={activePieData}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius={48}
                                        outerRadius={76}
                                        paddingAngle={2}
                                    >
                                        {activePieData.map((entry) => (
                                            <Cell
                                                key={entry.key}
                                                fill={PIE_COLORS[entry.key] ?? 'var(--primary)'}
                                            />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ChartContainer>
                        )}
                    </div>

                    <div className="min-w-0 overflow-hidden rounded-xl border bg-card p-3.5 lg:col-span-4">
                        <div className="mb-3">
                            <h2 className="text-sm font-bold">Produk Grosir Terlaris</h2>
                            <p className="text-[11px] text-muted-foreground">
                                Berdasarkan total penjualan PO.
                            </p>
                        </div>
                        {topProducts.length === 0 ? (
                            <p className="py-10 text-center text-xs text-muted-foreground">
                                Belum ada data penjualan.
                            </p>
                        ) : (
                            <ChartContainer config={productChartConfig} className="h-[220px] w-full min-w-0">
                                <BarChart data={topProducts.slice(0, 6)}>
                                    <CartesianGrid vertical={false} />
                                    <XAxis
                                        dataKey="product_name"
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(v: string) =>
                                            v.length > 9 ? `${v.slice(0, 9)}…` : v
                                        }
                                    />
                                    <ChartTooltip content={<ChartTooltipContent />} />
                                    <Bar
                                        dataKey="total_sales"
                                        fill="var(--color-total_sales)"
                                        radius={[6, 6, 0, 0]}
                                    />
                                </BarChart>
                            </ChartContainer>
                        )}
                    </div>
                </div>

                {/* DataTable Tabs */}
                <Tabs defaultValue="products" className="space-y-3">
                    <div className="overflow-x-auto pb-0.5">
                        <TabsList className="inline-flex h-9 w-max rounded-xl">
                            <TabsTrigger value="products" className="rounded-lg px-3.5 text-xs">
                                Produk Terlaris ({topProducts.length})
                            </TabsTrigger>
                            <TabsTrigger value="stores" className="rounded-lg px-3.5 text-xs">
                                Toko Pelanggan ({topStores.length})
                            </TabsTrigger>
                            <TabsTrigger value="orders" className="rounded-lg px-3.5 text-xs">
                                Rincian PO ({orderDetails.length})
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="products" className="mt-0">
                        <div className="rounded-xl border bg-card p-3.5">
                            <DataTable
                                columns={productColumns}
                                data={topProducts}
                                searchPlaceholder="Cari nama produk..."
                                emptyMessage="Belum ada data penjualan produk pada filter ini."
                                pageSize={10}
                            />
                        </div>
                    </TabsContent>

                    <TabsContent value="stores" className="mt-0">
                        <div className="rounded-xl border bg-card p-3.5">
                            <DataTable
                                columns={storeColumns}
                                data={topStores}
                                searchPlaceholder="Cari toko pelanggan..."
                                emptyMessage="Belum ada toko pelanggan pada filter ini."
                                pageSize={10}
                            />
                        </div>
                    </TabsContent>

                    <TabsContent value="orders" className="mt-0">
                        <div className="rounded-xl border bg-card p-3.5">
                            <DataTable
                                columns={orderColumns}
                                data={orderDetails}
                                searchPlaceholder="Cari nomor PO atau toko..."
                                emptyMessage="Belum ada PO pada filter ini."
                                pageSize={10}
                            />
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
        </>
    );
}
