import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    BarChart3,
    ChevronRight,
    ClipboardList,
    LayoutGrid,
    Package,
    PieChart as PieChartIcon,
    ReceiptText,
    Store,
    TrendingUp,
    Truck,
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
} from 'recharts';
import { TenantPageHeader } from '@/components/tenant/page-header';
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
import { formatDateTime, formatNumber, formatRupiah } from '@/lib/format';
import type { SupplierProfileSummary } from '@/types/auth';

type Props = {
    summary: {
        totalOrders: number;
        pendingOrders: number;
        processingOrders: number;
        catalogProducts: number;
        lowStockCount: number;
        connectedStores: number;
        totalRevenue: number;
        paidRevenue: number;
        unpaidRevenue: number;
        overdueCount: number;
    };
    trendChart: Array<{ label: string; omzet: number; lunas: number }>;
    statusChart: Array<{ status: string; count: number }>;
    topProducts: Array<{ name: string; unit: string; qty: number; sales: number }>;
    lowStockCatalog: Array<{ id: number; name: string; unit: string; stock: number; price: number }>;
    recentOrders: Array<{
        id: number;
        order_number: string;
        tenant_name: string;
        total_amount: number;
        status: string;
        payment_status: string;
        created_at: string;
    }>;
};

const trendConfig = {
    omzet: { label: 'Nilai PO', color: 'var(--chart-1)' },
    lunas: { label: 'Terbayar', color: 'var(--chart-3)' },
} satisfies ChartConfig;

const productBarConfig = {
    sales: { label: 'Penjualan', color: 'var(--primary)' },
} satisfies ChartConfig;

const statusColors = ['var(--chart-1)', 'var(--chart-3)', 'var(--chart-5)', 'var(--chart-2)'];

const statusLabels: Record<string, string> = {
    pending: 'Menunggu',
    confirmed: 'Diproses',
    shipped: 'Dikirim',
    received: 'Selesai',
    cancelled: 'Batal',
};

export default function SupplierDashboard({
    summary,
    trendChart,
    statusChart,
    topProducts,
    lowStockCatalog,
    recentOrders,
}: Props) {
    const { props } = usePage<{ supplier: SupplierProfileSummary | null }>();
    const supplier = props.supplier;

    const statusConfig: ChartConfig = {};
    statusChart.forEach((row, idx) => {
        statusConfig[row.status] = {
            label: row.status,
            color: statusColors[idx % statusColors.length],
        };
    });

    const quickActions = [
        { label: 'Pesanan', href: '/supplier/orders', icon: ClipboardList },
        { label: 'Katalog', href: '/supplier/catalog', icon: Package },
        { label: 'Tagihan', href: '/supplier/invoices', icon: ReceiptText },
        { label: 'Toko', href: '/supplier/stores', icon: Store },
    ];

    return (
        <>
            <Head title="Dashboard Supplier" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={LayoutGrid}
                    title="Beranda Supplier"
                    description={`Ringkasan performa grosir ${supplier?.name ?? 'usaha Anda'}.`}
                />

                {/* Top Alert Banner for Pending / Overdue */}
                {(summary.pendingOrders > 0 || summary.overdueCount > 0) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/[0.08] px-3.5 py-2.5 text-xs">
                        <div className="flex items-center gap-2">
                            <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span className="font-medium text-amber-700 dark:text-amber-300">
                                {summary.pendingOrders > 0 && `${summary.pendingOrders} pesanan baru menunggu konfirmasi`}
                                {summary.pendingOrders > 0 && summary.overdueCount > 0 && ' · '}
                                {summary.overdueCount > 0 && `${summary.overdueCount} tagihan lewat jatuh tempo`}
                            </span>
                        </div>
                        <Button asChild size="sm" variant="outline" className="h-7 rounded-lg text-[11px]">
                            <Link href={summary.pendingOrders > 0 ? '/supplier/orders?status=pending' : '/supplier/invoices?payment_status=unpaid'}>
                                Tindak Lanjuti
                            </Link>
                        </Button>
                    </div>
                )}

                {/* Hero Banner + Quick Actions (Tenant-style 12-col Grid) */}
                <div className="grid gap-3.5 xl:grid-cols-12">
                    <div className="flex flex-col justify-between rounded-xl bg-primary p-4 text-primary-foreground shadow-sm xl:col-span-8">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <p className="text-xs text-primary-foreground/85">
                                    Total Nilai Pesanan ({summary.totalOrders} PO aktif)
                                </p>
                                <p className="mt-0.5 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">
                                    {formatRupiah(summary.totalRevenue)}
                                </p>
                            </div>
                            <Badge className="border-0 bg-primary-foreground/20 text-[11px] text-primary-foreground hover:bg-primary-foreground/20">
                                <Truck className="mr-1 size-3.5" />
                                {supplier?.supplier_type ?? 'Supplier'}
                            </Badge>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-primary-foreground/20 pt-3 sm:grid-cols-4">
                            <div>
                                <p className="text-[11px] text-primary-foreground/80">Sudah Lunas</p>
                                <p className="text-sm font-bold tabular-nums">
                                    {formatRupiah(summary.paidRevenue)}
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] text-primary-foreground/80">Piutang Tempo</p>
                                <p className="text-sm font-bold tabular-nums">
                                    {formatRupiah(summary.unpaidRevenue)}
                                </p>
                            </div>
                            <div>
                                <p className="text-[11px] text-primary-foreground/80">Pesanan Baru</p>
                                <p className="text-sm font-bold tabular-nums">{summary.pendingOrders} PO</p>
                            </div>
                            <div>
                                <p className="text-[11px] text-primary-foreground/80">Toko Aktif</p>
                                <p className="text-sm font-bold tabular-nums">{summary.connectedStores} toko</p>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="grid grid-cols-2 gap-2.5 xl:col-span-4">
                        {quickActions.map((item) => (
                            <Button
                                key={item.href}
                                asChild
                                variant="outline"
                                className="h-auto flex-col items-center justify-center gap-1.5 rounded-xl bg-card p-3.5 hover:border-primary/50 hover:bg-primary/5"
                            >
                                <Link href={item.href}>
                                    <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <item.icon className="size-4.5" />
                                    </span>
                                    <span className="text-xs font-semibold text-foreground">
                                        {item.label}
                                    </span>
                                </Link>
                            </Button>
                        ))}
                    </div>
                </div>

                {/* Charts Row */}
                <div className="grid gap-3.5 lg:grid-cols-12">
                    <div className="min-w-0 overflow-hidden rounded-xl border bg-card p-3.5 lg:col-span-8">
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="size-4 text-primary" />
                                <div>
                                    <h2 className="text-sm font-bold">Tren Pesanan 14 Hari Terakhir</h2>
                                    <p className="text-[11px] text-muted-foreground">Nilai PO masuk vs sudah terbayar.</p>
                                </div>
                            </div>
                            <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs text-primary">
                                <Link href="/supplier/reports">Laporan →</Link>
                            </Button>
                        </div>
                        <ChartContainer config={trendConfig} className="h-[220px] w-full min-w-0">
                            <AreaChart data={trendChart}>
                                <CartesianGrid vertical={false} />
                                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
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
                                    dataKey="lunas"
                                    stroke="var(--color-lunas)"
                                    fill="var(--color-lunas)"
                                    fillOpacity={0.14}
                                    strokeWidth={2}
                                />
                            </AreaChart>
                        </ChartContainer>
                    </div>

                    <div className="min-w-0 overflow-hidden rounded-xl border bg-card p-3.5 lg:col-span-4">
                        <div className="mb-2 flex items-center gap-2">
                            <PieChartIcon className="size-4 text-primary" />
                            <div>
                                <h2 className="text-sm font-bold">Status Pesanan</h2>
                                <p className="text-[11px] text-muted-foreground">Distribusi PO aktif saat ini.</p>
                            </div>
                        </div>
                        {statusChart.length === 0 ? (
                            <p className="py-12 text-center text-xs text-muted-foreground">Belum ada pesanan.</p>
                        ) : (
                            <div className="space-y-3">
                                <ChartContainer config={statusConfig} className="mx-auto h-[150px] w-full">
                                    <PieChart>
                                        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                                        <Pie
                                            data={statusChart}
                                            dataKey="count"
                                            nameKey="status"
                                            innerRadius={42}
                                            outerRadius={64}
                                            paddingAngle={2}
                                        >
                                            {statusChart.map((row, idx) => (
                                                <Cell key={row.status} fill={statusColors[idx % statusColors.length]} />
                                            ))}
                                        </Pie>
                                    </PieChart>
                                </ChartContainer>
                                <div className="grid grid-cols-2 gap-1.5 text-xs">
                                    {statusChart.map((row, idx) => (
                                        <div key={row.status} className="flex items-center justify-between rounded-md bg-muted/30 px-2 py-1">
                                            <span className="flex items-center gap-1.5 truncate">
                                                <span
                                                    className="size-2 shrink-0 rounded-full"
                                                    style={{ backgroundColor: statusColors[idx % statusColors.length] }}
                                                />
                                                {row.status}
                                            </span>
                                            <span className="font-bold tabular-nums">{row.count}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Top Products BarChart */}
                {topProducts.length > 0 && (
                    <div className="min-w-0 overflow-hidden rounded-xl border bg-card p-3.5">
                        <div className="mb-2 flex items-center gap-2">
                            <BarChart3 className="size-4 text-primary" />
                            <div>
                                <h2 className="text-sm font-bold">Top 5 Produk Grosir Terlaris</h2>
                                <p className="text-[11px] text-muted-foreground">Total nilai penjualan berdasarkan item PO.</p>
                            </div>
                        </div>
                        <ChartContainer config={productBarConfig} className="h-[190px] w-full min-w-0">
                            <BarChart data={topProducts}>
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="name"
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(v: string) => (v.length > 16 ? `${v.slice(0, 16)}…` : v)}
                                />
                                <ChartTooltip content={<ChartTooltipContent />} />
                                <Bar dataKey="sales" fill="var(--color-sales)" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ChartContainer>
                    </div>
                )}

                {/* Bottom Grid: Recent Orders + Low Stock Catalog */}
                <div className="grid gap-3.5 lg:grid-cols-12">
                    <div className="overflow-hidden rounded-xl border bg-card lg:col-span-7">
                        <div className="flex items-center justify-between border-b px-4 py-3">
                            <div className="flex items-center gap-2">
                                <ReceiptText className="size-4 text-primary" />
                                <h2 className="text-sm font-semibold">Pesanan Masuk Terbaru</h2>
                            </div>
                            <Button asChild variant="ghost" size="sm" className="h-7 gap-0.5 px-2 text-xs text-primary">
                                <Link href="/supplier/orders">
                                    Lihat Semua
                                    <ChevronRight className="size-3.5" />
                                </Link>
                            </Button>
                        </div>
                        {recentOrders.length === 0 ? (
                            <p className="py-8 text-center text-xs text-muted-foreground">Belum ada pesanan masuk.</p>
                        ) : (
                            <div className="divide-y">
                                {recentOrders.map((order) => (
                                    <Link
                                        key={order.id}
                                        href="/supplier/orders"
                                        className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/30"
                                    >
                                        <div className="min-w-0 space-y-0.5">
                                            <div className="flex items-center gap-2">
                                                <p className="font-mono text-xs font-bold">{order.order_number}</p>
                                                <Badge variant="secondary" className="h-4.5 rounded-md px-1.5 text-[10px]">
                                                    {statusLabels[order.status] ?? order.status}
                                                </Badge>
                                            </div>
                                            <p className="truncate text-[11px] text-muted-foreground">
                                                {order.tenant_name} · {formatDateTime(order.created_at)}
                                            </p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <p className="text-xs font-bold text-primary tabular-nums">
                                                {formatRupiah(order.total_amount)}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground">
                                                {order.payment_status === 'paid' ? 'Lunas' : 'Tempo'}
                                            </p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="overflow-hidden rounded-xl border bg-card lg:col-span-5">
                        <div className="flex items-center justify-between border-b px-4 py-3">
                            <div className="flex items-center gap-2">
                                <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
                                <h2 className="text-sm font-semibold">Stok Katalog Menipis</h2>
                            </div>
                            <Button asChild variant="ghost" size="sm" className="h-7 gap-0.5 px-2 text-xs text-primary">
                                <Link href="/supplier/catalog">
                                    Kelola
                                    <ChevronRight className="size-3.5" />
                                </Link>
                            </Button>
                        </div>
                        {lowStockCatalog.length === 0 ? (
                            <div className="flex flex-col items-center gap-1.5 py-8 text-center">
                                <Package className="size-6 text-primary/60" />
                                <p className="text-xs font-medium">Semua stok katalog aman</p>
                            </div>
                        ) : (
                            <div className="divide-y">
                                {lowStockCatalog.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between gap-2 px-4 py-3">
                                        <div className="min-w-0">
                                            <p className="truncate text-xs font-semibold">{item.name}</p>
                                            <p className="text-[11px] text-muted-foreground tabular-nums">
                                                {formatRupiah(item.price)}/{item.unit}
                                            </p>
                                        </div>
                                        <Badge variant="secondary" className="shrink-0 bg-destructive/15 text-[10px] font-bold text-destructive tabular-nums">
                                            Sisa {formatNumber(item.stock)} {item.unit}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
