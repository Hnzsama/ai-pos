import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    ArrowUpRight,
    BarChart3,
    CheckCircle2,
    Clock,
    CreditCard,
    Crown,
    Download,
    Printer,
    ReceiptText,
    Store,
    TrendingUp,
    Truck,
    Wallet,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate, formatDateTime, formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type PlanBreakdown = {
    plan_name: string;
    count: number;
    revenue: number;
    admin_fee: number;
    share: number;
};

type MethodBreakdown = {
    method_name: string;
    count: number;
    revenue: number;
    admin_fee: number;
    share: number;
};

type TopAccount = {
    key: string;
    account_name: string;
    account_type: 'tenant' | 'supplier';
    account_href: string;
    count: number;
    revenue: number;
    last_paid_at: string | null;
};

type RecentInvoice = {
    id: number;
    invoice_number: string;
    account_name: string;
    account_type: 'tenant' | 'supplier';
    plan_name: string;
    method_name: string;
    admin_fee: number;
    amount: number;
    paid_at: string | null;
};

type Props = {
    filters: {
        period: string;
        from: string;
        to: string;
        account_type: string;
    };
    summary: {
        totalRevenue: number;
        netRevenue: number;
        tenantRevenue: number;
        supplierRevenue: number;
        totalAdminFee: number;
        mrr: number;
        arr: number;
        activePaidCount: number;
        activeTenantPaidCount: number;
        activeSupplierPaidCount: number;
        paidInvoiceCount: number;
        pendingInvoiceCount: number;
        pendingTotal: number;
        avgOrderValue: number;
    };
    byPlan: PlanBreakdown[];
    byMethod: MethodBreakdown[];
    topAccounts: TopAccount[];
    recentInvoices: RecentInvoice[];
    trendChart: Array<{ label: string; tenant: number; supplier: number }>;
};

const chartConfig = {
    tenant: { label: 'Tenant', color: 'var(--chart-1)' },
    supplier: { label: 'Supplier', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const planColumns: ColumnDef<PlanBreakdown>[] = [
    {
        accessorKey: 'plan_name',
        header: 'Nama Paket',
        cell: ({ row }) => (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Crown className="size-3 text-primary" />
                {row.original.plan_name}
            </span>
        ),
    },
    {
        accessorKey: 'count',
        header: 'Transaksi Lunas',
        cell: ({ row }) => (
            <span className="text-xs tabular-nums">{formatNumber(row.original.count)}</span>
        ),
    },
    {
        accessorKey: 'share',
        header: 'Kontribusi',
        cell: ({ row }) => (
            <div className="flex min-w-[110px] items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.min(100, row.original.share)}%` }}
                    />
                </div>
                <span className="w-10 text-right text-[11px] text-muted-foreground tabular-nums">
                    {row.original.share}%
                </span>
            </div>
        ),
    },
    {
        accessorKey: 'admin_fee',
        header: 'Biaya Admin',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {formatRupiah(row.original.admin_fee)}
            </span>
        ),
    },
    {
        accessorKey: 'revenue',
        header: 'Total Pendapatan',
        cell: ({ row }) => (
            <span className="text-xs font-bold text-primary tabular-nums">
                {formatRupiah(row.original.revenue)}
            </span>
        ),
    },
];

const methodColumns: ColumnDef<MethodBreakdown>[] = [
    {
        accessorKey: 'method_name',
        header: 'Metode Pembayaran',
        cell: ({ row }) => (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <CreditCard className="size-3 text-primary" />
                {row.original.method_name}
            </span>
        ),
    },
    {
        accessorKey: 'count',
        header: 'Jumlah Invoice',
        cell: ({ row }) => (
            <span className="text-xs tabular-nums">{formatNumber(row.original.count)}</span>
        ),
    },
    {
        accessorKey: 'share',
        header: 'Porsi',
        cell: ({ row }) => (
            <div className="flex min-w-[110px] items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.min(100, row.original.share)}%` }}
                    />
                </div>
                <span className="w-10 text-right text-[11px] text-muted-foreground tabular-nums">
                    {row.original.share}%
                </span>
            </div>
        ),
    },
    {
        accessorKey: 'admin_fee',
        header: 'Biaya Admin',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {formatRupiah(row.original.admin_fee)}
            </span>
        ),
    },
    {
        accessorKey: 'revenue',
        header: 'Total Nominal',
        cell: ({ row }) => (
            <span className="text-xs font-bold text-primary tabular-nums">
                {formatRupiah(row.original.revenue)}
            </span>
        ),
    },
];

const topAccountColumns: ColumnDef<TopAccount>[] = [
    {
        accessorKey: 'account_name',
        header: 'Akun',
        cell: ({ row }) => {
            const acc = row.original;
            const isSupplier = acc.account_type === 'supplier';
            return (
                <div className="space-y-1">
                    <Link
                        href={acc.account_href}
                        className="inline-flex items-center gap-1 text-xs font-semibold hover:text-primary hover:underline"
                    >
                        {acc.account_name}
                        <ArrowUpRight className="size-3 opacity-60" />
                    </Link>
                    <div>
                        <Badge
                            variant="outline"
                            className={cn(
                                'h-5 gap-1 rounded-md px-1.5 text-[10px] font-medium',
                                isSupplier
                                    ? 'border-border bg-muted/50 text-foreground'
                                    : 'border-primary/25 bg-primary/10 text-primary',
                            )}
                        >
                            {isSupplier ? (
                                <Truck className="size-2.5" />
                            ) : (
                                <Store className="size-2.5" />
                            )}
                            {isSupplier ? 'Supplier' : 'Tenant'}
                        </Badge>
                    </div>
                </div>
            );
        },
    },
    {
        accessorKey: 'count',
        header: 'Invoice Lunas',
        cell: ({ row }) => (
            <span className="text-xs tabular-nums">{formatNumber(row.original.count)}</span>
        ),
    },
    {
        accessorKey: 'last_paid_at',
        header: 'Bayar Terakhir',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {row.original.last_paid_at ? formatDate(row.original.last_paid_at) : '-'}
            </span>
        ),
    },
    {
        accessorKey: 'revenue',
        header: 'Total Kontribusi',
        cell: ({ row }) => (
            <span className="text-xs font-bold text-primary tabular-nums">
                {formatRupiah(row.original.revenue)}
            </span>
        ),
    },
];

const invoiceColumns: ColumnDef<RecentInvoice>[] = [
    {
        accessorKey: 'invoice_number',
        header: 'No. Invoice',
        cell: ({ row }) => (
            <span className="font-mono text-xs font-semibold">{row.original.invoice_number}</span>
        ),
    },
    {
        accessorKey: 'account_name',
        header: 'Akun',
        cell: ({ row }) => (
            <div>
                <p className="text-xs font-semibold">{row.original.account_name}</p>
                <p className="text-[10px] text-muted-foreground capitalize">
                    {row.original.account_type}
                </p>
            </div>
        ),
    },
    {
        id: 'plan_method',
        header: 'Paket & Metode',
        cell: ({ row }) => (
            <div>
                <p className="text-xs font-medium">{row.original.plan_name}</p>
                <p className="text-[10px] text-muted-foreground">{row.original.method_name}</p>
            </div>
        ),
    },
    {
        accessorKey: 'amount',
        header: 'Nominal',
        cell: ({ row }) => (
            <div className="tabular-nums">
                <p className="text-xs font-bold">{formatRupiah(row.original.amount)}</p>
                {row.original.admin_fee > 0 && (
                    <p className="text-[10px] text-muted-foreground">
                        adm {formatRupiah(row.original.admin_fee)}
                    </p>
                )}
            </div>
        ),
    },
    {
        accessorKey: 'paid_at',
        header: 'Waktu Lunas',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {row.original.paid_at ? formatDateTime(row.original.paid_at) : '-'}
            </span>
        ),
    },
    {
        id: 'actions',
        header: 'Aksi',
        enableHiding: false,
        cell: ({ row }) => (
            <Button
                asChild
                size="sm"
                variant="outline"
                className="h-7 gap-1 rounded-lg px-2.5 text-[11px] font-medium"
            >
                <a
                    href={`/admin/invoices/${row.original.id}/receipt`}
                    target="_blank"
                    rel="noreferrer"
                >
                    <Printer className="size-3" />
                    PDF
                </a>
            </Button>
        ),
    },
];

export default function AdminReportsIndex({
    filters,
    summary,
    byPlan,
    byMethod,
    topAccounts,
    recentInvoices,
    trendChart,
}: Props) {
    const applyFilters = (patch: Partial<Props['filters']>) => {
        const next = {
            period: filters.period || 'all',
            from: filters.from || '',
            to: filters.to || '',
            account_type: filters.account_type || '',
            ...patch,
        };

        router.get(
            '/admin/reports',
            {
                period: next.period !== 'all' ? next.period : undefined,
                from: next.period === 'custom' && next.from ? next.from : undefined,
                to: next.period === 'custom' && next.to ? next.to : undefined,
                account_type:
                    next.account_type && next.account_type !== 'all'
                        ? next.account_type
                        : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const exportParams = new URLSearchParams();
    if (filters.period && filters.period !== 'all') exportParams.set('period', filters.period);
    if (filters.period === 'custom' && filters.from) exportParams.set('from', filters.from);
    if (filters.period === 'custom' && filters.to) exportParams.set('to', filters.to);
    if (filters.account_type && filters.account_type !== 'all') {
        exportParams.set('account_type', filters.account_type);
    }
    const exportUrl = `/admin/reports/export${exportParams.toString() ? `?${exportParams.toString()}` : ''}`;

    const totalSplit = summary.tenantRevenue + summary.supplierRevenue;
    const tenantShare =
        totalSplit > 0 ? Math.round((summary.tenantRevenue / totalSplit) * 100) : 0;
    const supplierShare = totalSplit > 0 ? 100 - tenantShare : 0;

    return (
        <>
            <Head title="Laporan SaaS Platform" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={BarChart3}
                    title="Laporan SaaS Platform"
                    description="Analisis pendapatan langganan, MRR/ARR, biaya admin Midtrans, metode bayar, dan akun teratas."
                    action={
                        <div className="flex flex-wrap items-center gap-2">
                            <Select
                                value={filters.account_type || 'all'}
                                onValueChange={(value) =>
                                    applyFilters({ account_type: value === 'all' ? '' : value })
                                }
                            >
                                <SelectTrigger className="h-9 w-36 rounded-xl text-xs">
                                    <SelectValue placeholder="Semua Akun" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Akun</SelectItem>
                                    <SelectItem value="tenant">Tenant Toko</SelectItem>
                                    <SelectItem value="supplier">Supplier Grosir</SelectItem>
                                </SelectContent>
                            </Select>
                            <PeriodFilterButton
                                period={filters.period || 'all'}
                                from={filters.from || ''}
                                to={filters.to || ''}
                                includeAll
                                onApply={(next) =>
                                    applyFilters({
                                        period: next.period,
                                        from: next.from ?? '',
                                        to: next.to ?? '',
                                    })
                                }
                            />
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="h-9 gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                            >
                                <a href={exportUrl}>
                                    <Download className="size-3.5" />
                                    Unduh CSV
                                </a>
                            </Button>
                        </div>
                    }
                />

                {/* 5-Column KPI Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <CheckCircle2 className="size-3.5 text-primary" />
                            Pendapatan Lunas
                        </p>
                        <p className="mt-1 text-lg font-bold text-primary tabular-nums">
                            {formatRupiah(summary.totalRevenue)}
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            {formatNumber(summary.paidInvoiceCount)} invoice lunas
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Wallet className="size-3.5 text-primary" />
                            Pendapatan Bersih
                        </p>
                        <p className="mt-1 text-lg font-bold tabular-nums">
                            {formatRupiah(summary.netRevenue)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Setelah biaya admin</p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <TrendingUp className="size-3.5 text-primary" />
                            MRR Berjalan
                        </p>
                        <p className="mt-1 text-lg font-bold tabular-nums">
                            {formatRupiah(summary.mrr)}
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            ARR est. {formatRupiah(summary.arr)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <ReceiptText className="size-3.5 text-primary" />
                            Rata-rata Invoice
                        </p>
                        <p className="mt-1 text-lg font-bold tabular-nums">
                            {formatRupiah(summary.avgOrderValue)}
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            {summary.activePaidCount} aktif ({summary.activeTenantPaidCount} T ·{' '}
                            {summary.activeSupplierPaidCount} S)
                        </p>
                    </div>
                    <div className="col-span-2 bg-primary/5 px-4 py-3 sm:col-span-1">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <CreditCard className="size-3.5 text-primary" />
                            Total Biaya Admin
                        </p>
                        <p className="mt-1 text-lg font-bold text-primary tabular-nums">
                            {formatRupiah(summary.totalAdminFee)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Fee payment gateway</p>
                    </div>
                </div>

                {/* Split & Pending Strip */}
                <div className="flex flex-col gap-3 rounded-xl border bg-card px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                        <span className="font-semibold">Porsi Pendapatan:</span>
                        <span className="inline-flex items-center gap-1.5">
                            <Store className="size-3.5 text-primary" />
                            <span className="font-semibold tabular-nums">
                                {formatRupiah(summary.tenantRevenue)}
                            </span>
                            <span className="text-muted-foreground">Tenant ({tenantShare}%)</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Truck className="size-3.5 text-foreground" />
                            <span className="font-semibold tabular-nums">
                                {formatRupiah(summary.supplierRevenue)}
                            </span>
                            <span className="text-muted-foreground">
                                Supplier ({supplierShare}%)
                            </span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 border-l pl-4 text-muted-foreground">
                            <Clock className="size-3.5 text-primary" />
                            Menunggu:{' '}
                            <span className="font-semibold text-foreground tabular-nums">
                                {formatRupiah(summary.pendingTotal)}
                            </span>{' '}
                            ({summary.pendingInvoiceCount})
                        </span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted lg:w-48">
                        <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${tenantShare}%` }}
                        />
                        <div
                            className="h-full bg-muted-foreground/40 transition-all"
                            style={{ width: `${supplierShare}%` }}
                        />
                    </div>
                </div>

                {/* Chart + Top Plan Share */}
                <div className="grid gap-4 lg:grid-cols-12">
                    <div className="rounded-xl border bg-card p-4 lg:col-span-8">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <h2 className="text-sm font-bold">
                                    Tren Pendapatan (Tenant vs Supplier)
                                </h2>
                                <p className="text-[11px] text-muted-foreground">
                                    Otomatis harian untuk rentang ≤ 31 hari, bulanan untuk rentang
                                    lebih panjang.
                                </p>
                            </div>
                        </div>
                        <ChartContainer config={chartConfig} className="mt-4 h-[260px] w-full">
                            <BarChart data={trendChart}>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                                />
                                <ChartTooltip
                                    content={
                                        <ChartTooltipContent
                                            formatter={(value, name) => (
                                                <div className="flex w-full items-center justify-between gap-4">
                                                    <span className="text-muted-foreground capitalize">
                                                        {name}
                                                    </span>
                                                    <span className="font-mono font-semibold tabular-nums">
                                                        {formatRupiah(Number(value))}
                                                    </span>
                                                </div>
                                            )}
                                        />
                                    }
                                />
                                <ChartLegend content={<ChartLegendContent />} />
                                <Bar
                                    dataKey="tenant"
                                    fill="var(--color-tenant)"
                                    radius={[6, 6, 0, 0]}
                                />
                                <Bar
                                    dataKey="supplier"
                                    fill="var(--color-supplier)"
                                    radius={[6, 6, 0, 0]}
                                />
                            </BarChart>
                        </ChartContainer>
                    </div>

                    <div className="rounded-xl border bg-card p-4 lg:col-span-4">
                        <h2 className="text-sm font-bold">Komposisi Pendapatan per Paket</h2>
                        <p className="text-[11px] text-muted-foreground">
                            Porsi pendapatan dari tiap paket aktif di periode ini.
                        </p>
                        {byPlan.length > 0 ? (
                            <div className="mt-4 space-y-3">
                                {byPlan.map((plan) => (
                                    <div key={plan.plan_name} className="space-y-1.5">
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="truncate font-semibold">
                                                {plan.plan_name}
                                            </span>
                                            <span className="shrink-0 font-bold text-primary tabular-nums">
                                                {formatRupiah(plan.revenue)}
                                            </span>
                                        </div>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                            <div
                                                className="h-full rounded-full bg-primary transition-all"
                                                style={{ width: `${Math.min(100, plan.share)}%` }}
                                            />
                                        </div>
                                        <div className="flex items-center justify-between text-[10px] text-muted-foreground tabular-nums">
                                            <span>{formatNumber(plan.count)} transaksi</span>
                                            <span>{plan.share}%</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="mt-8 text-center text-xs text-muted-foreground">
                                Belum ada transaksi lunas pada periode ini.
                            </p>
                        )}
                    </div>
                </div>

                {/* Tabbed Breakdowns */}
                <div className="overflow-hidden rounded-xl border bg-card p-3.5">
                    <Tabs defaultValue="plans" className="space-y-3">
                        <TabsList className="h-auto w-fit flex-wrap gap-1 rounded-xl bg-muted/60 p-1">
                            <TabsTrigger
                                value="plans"
                                className="gap-1.5 rounded-lg px-3 py-1.5 text-xs data-[state=active]:bg-background"
                            >
                                <Crown className="size-3.5" />
                                Per Paket
                                <Badge variant="secondary" className="ml-0.5 h-4 px-1.5 text-[10px]">
                                    {byPlan.length}
                                </Badge>
                            </TabsTrigger>
                            <TabsTrigger
                                value="methods"
                                className="gap-1.5 rounded-lg px-3 py-1.5 text-xs data-[state=active]:bg-background"
                            >
                                <CreditCard className="size-3.5" />
                                Metode Bayar
                                <Badge variant="secondary" className="ml-0.5 h-4 px-1.5 text-[10px]">
                                    {byMethod.length}
                                </Badge>
                            </TabsTrigger>
                            <TabsTrigger
                                value="accounts"
                                className="gap-1.5 rounded-lg px-3 py-1.5 text-xs data-[state=active]:bg-background"
                            >
                                <Store className="size-3.5" />
                                Top Akun
                                <Badge variant="secondary" className="ml-0.5 h-4 px-1.5 text-[10px]">
                                    {topAccounts.length}
                                </Badge>
                            </TabsTrigger>
                            <TabsTrigger
                                value="invoices"
                                className="gap-1.5 rounded-lg px-3 py-1.5 text-xs data-[state=active]:bg-background"
                            >
                                <ReceiptText className="size-3.5" />
                                Invoice Lunas
                                <Badge variant="secondary" className="ml-0.5 h-4 px-1.5 text-[10px]">
                                    {recentInvoices.length}
                                </Badge>
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="plans" className="mt-0">
                            {byPlan.length > 0 ? (
                                <DataTable
                                    columns={planColumns}
                                    data={byPlan}
                                    searchPlaceholder="Cari nama paket..."
                                />
                            ) : (
                                <TenantEmptyState
                                    icon={Crown}
                                    title="Belum ada data paket"
                                    description="Tidak ada invoice lunas pada periode terpilih."
                                />
                            )}
                        </TabsContent>

                        <TabsContent value="methods" className="mt-0">
                            {byMethod.length > 0 ? (
                                <DataTable
                                    columns={methodColumns}
                                    data={byMethod}
                                    searchPlaceholder="Cari metode pembayaran..."
                                />
                            ) : (
                                <TenantEmptyState
                                    icon={CreditCard}
                                    title="Belum ada data metode"
                                    description="Tidak ada pembayaran terkonfirmasi pada periode terpilih."
                                />
                            )}
                        </TabsContent>

                        <TabsContent value="accounts" className="mt-0">
                            {topAccounts.length > 0 ? (
                                <DataTable
                                    columns={topAccountColumns}
                                    data={topAccounts}
                                    searchPlaceholder="Cari nama akun..."
                                />
                            ) : (
                                <TenantEmptyState
                                    icon={Store}
                                    title="Belum ada akun"
                                    description="Belum ada tenant atau supplier yang melakukan pembayaran."
                                />
                            )}
                        </TabsContent>

                        <TabsContent value="invoices" className="mt-0">
                            {recentInvoices.length > 0 ? (
                                <DataTable
                                    columns={invoiceColumns}
                                    data={recentInvoices}
                                    searchPlaceholder="Cari nomor invoice atau akun..."
                                />
                            ) : (
                                <TenantEmptyState
                                    icon={ReceiptText}
                                    title="Belum ada invoice lunas"
                                    description="Tidak ditemukan invoice lunas pada periode terpilih."
                                />
                            )}
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </>
    );
}
