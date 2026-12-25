import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeftRight,
    Banknote,
    Camera,
    ChevronRight,
    CreditCard,
    Crown,
    Lock,
    MessageCircle,
    Package,
    PackagePlus,
    PieChart as PieChartIcon,
    QrCode,
    Receipt,
    ReceiptText,
    ShoppingCart,
    TrendingUp,
    Trophy,
    Wallet,
} from 'lucide-react';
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
    YAxis,
} from 'recharts';
import { TenantEmptyState } from '@/components/tenant/page-header';
import { PeriodFilterButton } from '@/components/tenant/period-filter-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    type ChartConfig,
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import {
    buildWhatsAppUrl,
    formatDateTime,
    formatNumber,
    formatRupiah,
    getPaymentMethodLabel,
} from '@/lib/format';
import type { SubscriptionSummary } from '@/types/auth';

type Props = {
    filters: {
        period: string;
        from: string;
        to: string;
        label: string;
        trendLabel: string;
    };
    summary: {
        revenue: number;
        cogs: number;
        discountTotal: number;
        expenses: number;
        grossProfit: number;
        netProfit: number;
        grossMarginPercent: number;
        netMarginPercent: number;
        transactionsCount: number;
        voidCount: number;
        itemsSold: number;
        avgOrderValue: number;
    };
    lowStockProducts: Array<{
        id: number;
        name: string;
        unit: string;
        stock: number;
        min_stock: number;
        supplier_name: string | null;
        supplier_whatsapp: string | null;
    }>;
    pendingInvoices?: {
        count: number;
        totalAmount: number;
        latest: {
            id: number;
            invoice_number: string;
            plan_name: string;
            amount: number;
            due_at: string | null;
        } | null;
    };
    recentTransactions: Array<{
        id: number;
        invoice_number: string;
        customer_name: string | null;
        cashier_name: string | null;
        total_amount: number;
        gross_profit: number;
        payment_method: string;
        created_at: string;
    }>;
    trendChart: Array<{
        label: string;
        omzet: number;
        pengeluaran: number;
        laba: number;
    }>;
    paymentBreakdown: Array<{
        method: string;
        count: number;
        total: number;
        percent: number;
    }>;
    topProducts: Array<{
        name: string;
        qty: number;
        revenue: number;
        margin: number;
    }>;
    expenseBreakdown: Array<{
        category: string;
        count: number;
        total: number;
        percent: number;
    }>;
};

const chartConfig = {
    omzet: { label: 'Omzet', color: 'var(--chart-1)' },
    pengeluaran: { label: 'Pengeluaran', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const profitChartConfig = {
    laba: { label: 'Laba Bersih', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const paymentChartConfig = {
    cash: { label: 'Tunai', color: 'var(--chart-1)' },
    qris: { label: 'QRIS', color: 'var(--chart-2)' },
    transfer: { label: 'Transfer', color: 'var(--chart-3)' },
    debit: { label: 'Kartu Debit', color: 'var(--chart-4)' },
} satisfies ChartConfig;

const topProductChartConfig = {
    qty: { label: 'Qty Terjual', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const expenseChartConfig = {
    total: { label: 'Pengeluaran', color: 'var(--chart-3)' },
} satisfies ChartConfig;

const PAYMENT_COLORS: Record<string, string> = {
    cash: 'var(--chart-1)',
    qris: 'var(--chart-2)',
    transfer: 'var(--chart-3)',
    debit: 'var(--chart-4)',
};

const EXPENSE_COLORS = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
];

const quickActions = [
    { label: 'Kasir POS', href: '/tenant/pos', icon: ShoppingCart },
    { label: 'Scan AI', href: '/tenant/stock', icon: Camera },
    { label: 'Produk', href: '/tenant/products', icon: PackagePlus },
    { label: 'Biaya', href: '/tenant/expenses', icon: Receipt },
];

const getPaymentIcon = (method: string) => {
    switch (method) {
        case 'qris':
            return QrCode;
        case 'transfer':
            return ArrowLeftRight;
        case 'debit':
            return CreditCard;
        default:
            return Banknote;
    }
};

export default function TenantDashboard({
    filters,
    summary,
    lowStockProducts,
    pendingInvoices,
    recentTransactions,
    trendChart,
    paymentBreakdown,
    topProducts,
    expenseBreakdown,
}: Props) {
    const { props } = usePage<{ subscription: SubscriptionSummary | null }>();
    const subscription = props.subscription;
    const hasPendingInvoices = Boolean(pendingInvoices && pendingInvoices.count > 0);
    const hasLowStock = lowStockProducts.length > 0;

    return (
        <>
            <Head title="Beranda Toko" />
            <div className="space-y-3.5">
                {/* Alert Strips */}
                {(hasPendingInvoices || hasLowStock) && (
                    <div
                        className={`grid gap-2.5 ${
                            hasPendingInvoices && hasLowStock ? 'lg:grid-cols-2' : 'grid-cols-1'
                        }`}
                    >
                        {hasPendingInvoices && pendingInvoices && (
                            <Link
                                href="/tenant/invoices"
                                className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/[0.08] px-3.5 py-2.5 transition-colors hover:border-amber-500/60"
                            >
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                        <ReceiptText className="size-4" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold text-amber-800 dark:text-amber-200">
                                            {pendingInvoices.count} tagihan langganan AI belum dibayar
                                        </p>
                                        <p className="truncate text-[11px] text-muted-foreground">
                                            {pendingInvoices.latest
                                                ? `${pendingInvoices.latest.invoice_number} · ${pendingInvoices.latest.plan_name} · ${formatRupiah(pendingInvoices.totalAmount)}`
                                                : `Total ${formatRupiah(pendingInvoices.totalAmount)}`}
                                        </p>
                                    </div>
                                </div>
                                <Badge className="shrink-0 bg-amber-600 text-[10px] text-white hover:bg-amber-600">
                                    Bayar
                                </Badge>
                            </Link>
                        )}

                        {hasLowStock && (
                            <Link
                                href="/tenant/notifications"
                                className="flex items-center justify-between gap-3 rounded-xl border bg-card px-3.5 py-2.5 transition-colors hover:border-amber-500/40"
                            >
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
                                        <AlertTriangle className="size-4" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold">
                                            {lowStockProducts.length} barang stok menipis
                                        </p>
                                        <p className="truncate text-[11px] text-muted-foreground">
                                            {lowStockProducts.map((p) => p.name).slice(0, 3).join(', ')}
                                        </p>
                                    </div>
                                </div>
                                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                            </Link>
                        )}
                    </div>
                )}

                {/* Desktop Hero Row: Teal Summary + Quick Actions / Plan */}
                <div className="grid gap-3.5 xl:grid-cols-12">
                    <div className="flex flex-col justify-between rounded-xl bg-primary p-4 text-primary-foreground shadow-sm xl:col-span-8">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="text-xs text-primary-foreground/85">
                                    Omzet Penjualan · {filters.label}
                                </p>
                                <p className="mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">
                                    {formatRupiah(summary.revenue)}
                                </p>
                                <p className="mt-1 text-[11px] text-primary-foreground/85">
                                    {summary.transactionsCount} transaksi selesai
                                    {summary.voidCount > 0 ? ` · ${summary.voidCount} void` : ''}
                                </p>
                            </div>
                            <PeriodFilterButton
                                period={filters.period}
                                from={filters.from}
                                to={filters.to}
                                variant="onTeal"
                                onApply={(next) =>
                                    router.get('/tenant', next, {
                                        preserveState: true,
                                        replace: true,
                                    })
                                }
                            />
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-3 sm:grid-cols-4">
                            <div>
                                <p className="text-[11px] text-primary-foreground/85">Total HPP</p>
                                <p className="mt-0.5 truncate text-xs font-semibold sm:text-sm">
                                    {formatRupiah(summary.cogs)}
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] text-primary-foreground/85">
                                    Laba Kotor ({summary.grossMarginPercent}%)
                                </p>
                                <p className="mt-0.5 truncate text-xs font-semibold sm:text-sm">
                                    {formatRupiah(summary.grossProfit)}
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] text-primary-foreground/85">Pengeluaran</p>
                                <p className="mt-0.5 truncate text-xs font-semibold sm:text-sm">
                                    {formatRupiah(summary.expenses)}
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] text-primary-foreground/85">
                                    Laba Bersih ({summary.netMarginPercent}%)
                                </p>
                                <p className="mt-0.5 truncate text-xs font-semibold sm:text-sm">
                                    {formatRupiah(summary.netProfit)}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 xl:col-span-4">
                        <Card className="flex-1 gap-0 py-0 shadow-none">
                            <CardContent className="grid h-full grid-cols-4 gap-1 p-2 xl:grid-cols-2 xl:gap-2 xl:p-2.5">
                                {quickActions.map((item) => (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className="flex flex-col items-center justify-center gap-1.5 rounded-lg py-2 text-center transition-colors hover:bg-muted/60 active:scale-[0.98] xl:flex-row xl:justify-start xl:gap-2.5 xl:px-3"
                                    >
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                            <item.icon className="size-4.5" />
                                        </span>
                                        <span className="text-[11px] font-medium xl:text-xs">
                                            {item.label}
                                        </span>
                                    </Link>
                                ))}
                            </CardContent>
                        </Card>

                        <Link
                            href="/tenant/subscription"
                            className="flex items-center justify-between gap-3 rounded-xl border bg-card px-3.5 py-2.5 transition-colors hover:border-primary/40"
                        >
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    {subscription?.has_ai_access ? (
                                        <Crown className="size-4" />
                                    ) : (
                                        <Lock className="size-4" />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-semibold">
                                        Paket {subscription?.plan_name ?? 'Free / Basic'}
                                    </p>
                                    <p className="truncate text-[11px] text-muted-foreground">
                                        {subscription?.has_ai_access
                                            ? subscription.is_unlimited_ai
                                                ? 'Scan AI Unlimited aktif'
                                                : `Sisa ${subscription.ai_quota_remaining} / ${subscription.ai_quota_limit} scan`
                                            : 'Upgrade untuk scan kamera AI'}
                                    </p>
                                </div>
                            </div>
                            <Badge
                                variant="outline"
                                className="shrink-0 border-primary/30 text-[10px] text-primary"
                            >
                                {subscription?.has_ai_access ? 'Kelola' : 'Upgrade'}
                            </Badge>
                        </Link>
                    </div>
                </div>

                {/* Compact KPI Breakdown Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Transaksi Selesai</p>
                        <p className="mt-0.5 text-sm font-bold sm:text-base">
                            {formatNumber(summary.transactionsCount)}
                            <span className="ml-1 text-[11px] font-normal text-muted-foreground">nota</span>
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Rata-rata Nota</p>
                        <p className="mt-0.5 text-sm font-bold sm:text-base">
                            {formatRupiah(summary.avgOrderValue)}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Qty Terjual</p>
                        <p className="mt-0.5 text-sm font-bold sm:text-base">
                            {formatNumber(summary.itemsSold)}
                            <span className="ml-1 text-[11px] font-normal text-muted-foreground">unit</span>
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total Diskon</p>
                        <p className="mt-0.5 text-sm font-bold sm:text-base">
                            {formatRupiah(summary.discountTotal)}
                        </p>
                    </div>
                </div>

                {/* Primary Trend Charts (strictly follow active filter) */}
                <div className="grid min-w-0 gap-3.5 lg:grid-cols-12">
                    <Card className="min-w-0 gap-2 overflow-hidden py-3.5 shadow-none lg:col-span-7">
                        <CardHeader className="flex flex-row items-start justify-between gap-2 px-3.5 pb-0">
                            <div>
                                <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
                                    <TrendingUp className="size-4 text-primary" />
                                    Omzet & Pengeluaran
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    {filters.label} · {filters.trendLabel}
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="min-w-0 px-3.5">
                            <ChartContainer config={chartConfig} className="h-[220px] w-full min-w-0">
                                <BarChart accessibilityLayer data={trendChart}>
                                    <CartesianGrid vertical={false} />
                                    <XAxis
                                        dataKey="label"
                                        tickLine={false}
                                        tickMargin={8}
                                        axisLine={false}
                                        tick={{ fontSize: 11 }}
                                    />
                                    <ChartTooltip content={<ChartTooltipContent />} />
                                    <ChartLegend content={<ChartLegendContent />} />
                                    <Bar dataKey="omzet" fill="var(--color-omzet)" radius={4} />
                                    <Bar dataKey="pengeluaran" fill="var(--color-pengeluaran)" radius={4} />
                                </BarChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>

                    <Card className="min-w-0 gap-2 overflow-hidden py-3.5 shadow-none lg:col-span-5">
                        <CardHeader className="px-3.5 pb-0">
                            <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
                                <TrendingUp className="size-4 text-primary" />
                                Tren Laba Bersih
                            </CardTitle>
                            <CardDescription className="text-xs">
                                {filters.label} · {filters.trendLabel}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="min-w-0 px-3.5">
                            <ChartContainer config={profitChartConfig} className="h-[220px] w-full min-w-0">
                                <AreaChart accessibilityLayer data={trendChart}>
                                    <defs>
                                        <linearGradient id="fillLaba" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="var(--color-laba)" stopOpacity={0.35} />
                                            <stop offset="95%" stopColor="var(--color-laba)" stopOpacity={0.02} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid vertical={false} />
                                    <XAxis
                                        dataKey="label"
                                        tickLine={false}
                                        tickMargin={8}
                                        axisLine={false}
                                        tick={{ fontSize: 11 }}
                                    />
                                    <ChartTooltip content={<ChartTooltipContent />} />
                                    <Area
                                        dataKey="laba"
                                        type="monotone"
                                        fill="url(#fillLaba)"
                                        stroke="var(--color-laba)"
                                        strokeWidth={2}
                                    />
                                </AreaChart>
                            </ChartContainer>
                        </CardContent>
                    </Card>
                </div>

                {/* Breakdown Charts Row */}
                <div className="grid min-w-0 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                    <Card className="min-w-0 gap-2 overflow-hidden py-3.5 shadow-none">
                        <CardHeader className="px-3.5 pb-0">
                            <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
                                <PieChartIcon className="size-4 text-primary" />
                                Metode Pembayaran
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Proporsi omzet · {filters.label}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="min-w-0 px-3.5">
                            {paymentBreakdown.length === 0 ? (
                                <div className="flex h-[200px] items-center justify-center text-xs text-muted-foreground">
                                    Belum ada data pembayaran pada periode ini.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <ChartContainer
                                        config={paymentChartConfig}
                                        className="mx-auto aspect-square h-[150px] w-full max-w-[160px]"
                                    >
                                        <PieChart>
                                            <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                                            <Pie
                                                data={paymentBreakdown.map((item) => ({
                                                    name: getPaymentMethodLabel(item.method),
                                                    value: item.total,
                                                    method: item.method,
                                                }))}
                                                dataKey="value"
                                                nameKey="name"
                                                innerRadius={40}
                                                outerRadius={62}
                                                strokeWidth={2}
                                            >
                                                {paymentBreakdown.map((item) => (
                                                    <Cell
                                                        key={item.method}
                                                        fill={PAYMENT_COLORS[item.method] ?? 'var(--chart-5)'}
                                                    />
                                                ))}
                                            </Pie>
                                        </PieChart>
                                    </ChartContainer>
                                    <div className="space-y-1.5 text-xs">
                                        {paymentBreakdown.map((item) => (
                                            <div key={item.method} className="flex items-center justify-between gap-2">
                                                <span className="flex min-w-0 items-center gap-2">
                                                    <span
                                                        className="size-2.5 shrink-0 rounded-full"
                                                        style={{
                                                            backgroundColor:
                                                                PAYMENT_COLORS[item.method] ?? 'var(--chart-5)',
                                                        }}
                                                    />
                                                    <span className="truncate font-medium">
                                                        {getPaymentMethodLabel(item.method)}
                                                    </span>
                                                    <span className="text-[11px] text-muted-foreground">
                                                        {item.count}× · {item.percent}%
                                                    </span>
                                                </span>
                                                <span className="shrink-0 font-semibold">
                                                    {formatRupiah(item.total)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="min-w-0 gap-2 overflow-hidden py-3.5 shadow-none">
                        <CardHeader className="px-3.5 pb-0">
                            <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
                                <Trophy className="size-4 text-amber-500" />
                                Top 5 Produk Terlaris
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Qty & margin · {filters.label}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="min-w-0 px-3.5">
                            {topProducts.length === 0 ? (
                                <div className="flex h-[200px] items-center justify-center text-xs text-muted-foreground">
                                    Belum ada produk terjual pada periode ini.
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    <ChartContainer config={topProductChartConfig} className="h-[155px] w-full min-w-0">
                                        <BarChart
                                            accessibilityLayer
                                            data={topProducts.map((p) => ({
                                                ...p,
                                                shortName: p.name.length > 14 ? `${p.name.slice(0, 14)}…` : p.name,
                                            }))}
                                            layout="vertical"
                                            margin={{ left: 0, right: 8 }}
                                        >
                                            <CartesianGrid horizontal={false} />
                                            <YAxis
                                                dataKey="shortName"
                                                type="category"
                                                tickLine={false}
                                                axisLine={false}
                                                width={100}
                                                tick={{ fontSize: 11 }}
                                            />
                                            <XAxis type="number" hide />
                                            <ChartTooltip content={<ChartTooltipContent />} />
                                            <Bar dataKey="qty" fill="var(--color-qty)" radius={4} />
                                        </BarChart>
                                    </ChartContainer>
                                    <div className="divide-y text-[11px]">
                                        {topProducts.slice(0, 3).map((p) => (
                                            <div key={p.name} className="flex items-center justify-between gap-2 py-1">
                                                <span className="truncate font-medium">{p.name}</span>
                                                <span className="shrink-0 text-primary">
                                                    Margin {formatRupiah(p.margin)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="min-w-0 gap-2 overflow-hidden py-3.5 shadow-none md:col-span-2 xl:col-span-1">
                        <CardHeader className="px-3.5 pb-0">
                            <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
                                <Wallet className="size-4 text-primary" />
                                Rincian Pengeluaran
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Per kategori · {filters.label}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="min-w-0 px-3.5">
                            {expenseBreakdown.length === 0 ? (
                                <div className="flex h-[200px] items-center justify-center text-xs text-muted-foreground">
                                    Belum ada pengeluaran pada periode ini.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <ChartContainer config={expenseChartConfig} className="h-[155px] w-full min-w-0">
                                        <BarChart
                                            accessibilityLayer
                                            data={expenseBreakdown.map((e) => ({
                                                ...e,
                                                shortCat: e.category.length > 12 ? `${e.category.slice(0, 12)}…` : e.category,
                                            }))}
                                        >
                                            <CartesianGrid vertical={false} />
                                            <XAxis
                                                dataKey="shortCat"
                                                tickLine={false}
                                                axisLine={false}
                                                tick={{ fontSize: 10 }}
                                            />
                                            <ChartTooltip content={<ChartTooltipContent />} />
                                            <Bar dataKey="total" radius={4}>
                                                {expenseBreakdown.map((item, idx) => (
                                                    <Cell
                                                        key={item.category}
                                                        fill={EXPENSE_COLORS[idx % EXPENSE_COLORS.length]}
                                                    />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ChartContainer>
                                    <div className="space-y-1.5 text-xs">
                                        {expenseBreakdown.slice(0, 4).map((item, idx) => (
                                            <div key={item.category} className="flex items-center justify-between gap-2">
                                                <span className="flex min-w-0 items-center gap-2">
                                                    <span
                                                        className="size-2.5 shrink-0 rounded-full"
                                                        style={{
                                                            backgroundColor: EXPENSE_COLORS[idx % EXPENSE_COLORS.length],
                                                        }}
                                                    />
                                                    <span className="truncate font-medium">{item.category}</span>
                                                    <span className="text-[11px] text-muted-foreground">
                                                        {item.percent}%
                                                    </span>
                                                </span>
                                                <span className="shrink-0 font-semibold">
                                                    {formatRupiah(item.total)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Bottom Detail Row */}
                <div className="grid min-w-0 gap-3.5 lg:grid-cols-12">
                    <Card className="flex min-w-0 flex-col gap-0 overflow-hidden py-0 shadow-none lg:col-span-7">
                        <CardHeader className="flex flex-row items-center justify-between border-b px-4 py-3 [.border-b]:pb-3">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                                    <ReceiptText className="size-4 text-primary" />
                                    Transaksi Terbaru
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Penjualan selesai · {filters.label}
                                </CardDescription>
                            </div>
                            <Button
                                asChild
                                variant="ghost"
                                size="sm"
                                className="h-7 gap-0.5 rounded-lg px-2 text-xs text-primary hover:text-primary/80"
                            >
                                <Link href="/tenant/pos?tab=riwayat">
                                    Semua Riwayat
                                    <ChevronRight className="size-3.5" />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent className="flex-1 p-0">
                            {recentTransactions.length === 0 ? (
                                <div className="p-4">
                                    <TenantEmptyState
                                        icon={ShoppingCart}
                                        title="Belum ada transaksi"
                                        description="Catat penjualan pertama lewat Kasir POS."
                                        action={
                                            <Button
                                                asChild
                                                size="sm"
                                                className="h-9 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
                                            >
                                                <Link href="/tenant/pos">Buka Kasir POS</Link>
                                            </Button>
                                        }
                                    />
                                </div>
                            ) : (
                                <div className="divide-y">
                                    {recentTransactions.map((trx) => {
                                        const PayIcon = getPaymentIcon(trx.payment_method);
                                        return (
                                            <Link
                                                key={trx.id}
                                                href={`/tenant/pos?tab=riwayat&search=${encodeURIComponent(trx.invoice_number)}`}
                                                className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/45"
                                            >
                                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                    <PayIcon className="size-4" />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <p className="truncate font-mono text-xs font-semibold sm:text-[13px]">
                                                            {trx.invoice_number}
                                                        </p>
                                                        <Badge
                                                            variant="secondary"
                                                            className="h-4.5 rounded-md px-1.5 text-[10px] font-medium"
                                                        >
                                                            {getPaymentMethodLabel(trx.payment_method)}
                                                        </Badge>
                                                    </div>
                                                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                                        {trx.customer_name ?? 'Pelanggan Umum'}
                                                        {trx.cashier_name ? ` · ${trx.cashier_name}` : ''}
                                                        {' · '}
                                                        {formatDateTime(trx.created_at)}
                                                    </p>
                                                </div>
                                                <div className="shrink-0 text-right tabular-nums">
                                                    <p className="text-sm font-bold text-primary">
                                                        {formatRupiah(trx.total_amount)}
                                                    </p>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        Laba{' '}
                                                        <span className="font-medium text-foreground/80">
                                                            {formatRupiah(trx.gross_profit)}
                                                        </span>
                                                    </p>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="flex min-w-0 flex-col gap-0 overflow-hidden py-0 shadow-none lg:col-span-5">
                        <CardHeader className="flex flex-row items-center justify-between border-b px-4 py-3 [.border-b]:pb-3">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                                    <AlertTriangle className="size-4 text-amber-500" />
                                    Stok Kritikal
                                    {lowStockProducts.length > 0 && (
                                        <Badge className="h-4.5 rounded-full bg-amber-500/15 px-1.5 text-[10px] font-semibold text-amber-700 hover:bg-amber-500/15 dark:text-amber-300">
                                            {lowStockProducts.length}
                                        </Badge>
                                    )}
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Barang di bawah batas minimum
                                </CardDescription>
                            </div>
                            <Button
                                asChild
                                variant="ghost"
                                size="sm"
                                className="h-7 gap-0.5 rounded-lg px-2 text-xs text-primary hover:text-primary/80"
                            >
                                <Link href="/tenant/notifications">
                                    Lihat Semua
                                    <ChevronRight className="size-3.5" />
                                </Link>
                            </Button>
                        </CardHeader>
                        <CardContent className="flex flex-1 flex-col p-0">
                            {lowStockProducts.length === 0 ? (
                                <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-4 py-10 text-center">
                                    <Package className="size-7 text-primary/70" />
                                    <p className="text-xs font-semibold">Semua stok aman</p>
                                    <p className="text-[11px] text-muted-foreground">
                                        Tidak ada barang menyentuh batas minimum.
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y">
                                    {lowStockProducts.map((p) => {
                                        const isOut = p.stock <= 0;
                                        const ratio =
                                            p.min_stock > 0
                                                ? Math.min(100, Math.max(0, Math.round((p.stock / p.min_stock) * 100)))
                                                : 0;

                                        return (
                                            <div
                                                key={p.id}
                                                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/35"
                                            >
                                                <div
                                                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                                                        isOut
                                                            ? 'bg-destructive/12 text-destructive'
                                                            : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                                                    }`}
                                                >
                                                    <Package className="size-4" />
                                                </div>

                                                <div className="min-w-0 flex-1 space-y-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <p className="truncate text-xs font-semibold sm:text-[13px]">
                                                            {p.name}
                                                        </p>
                                                        <Badge
                                                            variant="secondary"
                                                            className={`h-4 shrink-0 rounded px-1.5 text-[10px] font-medium ${
                                                                isOut
                                                                    ? 'bg-destructive/15 text-destructive'
                                                                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                                            }`}
                                                        >
                                                            {isOut ? 'Habis' : 'Menipis'}
                                                        </Badge>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                                            <div
                                                                className={`h-full rounded-full transition-all ${
                                                                    isOut ? 'bg-destructive' : 'bg-amber-500'
                                                                }`}
                                                                style={{ width: `${ratio}%` }}
                                                            />
                                                        </div>
                                                        <span className="shrink-0 text-[10px] font-medium tabular-nums text-muted-foreground">
                                                            {formatNumber(p.stock)}/{formatNumber(p.min_stock)} {p.unit}
                                                        </span>
                                                    </div>

                                                    {p.supplier_name && (
                                                        <p className="truncate text-[10px] text-muted-foreground">
                                                            Supplier: {p.supplier_name}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex shrink-0 items-center gap-1.5">
                                                    {p.supplier_whatsapp && (
                                                        <Button
                                                            asChild
                                                            size="icon"
                                                            variant="outline"
                                                            className="size-7 rounded-lg"
                                                            aria-label={`Chat WA ${p.supplier_name ?? 'Supplier'}`}
                                                        >
                                                            <a
                                                                href={buildWhatsAppUrl(
                                                                    p.supplier_whatsapp,
                                                                    `Halo ${p.supplier_name ?? 'Supplier'}, stok ${p.name} sisa ${p.stock} ${p.unit}. Mohon info restock.`,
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
                                                        variant={isOut ? 'default' : 'outline'}
                                                        className={`h-7 rounded-lg px-2.5 text-[11px] ${
                                                            isOut
                                                                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                                                : ''
                                                        }`}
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

                            <div className="mt-auto border-t bg-muted/20 px-4 py-2.5">
                                <Link
                                    href="/tenant/stock?mode=stock_in"
                                    className="flex items-center justify-between text-xs font-medium text-primary transition-colors hover:text-primary/80"
                                >
                                    <span className="flex items-center gap-1.5">
                                        <Camera className="size-3.5" />
                                        Restock cepat dengan AI Scan
                                    </span>
                                    <ChevronRight className="size-3.5" />
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}
