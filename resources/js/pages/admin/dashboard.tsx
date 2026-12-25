import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Activity,
    ArrowRight,
    Clock,
    CreditCard,
    Crown,
    LayoutDashboard,
    ReceiptText,
    ScanLine,
    Store,
    Truck,
    Users,
} from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { DataTable } from '@/components/data-table';
import { TenantPageHeader } from '@/components/tenant/page-header';
import { PeriodFilterButton } from '@/components/tenant/period-filter-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    type ChartConfig,
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate, formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type RecentSub = {
    id: number;
    tenant_name: string;
    account_type: 'tenant' | 'supplier';
    plan_name: string;
    status: string;
    amount_paid: number;
    created_at: string;
};

type RecentInvoice = {
    id: number;
    invoice_number: string;
    account_name: string;
    plan_name: string;
    amount: number;
    admin_fee: number;
    status: string;
    created_at: string;
};

type PlanBreakdown = {
    name: string;
    count: number;
    revenue: number;
};

type Props = {
    filters: {
        period: string;
        from: string;
        to: string;
    };
    stats: {
        totalTenants: number;
        activeTenants: number;
        newTenants: number;
        totalSuppliers: number;
        activeSuppliers: number;
        newSuppliers: number;
        totalUsers: number;
        paidAiTenants: number;
        paidAiSuppliers: number;
        freeTenants: number;
        mrr: number;
        periodRevenue: number;
        periodTenantRevenue: number;
        periodSupplierRevenue: number;
        periodAdminFee: number;
        periodPaidCount: number;
        pendingInvoicesCount: number;
        pendingApprovals: number;
        totalAiScans: number;
        aiScansPeriod: number;
        aiScansSuccess: number;
        aiScansFailed: number;
        aiSuccessRate: number;
    };
    planBreakdown: PlanBreakdown[];
    recentSubscriptions: RecentSub[];
    recentInvoices: RecentInvoice[];
    chartData: Array<{
        label: string;
        revenue: number;
        scans: number;
    }>;
};

const chartConfig = {
    revenue: { label: 'Pendapatan', color: 'var(--chart-1)' },
    scans: { label: 'Scan AI', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const statusMeta: Record<string, { label: string; className: string }> = {
    active: { label: 'Aktif', className: 'bg-primary/15 text-primary' },
    paid: { label: 'Lunas', className: 'bg-primary/15 text-primary' },
    pending: { label: 'Menunggu', className: 'bg-primary/10 text-primary border border-primary/25' },
    expired: { label: 'Berakhir', className: 'bg-muted text-muted-foreground' },
    rejected: { label: 'Ditolak', className: 'bg-destructive/15 text-destructive' },
    cancelled: { label: 'Batal', className: 'bg-muted text-muted-foreground' },
    failed: { label: 'Gagal', className: 'bg-destructive/15 text-destructive' },
};

const subColumns: ColumnDef<RecentSub>[] = [
    {
        accessorKey: 'tenant_name',
        header: 'Akun',
        cell: ({ row }) => (
            <div>
                <p className="text-xs font-semibold">{row.original.tenant_name}</p>
                <p className="text-[10px] capitalize text-muted-foreground">
                    {row.original.account_type}
                </p>
            </div>
        ),
    },
    {
        accessorKey: 'plan_name',
        header: 'Paket',
        cell: ({ row }) => <span className="text-xs">{row.original.plan_name}</span>,
    },
    {
        accessorKey: 'amount_paid',
        header: 'Nominal',
        cell: ({ row }) => (
            <span className="text-xs font-bold tabular-nums">
                {row.original.amount_paid === 0
                    ? 'Gratis'
                    : formatRupiah(row.original.amount_paid)}
            </span>
        ),
    },
    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
            const meta = statusMeta[row.original.status] ?? {
                label: row.original.status,
                className: 'bg-muted text-muted-foreground',
            };
            return (
                <Badge
                    variant="secondary"
                    className={cn('h-5 rounded-md px-2 text-[10px] font-semibold', meta.className)}
                >
                    {meta.label}
                </Badge>
            );
        },
    },
    {
        accessorKey: 'created_at',
        header: 'Tanggal',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {formatDate(row.original.created_at)}
            </span>
        ),
    },
];

const invColumns: ColumnDef<RecentInvoice>[] = [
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
        cell: ({ row }) => <span className="text-xs font-medium">{row.original.account_name}</span>,
    },
    {
        accessorKey: 'plan_name',
        header: 'Paket',
        cell: ({ row }) => <span className="text-xs">{row.original.plan_name}</span>,
    },
    {
        accessorKey: 'amount',
        header: 'Total',
        cell: ({ row }) => (
            <div className="tabular-nums">
                <p className="text-xs font-bold">{formatRupiah(row.original.amount)}</p>
                {row.original.admin_fee > 0 && (
                    <p className="text-[10px] text-muted-foreground">
                        admin {formatRupiah(row.original.admin_fee)}
                    </p>
                )}
            </div>
        ),
    },
    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
            const meta = statusMeta[row.original.status] ?? {
                label: row.original.status,
                className: 'bg-muted text-muted-foreground',
            };
            return (
                <Badge
                    variant="secondary"
                    className={cn('h-5 rounded-md px-2 text-[10px] font-semibold', meta.className)}
                >
                    {meta.label}
                </Badge>
            );
        },
    },
    {
        accessorKey: 'created_at',
        header: 'Tanggal',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {formatDate(row.original.created_at)}
            </span>
        ),
    },
];

export default function AdminDashboard({
    filters,
    stats,
    planBreakdown,
    recentSubscriptions,
    recentInvoices,
    chartData,
}: Props) {
    const applyPeriod = (next: { period: string; from?: string; to?: string }) => {
        router.get(
            '/admin',
            {
                period: next.period,
                from: next.period === 'custom' ? next.from : undefined,
                to: next.period === 'custom' ? next.to : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const tenantShare =
        stats.periodRevenue > 0
            ? Math.round((stats.periodTenantRevenue / stats.periodRevenue) * 100)
            : 0;
    const supplierShare = stats.periodRevenue > 0 ? 100 - tenantShare : 0;

    return (
        <>
            <Head title="Dashboard Admin" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={LayoutDashboard}
                    title="Dashboard Platform"
                    description="Ringkasan performa SaaS POS, tenant, supplier, invoice, dan penggunaan AI Vision."
                    action={
                        <div className="flex flex-wrap items-center gap-2">
                            <PeriodFilterButton
                                period={filters.period || 'month'}
                                from={filters.from || ''}
                                to={filters.to || ''}
                                onApply={applyPeriod}
                                includeAll
                            />
                            <Button asChild size="sm" className="h-9 gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
                                <Link href="/admin/plans">
                                    <Crown className="size-3.5" />
                                    Kelola Paket
                                </Link>
                            </Button>
                        </div>
                    }
                />

                {/* Pending Alert Strip */}
                {(stats.pendingInvoicesCount > 0 || stats.pendingApprovals > 0) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/35 bg-primary/10 px-4 py-2.5 text-xs">
                        <div className="flex items-center gap-2">
                            <Clock className="size-4 text-primary" />
                            <span>
                                Ada <strong>{stats.pendingInvoicesCount} invoice</strong> &{' '}
                                <strong>{stats.pendingApprovals} langganan</strong> yang sedang menunggu pembayaran Midtrans.
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button asChild variant="outline" size="sm" className="h-7 rounded-lg text-[11px]">
                                <Link href="/admin/invoices?status=pending">Lihat Invoice</Link>
                            </Button>
                            <Button asChild size="sm" className="h-7 rounded-lg bg-primary text-[11px] text-primary-foreground">
                                <Link href="/admin/subscriptions?status=pending">Cek Langganan</Link>
                            </Button>
                        </div>
                    </div>
                )}

                {/* 5-Metric Executive Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card lg:grid-cols-5 lg:divide-y-0">
                    <Link href="/admin/reports" className="block px-4 py-3 transition-colors hover:bg-muted/40">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>Pendapatan Periode</span>
                            <CreditCard className="size-3.5 text-primary" />
                        </div>
                        <p className="mt-1 text-lg font-bold text-primary tabular-nums">
                            {formatRupiah(stats.periodRevenue)}
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                            {stats.periodPaidCount} invoice · admin {formatRupiah(stats.periodAdminFee)}
                        </p>
                    </Link>

                    <Link href="/admin/subscriptions" className="block px-4 py-3 transition-colors hover:bg-muted/40">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>MRR Berjalan</span>
                            <Crown className="size-3.5 text-primary" />
                        </div>
                        <p className="mt-1 text-lg font-bold tabular-nums">
                            {formatRupiah(stats.mrr)}
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                            {stats.paidAiTenants} tenant · {stats.paidAiSuppliers} supplier AI
                        </p>
                    </Link>

                    <Link href="/admin/tenants" className="block px-4 py-3 transition-colors hover:bg-muted/40">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>Tenant Aktif</span>
                            <Store className="size-3.5 text-primary" />
                        </div>
                        <p className="mt-1 text-lg font-bold tabular-nums">
                            {formatNumber(stats.activeTenants)}{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                / {stats.totalTenants}
                            </span>
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                            +{stats.newTenants} baru periode ini
                        </p>
                    </Link>

                    <Link href="/admin/suppliers" className="block px-4 py-3 transition-colors hover:bg-muted/40">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>Supplier Aktif</span>
                            <Truck className="size-3.5 text-primary" />
                        </div>
                        <p className="mt-1 text-lg font-bold tabular-nums">
                            {formatNumber(stats.activeSuppliers)}{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                / {stats.totalSuppliers}
                            </span>
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                            +{stats.newSuppliers} baru · {stats.totalUsers} total user
                        </p>
                    </Link>

                    <Link href="/admin/ai-logs" className="col-span-2 block px-4 py-3 transition-colors hover:bg-muted/40 lg:col-span-1">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>Scan AI Periode</span>
                            <ScanLine className="size-3.5 text-primary" />
                        </div>
                        <p className="mt-1 text-lg font-bold tabular-nums">
                            {formatNumber(stats.aiScansPeriod)}
                        </p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                            sukses {stats.aiSuccessRate}% · {stats.aiScansFailed} gagal
                        </p>
                    </Link>
                </div>

                {/* Charts Grid */}
                <div className="grid gap-4 lg:grid-cols-12">
                    <div className="overflow-hidden rounded-xl border bg-card p-4 lg:col-span-7">
                        <div className="mb-3">
                            <h2 className="flex items-center gap-1.5 text-sm font-bold">
                                <CreditCard className="size-4 text-primary" />
                                Tren Pendapatan Subscription
                            </h2>
                            <p className="text-[11px] text-muted-foreground">
                                Pembayaran invoice lunas mengikuti linimasa yang dipilih.
                            </p>
                        </div>
                        <ChartContainer config={chartConfig} className="h-[240px] w-full">
                            <AreaChart data={chartData}>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                                />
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
                    </div>

                    <div className="overflow-hidden rounded-xl border bg-card p-4 lg:col-span-5">
                        <div className="mb-3">
                            <h2 className="flex items-center gap-1.5 text-sm font-bold">
                                <Activity className="size-4 text-primary" />
                                Tren Penggunaan AI Scan
                            </h2>
                            <p className="text-[11px] text-muted-foreground">
                                Total request AI Vision ({formatNumber(stats.totalAiScans)} sepanjang waktu).
                            </p>
                        </div>
                        <ChartContainer config={chartConfig} className="h-[240px] w-full">
                            <BarChart data={chartData}>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                                <YAxis tickLine={false} axisLine={false} />
                                <ChartTooltip content={<ChartTooltipContent />} />
                                <Bar
                                    dataKey="scans"
                                    fill="var(--color-scans)"
                                    radius={[6, 6, 0, 0]}
                                />
                            </BarChart>
                        </ChartContainer>
                    </div>
                </div>

                {/* Revenue Split & Plan Breakdown */}
                <div className="grid gap-4 lg:grid-cols-12">
                    <div className="space-y-3 rounded-xl border bg-card p-4 lg:col-span-5">
                        <h2 className="text-sm font-bold">Kontribusi Tenant vs Supplier</h2>
                        <div className="space-y-3 text-xs">
                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 font-medium">
                                        <Store className="size-3.5 text-primary" />
                                        Tenant Toko
                                    </span>
                                    <span className="font-bold tabular-nums">
                                        {formatRupiah(stats.periodTenantRevenue)} ({tenantShare}%)
                                    </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                    <div className="h-full rounded-full bg-primary" style={{ width: `${tenantShare}%` }} />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                    <span className="flex items-center gap-1.5 font-medium">
                                        <Truck className="size-3.5 text-muted-foreground" />
                                        Supplier Grosir
                                    </span>
                                    <span className="font-bold tabular-nums">
                                        {formatRupiah(stats.periodSupplierRevenue)} ({supplierShare}%)
                                    </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                    <div className="h-full rounded-full bg-foreground/60" style={{ width: `${supplierShare}%` }} />
                                </div>
                            </div>

                            <div className="flex items-center justify-between border-t pt-2.5 text-[11px] text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Users className="size-3.5" />
                                    Tenant Gratis: {stats.freeTenants}
                                </span>
                                <Link href="/admin/reports" className="font-semibold text-primary hover:underline">
                                    Laporan lengkap →
                                </Link>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3 rounded-xl border bg-card p-4 lg:col-span-7">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-bold">Pendapatan per Paket (Periode Ini)</h2>
                            <Button asChild variant="ghost" size="sm" className="h-7 gap-1 text-xs text-primary">
                                <Link href="/admin/plans">
                                    Atur Paket
                                    <ArrowRight className="size-3" />
                                </Link>
                            </Button>
                        </div>
                        {planBreakdown.length === 0 ? (
                            <p className="py-6 text-center text-xs text-muted-foreground">
                                Belum ada invoice lunas pada periode yang dipilih.
                            </p>
                        ) : (
                            <div className="divide-y">
                                {planBreakdown.map((p) => (
                                    <div key={p.name} className="flex items-center justify-between py-2 text-xs">
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold">{p.name}</span>
                                            <Badge variant="secondary" className="h-4.5 rounded px-1.5 text-[10px]">
                                                {p.count} trx
                                            </Badge>
                                        </div>
                                        <span className="font-bold text-primary tabular-nums">
                                            {formatRupiah(p.revenue)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Tabbed Recent Activity */}
                <div className="overflow-hidden rounded-xl border bg-card">
                    <Tabs defaultValue="subscriptions">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
                            <TabsList className="h-9 rounded-lg">
                                <TabsTrigger value="subscriptions" className="gap-1.5 rounded-md text-xs">
                                    <Crown className="size-3.5" />
                                    Langganan Terbaru
                                </TabsTrigger>
                                <TabsTrigger value="invoices" className="gap-1.5 rounded-md text-xs">
                                    <ReceiptText className="size-3.5" />
                                    Invoice Terbaru
                                </TabsTrigger>
                            </TabsList>
                            <div className="flex items-center gap-2">
                                <Button asChild variant="outline" size="sm" className="h-8 gap-1 rounded-lg text-xs">
                                    <Link href="/admin/invoices">
                                        Semua Invoice
                                        <ArrowRight className="size-3" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        <TabsContent value="subscriptions" className="m-0 p-3.5">
                            <DataTable
                                columns={subColumns}
                                data={recentSubscriptions}
                                searchPlaceholder="Cari tenant, supplier, atau paket..."
                                pageSize={8}
                            />
                        </TabsContent>
                        <TabsContent value="invoices" className="m-0 p-3.5">
                            <DataTable
                                columns={invColumns}
                                data={recentInvoices}
                                searchPlaceholder="Cari nomor invoice atau akun..."
                                pageSize={8}
                            />
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </>
    );
}
