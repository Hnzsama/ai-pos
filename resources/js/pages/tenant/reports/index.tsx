import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    BarChart3,
    CheckCircle2,
    ChevronRight,
    Clock,
    Download,
    Printer,
    RotateCcw,
} from 'lucide-react';
import { useMemo } from 'react';
import {
    Area,
    AreaChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    XAxis,
} from 'recharts';
import { DataTable } from '@/components/data-table';
import { TenantPageHeader } from '@/components/tenant/page-header';
import { PeriodFilterButton } from '@/components/tenant/period-filter-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    type ChartConfig,
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    formatDateTime,
    formatNumber,
    formatRupiah,
    getMovementTypeLabel,
    getPaymentMethodLabel,
} from '@/lib/format';

type MarginRow = {
    product_id: number;
    product_name: string;
    product_type: string;
    unit: string;
    qty_sold: number;
    avg_cost: number;
    avg_price: number;
    total_revenue: number;
    total_cost: number;
    total_margin: number;
    margin_percent: number;
};

type MovementRow = {
    id: number;
    product_name: string;
    unit: string;
    type: string;
    qty_change: number;
    stock_before: number;
    stock_after: number;
    unit_cost: number;
    total_cost: number;
    notes: string | null;
    creator_name?: string;
    created_at: string;
};

type PaymentRow = {
    method: string;
    count: number;
    total: number;
};

type ExpenseBreakdownRow = {
    category: string;
    is_system: boolean;
    count: number;
    total: number;
    percent: number;
};

type OpnameRow = {
    id: number;
    code: string;
    category_name: string;
    status: string;
    total_difference_value: number;
    finalized_at?: string | null;
    created_at: string;
};

type Props = {
    filters: {
        period: string;
        from: string;
        to: string;
        include_purchases: boolean;
        movement_type?: string;
        movement_product_id?: string;
    };
    summary: {
        totalRevenue: number;
        totalDiscount: number;
        totalTax: number;
        totalCost: number;
        grossProfit: number;
        totalExpenses: number;
        operationalExpenses?: number;
        poExpenses?: number;
        poCount?: number;
        totalStockPurchases: number;
        netProfit: number;
        netCashFlow?: number;
        avgOrderValue?: number;
        netMarginPercent?: number;
        transactionsCount: number;
    };
    marginRows: MarginRow[];
    paymentBreakdown: PaymentRow[];
    expenseBreakdown?: ExpenseBreakdownRow[];
    movements: MovementRow[];
    opnames: OpnameRow[];
    trendChart: Array<{ label: string; omzet: number; pengeluaran: number; laba: number }>;
    products?: Array<{ id: number; name: string }>;
};

const trendChartConfig = {
    omzet: { label: 'Omzet', color: 'var(--chart-1)' },
    pengeluaran: { label: 'Pengeluaran', color: 'var(--chart-4)' },
    laba: { label: 'Laba', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const paymentColors = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
];

const movementTypes = [
    { value: 'sale', label: 'Penjualan' },
    { value: 'stock_in', label: 'Barang Masuk' },
    { value: 'stock_out', label: 'Barang Keluar' },
    { value: 'opname', label: 'Stok Opname' },
    { value: 'void', label: 'Batal / Void' },
];

export default function TenantReportsIndex({
    filters,
    summary,
    marginRows,
    paymentBreakdown,
    expenseBreakdown = [],
    movements,
    opnames,
    trendChart,
    products = [],
}: Props) {
    const updateFilter = (patch: Partial<Props['filters']>) => {
        router.get(
            '/tenant/reports',
            {
                ...filters,
                ...patch,
            },
            { preserveState: true, replace: true, preserveScroll: true },
        );
    };

    const expenseColumns = useMemo<ColumnDef<ExpenseBreakdownRow>[]>(
        () => [
            {
                accessorKey: 'category',
                header: 'Kategori Biaya',
                cell: ({ row }) => (
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold">{row.original.category}</span>
                        {row.original.is_system && (
                            <Badge variant="outline" className="h-4.5 rounded-full border-primary/30 bg-primary/10 px-1.5 text-[9px] font-semibold text-primary">
                                Sistem · Kulakan
                            </Badge>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'count',
                header: 'Jumlah Catatan',
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums">{row.original.count} trx</span>
                ),
            },
            {
                accessorKey: 'percent',
                header: 'Porsi',
                cell: ({ row }) => (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {row.original.percent.toFixed(1)}%
                    </span>
                ),
            },
            {
                accessorKey: 'total',
                header: 'Total Nominal',
                cell: ({ row }) => (
                    <span className="text-xs font-bold tabular-nums">
                        {formatRupiah(row.original.total)}
                    </span>
                ),
            },
        ],
        [],
    );

    const grossMarginPercent =
        summary.totalRevenue > 0
            ? ((summary.grossProfit / summary.totalRevenue) * 100).toFixed(1)
            : '0.0';

    const totalPaymentAmount = paymentBreakdown.reduce((sum, p) => sum + p.total, 0);

    const paymentChartConfig = useMemo<ChartConfig>(() => {
        const cfg: ChartConfig = {};
        paymentBreakdown.forEach((item, idx) => {
            cfg[item.method] = {
                label: getPaymentMethodLabel(item.method),
                color: paymentColors[idx % paymentColors.length],
            };
        });
        return cfg;
    }, [paymentBreakdown]);

    const marginColumns = useMemo<ColumnDef<MarginRow>[]>(
        () => [
            {
                accessorKey: 'product_name',
                header: 'Item',
                cell: ({ row }) => (
                    <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">
                            {row.original.product_name}
                        </p>
                        <Badge
                            variant="outline"
                            className="mt-0.5 h-4.5 rounded-md px-1.5 text-[10px] font-medium"
                        >
                            {row.original.product_type === 'service' ? 'Jasa' : 'Barang'}
                        </Badge>
                    </div>
                ),
            },
            {
                accessorKey: 'qty_sold',
                header: 'Qty Terjual',
                cell: ({ row }) => (
                    <span className="whitespace-nowrap text-xs font-medium tabular-nums">
                        {formatNumber(row.original.qty_sold)} {row.original.unit}
                    </span>
                ),
            },
            {
                accessorKey: 'avg_cost',
                header: 'HPP Rata-rata',
                cell: ({ row }) => (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {formatRupiah(row.original.avg_cost)}
                    </span>
                ),
            },
            {
                accessorKey: 'avg_price',
                header: 'Harga Jual',
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums">
                        {formatRupiah(row.original.avg_price)}
                    </span>
                ),
            },
            {
                accessorKey: 'total_revenue',
                header: 'Omzet',
                cell: ({ row }) => (
                    <span className="text-xs font-semibold tabular-nums">
                        {formatRupiah(row.original.total_revenue)}
                    </span>
                ),
            },
            {
                accessorKey: 'total_margin',
                header: 'Margin',
                cell: ({ row }) => {
                    const m = row.original;
                    const positive = m.total_margin >= 0;
                    return (
                        <div className="whitespace-nowrap">
                            <span
                                className={`text-xs font-bold tabular-nums ${
                                    positive
                                        ? 'text-primary '
                                        : 'text-destructive'
                                }`}
                            >
                                {formatRupiah(m.total_margin)}
                            </span>
                            <span className="ml-1.5 text-[10px] text-muted-foreground tabular-nums">
                                ({m.margin_percent}%)
                            </span>
                        </div>
                    );
                },
            },
        ],
        [],
    );

    const paymentColumns = useMemo<ColumnDef<PaymentRow>[]>(
        () => [
            {
                accessorKey: 'method',
                header: 'Metode Pembayaran',
                cell: ({ row }) => (
                    <span className="text-xs font-semibold">
                        {getPaymentMethodLabel(row.original.method)}
                    </span>
                ),
            },
            {
                accessorKey: 'count',
                header: 'Transaksi',
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums">{row.original.count} trx</span>
                ),
            },
            {
                id: 'share',
                header: 'Proporsi',
                cell: ({ row }) => {
                    const pct =
                        totalPaymentAmount > 0
                            ? Math.round((row.original.total / totalPaymentAmount) * 100)
                            : 0;
                    return (
                        <div className="flex min-w-[120px] items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                <div
                                    className="h-full rounded-full bg-primary"
                                    style={{ width: `${pct}%` }}
                                />
                            </div>
                            <span className="w-8 text-right text-[11px] font-medium text-muted-foreground tabular-nums">
                                {pct}%
                            </span>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'total',
                header: 'Total',
                cell: ({ row }) => (
                    <span className="text-xs font-bold tabular-nums">
                        {formatRupiah(row.original.total)}
                    </span>
                ),
            },
        ],
        [totalPaymentAmount],
    );

    const movementColumns = useMemo<ColumnDef<MovementRow>[]>(
        () => [
            {
                accessorKey: 'created_at',
                header: 'Waktu',
                cell: ({ row }) => (
                    <span className="whitespace-nowrap text-[11px] text-muted-foreground tabular-nums">
                        {formatDateTime(row.original.created_at)}
                    </span>
                ),
            },
            {
                accessorKey: 'product_name',
                header: 'Barang',
                cell: ({ row }) => (
                    <span className="text-xs font-semibold">{row.original.product_name}</span>
                ),
            },
            {
                accessorKey: 'type',
                header: 'Jenis',
                cell: ({ row }) => (
                    <Badge variant="outline" className="h-5 rounded-md px-2 text-[10px]">
                        {getMovementTypeLabel(row.original.type)}
                    </Badge>
                ),
            },
            {
                accessorKey: 'qty_change',
                header: 'Perubahan',
                cell: ({ row }) => {
                    const pos = row.original.qty_change >= 0;
                    return (
                        <Badge
                            variant="secondary"
                            className={
                                pos
                                    ? 'h-5 rounded-md bg-primary/15 px-2 text-[10px] font-bold text-primary tabular-nums '
                                    : 'h-5 rounded-md bg-destructive/15 px-2 text-[10px] font-bold text-destructive tabular-nums'
                            }
                        >
                            {pos ? `+${row.original.qty_change}` : row.original.qty_change}{' '}
                            {row.original.unit}
                        </Badge>
                    );
                },
            },
            {
                id: 'before_after',
                header: 'Stok Awal → Akhir',
                cell: ({ row }) => (
                    <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                        {formatNumber(row.original.stock_before)} →{' '}
                        <span className="font-medium text-foreground">
                            {formatNumber(row.original.stock_after)}
                        </span>
                    </span>
                ),
            },
            {
                accessorKey: 'notes',
                header: 'Catatan',
                cell: ({ row }) => (
                    <span className="max-w-[200px] truncate text-xs text-muted-foreground">
                        {row.original.notes ?? '-'}
                    </span>
                ),
            },
        ],
        [],
    );

    const opnameColumns = useMemo<ColumnDef<OpnameRow>[]>(
        () => [
            {
                accessorKey: 'code',
                header: 'Kode & Waktu',
                cell: ({ row }) => (
                    <Link
                        href={`/tenant/opname/${row.original.id}`}
                        className="block hover:underline"
                    >
                        <p className="font-mono text-xs font-bold">{row.original.code}</p>
                        <p className="text-[11px] font-normal text-muted-foreground">
                            {formatDateTime(row.original.created_at)}
                        </p>
                    </Link>
                ),
            },
            {
                accessorKey: 'category_name',
                header: 'Kategori',
                cell: ({ row }) => (
                    <Badge variant="outline" className="h-5 rounded-md px-2 text-[10px]">
                        {row.original.category_name}
                    </Badge>
                ),
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => {
                    const isDone = row.original.status === 'finalized';
                    return (
                        <Badge
                            variant="secondary"
                            className={
                                isDone
                                    ? 'h-5 gap-1 rounded-md bg-primary/15 px-2 text-[10px] text-primary '
                                    : 'h-5 gap-1 rounded-md bg-amber-500/15 px-2 text-[10px] text-amber-700 dark:text-amber-300'
                            }
                        >
                            {isDone ? (
                                <CheckCircle2 className="size-3" />
                            ) : (
                                <Clock className="size-3" />
                            )}
                            {isDone ? 'Selesai' : 'Draft'}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'total_difference_value',
                header: 'Nilai Selisih',
                cell: ({ row }) => {
                    const val = row.original.total_difference_value;
                    return (
                        <span
                            className={`text-xs font-bold tabular-nums ${
                                val < 0
                                    ? 'text-destructive'
                                    : val > 0
                                      ? 'text-primary '
                                      : 'text-muted-foreground'
                            }`}
                        >
                            {val > 0 ? `+${formatRupiah(val)}` : formatRupiah(val)}
                        </span>
                    );
                },
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => (
                    <Button asChild size="sm" variant="outline" className="h-7 gap-0.5 rounded-md px-2.5 text-[11px]">
                        <Link href={`/tenant/opname/${row.original.id}`}>
                            Detail
                            <ChevronRight className="size-3" />
                        </Link>
                    </Button>
                ),
            },
        ],
        [],
    );

    const hasMovementFilters = Boolean(filters.movement_type || filters.movement_product_id);

    return (
        <>
            <Head title="Laporan Keuangan & Stok" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={BarChart3}
                    title="Laporan & Laba Rugi"
                    description={`Periode ${filters.from} s/d ${filters.to}`}
                    action={
                        <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                            <PeriodFilterButton
                                period={filters.period}
                                from={filters.from}
                                to={filters.to}
                                onApply={(next) => updateFilter(next)}
                            />
                            <Button
                                asChild
                                size="sm"
                                className="h-8 rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                <a
                                    href={`/tenant/reports/export?period=${filters.period}&from=${filters.from}&to=${filters.to}&type=margin`}
                                >
                                    <Download className="mr-1 size-3.5" />
                                    CSV
                                </a>
                            </Button>
                            <Button
                                variant="outline"
                                size="icon"
                                aria-label="Cetak laporan"
                                className="size-8 rounded-lg"
                                onClick={() => window.print()}
                            >
                                <Printer className="size-3.5" />
                            </Button>
                        </div>
                    }
                />

                {/* Compact P&L Summary Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Omzet Penjualan</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {formatRupiah(summary.totalRevenue)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                            {summary.transactionsCount} trx
                            {summary.totalDiscount > 0
                                ? ` · diskon ${formatRupiah(summary.totalDiscount)}`
                                : ''}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total HPP</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {formatRupiah(summary.totalCost)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                            pajak {formatRupiah(summary.totalTax)}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Laba Kotor</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {formatRupiah(summary.grossProfit)}
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            margin {grossMarginPercent}%
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Laba Bersih</p>
                        <p
                            className={`mt-0.5 text-sm font-bold tabular-nums sm:text-base ${
                                summary.netProfit < 0
                                    ? 'text-destructive'
                                    : 'text-primary '
                            }`}
                        >
                            {formatRupiah(summary.netProfit)}
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            margin {summary.netMarginPercent ?? 0}% · ops {formatRupiah(summary.operationalExpenses ?? summary.totalExpenses)}
                        </p>
                    </div>
                </div>

                {/* 2-Column P&L vs Cash Flow Breakdown */}
                <div className="grid gap-3.5 md:grid-cols-2">
                    <div className="space-y-2 rounded-xl border bg-card p-3.5 text-xs">
                        <div className="flex items-center justify-between border-b pb-2">
                            <h2 className="text-sm font-bold">Laba Rugi (Akuntansi)</h2>
                            <Badge variant="secondary" className="text-[10px]">
                                Rata-rata {formatRupiah(summary.avgOrderValue ?? 0)}/trx
                            </Badge>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                            <span>Omzet Penjualan ({summary.transactionsCount} trx)</span>
                            <span className="font-medium text-foreground tabular-nums">{formatRupiah(summary.totalRevenue)}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                            <span>Pajak</span>
                            <span className="tabular-nums">− {formatRupiah(summary.totalTax)}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                            <span>HPP Barang Terjual</span>
                            <span className="tabular-nums">− {formatRupiah(summary.totalCost)}</span>
                        </div>
                        <div className="flex justify-between border-t pt-1.5 font-semibold">
                            <span>Laba Kotor ({grossMarginPercent}%)</span>
                            <span className="text-primary tabular-nums">{formatRupiah(summary.grossProfit)}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                            <span>Biaya Operasional (non-PO)</span>
                            <span className="tabular-nums">− {formatRupiah(summary.operationalExpenses ?? summary.totalExpenses)}</span>
                        </div>
                        <div className="flex justify-between border-t pt-1.5 text-sm font-bold">
                            <span>Laba Bersih</span>
                            <span className={summary.netProfit < 0 ? 'text-destructive tabular-nums' : 'text-primary tabular-nums'}>
                                {formatRupiah(summary.netProfit)}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-2 rounded-xl border bg-card p-3.5 text-xs">
                        <div className="flex items-center justify-between border-b pb-2">
                            <h2 className="text-sm font-bold">Arus Kas (Kas Keluar / Masuk)</h2>
                            <Badge variant="outline" className="text-[10px]">
                                {summary.poCount ?? 0} PO diterima
                            </Badge>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                            <span>Uang Masuk Penjualan</span>
                            <span className="font-medium text-foreground tabular-nums">{formatRupiah(summary.totalRevenue)}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                            <span>Biaya Operasional</span>
                            <span className="tabular-nums">− {formatRupiah(summary.operationalExpenses ?? 0)}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                            <span>Pembelian PO Supplier (Kulakan)</span>
                            <span className="tabular-nums">− {formatRupiah(summary.poExpenses ?? 0)}</span>
                        </div>
                        <div className="flex justify-between border-t pt-1.5 text-sm font-bold">
                            <span>Arus Kas Bersih</span>
                            <span className={(summary.netCashFlow ?? 0) < 0 ? 'text-destructive tabular-nums' : 'text-primary tabular-nums'}>
                                {formatRupiah(summary.netCashFlow ?? 0)}
                            </span>
                        </div>
                        <p className="pt-1 text-[10px] leading-relaxed text-muted-foreground">
                            Pembelian PO supplier dicatat di Arus Kas agar tidak mengurangi Laba Rugi dua kali bersama HPP.
                        </p>
                    </div>
                </div>

                {/* Inline Stock Purchases Toggle */}
                <div className="flex items-center justify-between gap-3 rounded-xl border bg-card px-3.5 py-2.5">
                    <div className="min-w-0">
                        <p className="text-xs font-semibold">
                            Masukkan pembelian stok ke laba bersih
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                            Total barang masuk periode ini: {formatRupiah(summary.totalStockPurchases)}
                        </p>
                    </div>
                    <Switch
                        checked={filters.include_purchases}
                        onCheckedChange={(checked) =>
                            updateFilter({ include_purchases: checked })
                        }
                    />
                </div>

                {/* Charts Grid */}
                <div className="grid gap-3.5 lg:grid-cols-12">
                    <div className="min-w-0 overflow-hidden rounded-xl border bg-card p-3.5 lg:col-span-8">
                        <div className="mb-2">
                            <h2 className="text-sm font-bold">Tren Keuangan</h2>
                            <p className="text-[11px] text-muted-foreground">
                                Perbandingan omzet, pengeluaran, dan laba harian.
                            </p>
                        </div>
                        <ChartContainer
                            config={trendChartConfig}
                            className="h-[230px] w-full min-w-0"
                        >
                            <AreaChart accessibilityLayer data={trendChart}>
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="label"
                                    tickLine={false}
                                    tickMargin={8}
                                    axisLine={false}
                                />
                                <ChartTooltip content={<ChartTooltipContent />} />
                                <ChartLegend content={<ChartLegendContent />} />
                                <Area
                                    type="monotone"
                                    dataKey="omzet"
                                    stroke="var(--color-omzet)"
                                    fill="var(--color-omzet)"
                                    fillOpacity={0.18}
                                    strokeWidth={2}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="pengeluaran"
                                    stroke="var(--color-pengeluaran)"
                                    fill="var(--color-pengeluaran)"
                                    fillOpacity={0.14}
                                    strokeWidth={1.75}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="laba"
                                    stroke="var(--color-laba)"
                                    fill="var(--color-laba)"
                                    fillOpacity={0.18}
                                    strokeWidth={2}
                                />
                            </AreaChart>
                        </ChartContainer>
                    </div>

                    <div className="min-w-0 overflow-hidden rounded-xl border bg-card p-3.5 lg:col-span-4">
                        <div className="mb-2">
                            <h2 className="text-sm font-bold">Metode Pembayaran</h2>
                            <p className="text-[11px] text-muted-foreground">
                                Distribusi nilai transaksi pada periode ini.
                            </p>
                        </div>
                        {paymentBreakdown.length === 0 ? (
                            <div className="flex h-[200px] items-center justify-center text-xs text-muted-foreground">
                                Belum ada data pembayaran.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <ChartContainer
                                    config={paymentChartConfig}
                                    className="mx-auto h-[150px] w-full"
                                >
                                    <PieChart>
                                        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                                        <Pie
                                            data={paymentBreakdown}
                                            dataKey="total"
                                            nameKey="method"
                                            innerRadius={42}
                                            outerRadius={64}
                                            paddingAngle={2}
                                        >
                                            {paymentBreakdown.map((item, idx) => (
                                                <Cell
                                                    key={item.method}
                                                    fill={paymentColors[idx % paymentColors.length]}
                                                />
                                            ))}
                                        </Pie>
                                    </PieChart>
                                </ChartContainer>
                                <div className="space-y-1.5">
                                    {paymentBreakdown.map((item, idx) => (
                                        <div
                                            key={item.method}
                                            className="flex items-center justify-between text-xs"
                                        >
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className="size-2.5 shrink-0 rounded-full"
                                                    style={{
                                                        backgroundColor:
                                                            paymentColors[idx % paymentColors.length],
                                                    }}
                                                />
                                                <span className="font-medium">
                                                    {getPaymentMethodLabel(item.method)}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground">
                                                    ({item.count})
                                                </span>
                                            </div>
                                            <span className="font-semibold tabular-nums">
                                                {formatRupiah(item.total)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Detailed Tabs */}
                <Tabs defaultValue="margin">
                    <TabsList className="grid h-10 w-full grid-cols-5 rounded-xl sm:w-auto sm:inline-grid">
                        <TabsTrigger value="margin" className="rounded-lg px-2.5 text-xs">
                            Margin ({marginRows.length})
                        </TabsTrigger>
                        <TabsTrigger value="expenses" className="rounded-lg px-2.5 text-xs">
                            Biaya ({expenseBreakdown.length})
                        </TabsTrigger>
                        <TabsTrigger value="payment" className="rounded-lg px-2.5 text-xs">
                            Bayar ({paymentBreakdown.length})
                        </TabsTrigger>
                        <TabsTrigger value="movements" className="rounded-lg px-2.5 text-xs">
                            Stok ({movements.length})
                        </TabsTrigger>
                        <TabsTrigger value="opname" className="rounded-lg px-2.5 text-xs">
                            Opname ({opnames.length})
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="expenses" className="mt-3 space-y-2.5">
                        <div className="flex justify-end">
                            <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 rounded-lg text-xs">
                                <a href={`/tenant/reports/export?type=expenses&period=${filters.period}&from=${filters.from}&to=${filters.to}`}>
                                    <Download className="size-3.5" />
                                    Unduh CSV Biaya
                                </a>
                            </Button>
                        </div>
                        <div className="rounded-xl border bg-card p-3.5">
                            <DataTable
                                columns={expenseColumns}
                                data={expenseBreakdown}
                                searchPlaceholder="Cari kategori biaya..."
                                emptyMessage="Belum ada pengeluaran pada periode ini."
                                pageSize={10}
                            />
                        </div>
                    </TabsContent>

                    <TabsContent value="margin" className="mt-3">
                        <div className="rounded-xl border bg-card p-3.5">
                            <DataTable
                                columns={marginColumns}
                                data={marginRows}
                                searchPlaceholder="Cari nama barang atau jasa..."
                                emptyMessage="Belum ada penjualan pada periode ini."
                                pageSize={10}
                            />
                        </div>
                    </TabsContent>

                    <TabsContent value="payment" className="mt-3">
                        <div className="rounded-xl border bg-card p-3.5">
                            <DataTable
                                columns={paymentColumns}
                                data={paymentBreakdown}
                                searchPlaceholder="Cari metode pembayaran..."
                                emptyMessage="Belum ada data pembayaran pada periode ini."
                                pageSize={10}
                            />
                        </div>
                    </TabsContent>

                    <TabsContent value="movements" className="mt-3 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <Select
                                value={filters.movement_type || 'all'}
                                onValueChange={(v) =>
                                    updateFilter({ movement_type: v === 'all' ? '' : v })
                                }
                            >
                                <SelectTrigger className="h-8 w-auto min-w-[140px] rounded-lg bg-background text-xs">
                                    <SelectValue placeholder="Semua Jenis" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Jenis</SelectItem>
                                    {movementTypes.map((t) => (
                                        <SelectItem key={t.value} value={t.value}>
                                            {t.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {products.length > 0 && (
                                <Select
                                    value={filters.movement_product_id || 'all'}
                                    onValueChange={(v) =>
                                        updateFilter({
                                            movement_product_id: v === 'all' ? '' : v,
                                        })
                                    }
                                >
                                    <SelectTrigger className="h-8 w-auto min-w-[160px] rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="Semua Barang" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Barang</SelectItem>
                                        {products.map((p) => (
                                            <SelectItem key={p.id} value={String(p.id)}>
                                                {p.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}

                            {hasMovementFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 gap-1 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                                    onClick={() =>
                                        updateFilter({ movement_type: '', movement_product_id: '' })
                                    }
                                >
                                    <RotateCcw className="size-3.5" />
                                    Reset
                                </Button>
                            )}

                            <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="ml-auto h-8 rounded-lg text-xs"
                            >
                                <a
                                    href={`/tenant/reports/export?period=${filters.period}&from=${filters.from}&to=${filters.to}&type=movements`}
                                >
                                    <Download className="mr-1.5 size-3.5" />
                                    CSV Mutasi
                                </a>
                            </Button>
                        </div>

                        <div className="rounded-xl border bg-card p-3.5">
                            <DataTable
                                columns={movementColumns}
                                data={movements}
                                searchPlaceholder="Cari barang, jenis, atau catatan..."
                                emptyMessage="Tidak ada mutasi stok pada periode ini."
                                pageSize={10}
                            />
                        </div>
                    </TabsContent>

                    <TabsContent value="opname" className="mt-3">
                        <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                            <DataTable
                                columns={opnameColumns}
                                data={opnames}
                                searchPlaceholder="Cari kode atau kategori opname..."
                                emptyMessage="Tidak ada sesi opname pada periode ini."
                                pageSize={10}
                            />
                        </div>
                        <div className="md:hidden">
                            {opnames.length === 0 ? (
                                <div className="rounded-xl border bg-card py-8 text-center text-xs text-muted-foreground">
                                    Tidak ada sesi opname pada periode ini.
                                </div>
                            ) : (
                                <div className="divide-y overflow-hidden rounded-xl border bg-card">
                                    {opnames.map((o) => {
                                        const isDone = o.status === 'finalized';
                                        return (
                                            <Link
                                                key={o.id}
                                                href={`/tenant/opname/${o.id}`}
                                                className="flex items-center justify-between gap-3 p-3.5"
                                            >
                                                <div className="min-w-0">
                                                    <p className="font-mono text-xs font-bold">
                                                        {o.code}
                                                    </p>
                                                    <p className="text-[11px] text-muted-foreground">
                                                        {o.category_name} · {formatDateTime(o.created_at)}
                                                    </p>
                                                </div>
                                                <div className="shrink-0 text-right">
                                                    <Badge
                                                        variant="secondary"
                                                        className={
                                                            isDone
                                                                ? 'h-4.5 bg-primary/15 px-1.5 text-[10px] text-primary '
                                                                : 'h-4.5 bg-amber-500/15 px-1.5 text-[10px] text-amber-700 dark:text-amber-300'
                                                        }
                                                    >
                                                        {isDone ? 'Selesai' : 'Draft'}
                                                    </Badge>
                                                    <p
                                                        className={`mt-0.5 text-xs font-semibold tabular-nums ${
                                                            o.total_difference_value < 0
                                                                ? 'text-destructive'
                                                                : ''
                                                        }`}
                                                    >
                                                        {formatRupiah(o.total_difference_value)}
                                                    </p>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
        </>
    );
}
