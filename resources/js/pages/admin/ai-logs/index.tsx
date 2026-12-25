import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Activity,
    AlertTriangle,
    ArrowUpRight,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Cpu,
    Eye,
    Gauge,
    RotateCcw,
    ScanLine,
    Search,
    Store,
    Truck,
    XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Combobox } from '@/components/combobox';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { PeriodFilterButton } from '@/components/tenant/period-filter-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDateTime, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type UsageRow = {
    id: number;
    name: string;
    href: string;
    plan_name: string;
    ai_quota_limit: number;
    ai_quota_used: number;
    scans_success_count: number;
    scans_failed_count: number;
};

type LogRow = {
    id: number;
    account_type: 'tenant' | 'supplier';
    account_name: string;
    account_href: string | null;
    user_id: number | null;
    user_name: string;
    mode: string;
    provider: string;
    status: string;
    detected_count: number;
    error_message: string | null;
    processing_ms: number | null;
    created_at: string;
};

type PaginationMeta = {
    data: LogRow[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
};

type Props = {
    logs: PaginationMeta;
    usageByTenant: UsageRow[];
    usageBySupplier: UsageRow[];
    tenants: Array<{ id: number; name: string }>;
    modes: string[];
    providers: string[];
    summary: {
        total_scans: number;
        success_count: number;
        failed_count: number;
        success_rate: number;
        avg_processing_ms: number;
        scans_today: number;
    };
    filters: {
        period: string;
        from: string;
        to: string;
        status: string;
        account_type: string;
        tenant_id: string;
        mode: string;
        provider: string;
        search: string;
    };
};

function makeUsageColumns(entityLabel: string): ColumnDef<UsageRow>[] {
    return [
        {
            accessorKey: 'name',
            header: entityLabel,
            cell: ({ row }) => (
                <Link
                    href={row.original.href}
                    className="inline-flex items-center gap-1 text-xs font-semibold hover:text-primary hover:underline"
                >
                    {row.original.name}
                    <ArrowUpRight className="size-3 opacity-60" />
                </Link>
            ),
        },
        {
            accessorKey: 'plan_name',
            header: 'Paket Aktif',
            cell: ({ row }) => (
                <Badge
                    variant="outline"
                    className="h-5 rounded-md border-primary/25 bg-primary/10 px-2 text-[10px] font-semibold text-primary"
                >
                    {row.original.plan_name}
                </Badge>
            ),
        },
        {
            id: 'quota',
            header: 'Pemakaian Kuota AI',
            cell: ({ row }) => {
                const item = row.original;
                if (item.ai_quota_limit === -1) {
                    return (
                        <Badge
                            variant="outline"
                            className="h-5 gap-1 rounded-md border-primary/30 bg-primary/10 px-2 text-[10px] font-semibold text-primary"
                        >
                            <ScanLine className="size-2.5" />
                            Unlimited ({formatNumber(item.ai_quota_used)} terpakai)
                        </Badge>
                    );
                }
                if (item.ai_quota_limit === 0) {
                    return <span className="text-xs text-muted-foreground">Tidak aktif</span>;
                }
                const pct = Math.min(
                    100,
                    Math.round((item.ai_quota_used / item.ai_quota_limit) * 100),
                );
                return (
                    <div className="w-48 space-y-1">
                        <div className="flex justify-between text-[11px] tabular-nums">
                            <span className="font-medium">
                                {formatNumber(item.ai_quota_used)} /{' '}
                                {formatNumber(item.ai_quota_limit)}
                            </span>
                            <span className="text-muted-foreground">{pct}%</span>
                        </div>
                        <Progress value={pct} className="h-1.5" />
                    </div>
                );
            },
        },
        {
            id: 'counts',
            header: 'Berhasil / Gagal',
            cell: ({ row }) => (
                <div className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="font-semibold text-primary">
                        {formatNumber(row.original.scans_success_count)} sukses
                    </span>
                    <span className="text-muted-foreground">·</span>
                    <span
                        className={cn(
                            'font-semibold',
                            row.original.scans_failed_count > 0
                                ? 'text-destructive'
                                : 'text-muted-foreground',
                        )}
                    >
                        {formatNumber(row.original.scans_failed_count)} gagal
                    </span>
                </div>
            ),
        },
    ];
}

const tenantUsageColumns = makeUsageColumns('Tenant Toko');
const supplierUsageColumns = makeUsageColumns('Supplier Grosir');

export default function AdminAiLogsIndex({
    logs,
    usageByTenant,
    usageBySupplier,
    tenants,
    modes,
    providers,
    summary,
    filters,
}: Props) {
    const [searchInput, setSearchInput] = useState(filters.search ?? '');
    const [detailTarget, setDetailTarget] = useState<LogRow | null>(null);

    const tenantOptions = useMemo(
        () => [
            { value: 'all', label: 'Semua Tenant' },
            ...tenants.map((t) => ({ value: String(t.id), label: t.name })),
        ],
        [tenants],
    );

    const applyFilters = (patch: Partial<Props['filters']>) => {
        const next = {
            period: filters.period || 'all',
            from: filters.from || '',
            to: filters.to || '',
            status: filters.status || '',
            account_type: filters.account_type || '',
            tenant_id: filters.tenant_id || '',
            mode: filters.mode || '',
            provider: filters.provider || '',
            search: filters.search || '',
            ...patch,
        };

        router.get(
            '/admin/ai-logs',
            {
                period: next.period !== 'all' ? next.period : undefined,
                from: next.period === 'custom' && next.from ? next.from : undefined,
                to: next.period === 'custom' && next.to ? next.to : undefined,
                status: next.status && next.status !== 'all' ? next.status : undefined,
                account_type:
                    next.account_type && next.account_type !== 'all'
                        ? next.account_type
                        : undefined,
                tenant_id:
                    next.tenant_id && next.tenant_id !== 'all' ? next.tenant_id : undefined,
                mode: next.mode && next.mode !== 'all' ? next.mode : undefined,
                provider: next.provider && next.provider !== 'all' ? next.provider : undefined,
                search: next.search || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const hasActiveFilters = Boolean(
        (filters.period && filters.period !== 'all') ||
            filters.status ||
            filters.account_type ||
            filters.tenant_id ||
            filters.mode ||
            filters.provider ||
            filters.search,
    );

    const resetFilters = () => {
        setSearchInput('');
        router.get('/admin/ai-logs', {}, { preserveState: true, replace: true });
    };

    const logColumns: ColumnDef<LogRow>[] = [
        {
            accessorKey: 'created_at',
            header: 'Waktu',
            cell: ({ row }) => (
                <div className="min-w-[130px]">
                    <p className="text-xs font-medium tabular-nums">
                        {formatDateTime(row.original.created_at)}
                    </p>
                    <p className="text-[10px] text-muted-foreground tabular-nums">
                        #{row.original.id}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'account_name',
            header: 'Akun & Pengguna',
            cell: ({ row }) => {
                const log = row.original;
                const isSupplier = log.account_type === 'supplier';
                return (
                    <div className="min-w-[165px] space-y-1">
                        {log.account_href ? (
                            <Link
                                href={log.account_href}
                                className="inline-flex items-center gap-1 text-xs font-semibold hover:text-primary hover:underline"
                            >
                                {log.account_name}
                                <ArrowUpRight className="size-3 opacity-60" />
                            </Link>
                        ) : (
                            <span className="text-xs font-semibold">{log.account_name}</span>
                        )}
                        <div className="flex items-center gap-1.5">
                            <Badge
                                variant="outline"
                                className={cn(
                                    'h-4 gap-1 rounded px-1.5 text-[9px] font-medium',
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
                            <span className="truncate text-[10px] text-muted-foreground">
                                {log.user_name}
                            </span>
                        </div>
                    </div>
                );
            },
        },
        {
            id: 'engine',
            header: 'Mode & Provider',
            cell: ({ row }) => (
                <div className="space-y-0.5">
                    <p className="text-xs font-medium capitalize">{row.original.mode}</p>
                    <p className="inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                        <Cpu className="size-2.5" />
                        {row.original.provider}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'detected_count',
            header: 'Hasil & Durasi',
            cell: ({ row }) => (
                <div className="space-y-0.5 tabular-nums">
                    <p className="text-xs font-semibold">{row.original.detected_count} item</p>
                    <p className="text-[10px] text-muted-foreground">
                        {row.original.processing_ms ? `${row.original.processing_ms} ms` : '-'}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => {
                const ok = row.original.status === 'success';
                return (
                    <Badge
                        variant="outline"
                        className={cn(
                            'h-6 gap-1 rounded-lg border px-2 text-[10px] font-semibold',
                            ok
                                ? 'border-primary/30 bg-primary/10 text-primary'
                                : 'border-destructive/30 bg-destructive/10 text-destructive',
                        )}
                    >
                        {ok ? (
                            <CheckCircle2 className="size-3" />
                        ) : (
                            <XCircle className="size-3" />
                        )}
                        {ok ? 'Sukses' : 'Gagal'}
                    </Badge>
                );
            },
        },
        {
            id: 'actions',
            header: 'Aksi',
            enableHiding: false,
            cell: ({ row }) => (
                <Button
                    size="sm"
                    variant="outline"
                    className="h-7 gap-1 rounded-lg px-2.5 text-[11px] font-medium"
                    onClick={() => setDetailTarget(row.original)}
                >
                    <Eye className="size-3" />
                    Detail
                </Button>
            ),
        },
    ];

    return (
        <>
            <Head title="Monitoring Penggunaan AI" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={ScanLine}
                    title="Monitoring Penggunaan AI"
                    description="Pantau performa AI Vision, kuota tenant & supplier, waktu proses, dan riwayat error."
                    action={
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
                    }
                />

                {/* 5-Column KPI Strip */}
                <div className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card sm:grid-cols-3 lg:grid-cols-5">
                    <button
                        type="button"
                        onClick={() => applyFilters({ status: '' })}
                        className={cn(
                            'flex flex-col items-start gap-1 border-b border-r px-4 py-3 text-left transition-colors hover:bg-muted/40 lg:border-b-0',
                            !filters.status && 'bg-primary/5 ring-1 ring-inset ring-primary/30',
                        )}
                    >
                        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <ScanLine className="size-3.5 text-primary" />
                            Total Scan AI
                        </span>
                        <span className="text-xl font-bold tabular-nums">
                            {formatNumber(summary.total_scans)}
                        </span>
                        <span className="text-[10px] text-muted-foreground tabular-nums">
                            {formatNumber(summary.scans_today)} scan hari ini
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => applyFilters({ status: 'success' })}
                        className={cn(
                            'flex flex-col items-start gap-1 border-b border-r px-4 py-3 text-left transition-colors hover:bg-muted/40 lg:border-b-0',
                            filters.status === 'success' &&
                                'bg-primary/5 ring-1 ring-inset ring-primary/30',
                        )}
                    >
                        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <CheckCircle2 className="size-3.5 text-primary" />
                            Berhasil
                        </span>
                        <span className="text-xl font-bold text-primary tabular-nums">
                            {formatNumber(summary.success_count)}
                        </span>
                        <span className="text-[10px] text-muted-foreground">Deteksi sukses</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => applyFilters({ status: 'failed' })}
                        className={cn(
                            'flex flex-col items-start gap-1 border-b border-r px-4 py-3 text-left transition-colors hover:bg-muted/40 lg:border-b-0',
                            filters.status === 'failed' &&
                                'bg-destructive/5 ring-1 ring-inset ring-destructive/30',
                        )}
                    >
                        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <AlertTriangle
                                className={cn(
                                    'size-3.5',
                                    summary.failed_count > 0
                                        ? 'text-destructive'
                                        : 'text-primary',
                                )}
                            />
                            Gagal
                        </span>
                        <span
                            className={cn(
                                'text-xl font-bold tabular-nums',
                                summary.failed_count > 0 && 'text-destructive',
                            )}
                        >
                            {formatNumber(summary.failed_count)}
                        </span>
                        <span className="text-[10px] text-muted-foreground">Perlu dicek</span>
                    </button>

                    <div className="border-b border-r px-4 py-3 lg:border-b-0">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Activity className="size-3.5 text-primary" />
                            Rasio Sukses
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {summary.success_rate}%
                        </p>
                        <p className="text-[10px] text-muted-foreground">Akurasi pemrosesan</p>
                    </div>

                    <div className="col-span-2 bg-primary/5 px-4 py-3 sm:col-span-1">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Gauge className="size-3.5 text-primary" />
                            Rata-rata Durasi
                        </p>
                        <p className="mt-1 text-xl font-bold text-primary tabular-nums">
                            {formatNumber(summary.avg_processing_ms)} ms
                        </p>
                        <p className="text-[10px] text-muted-foreground">Kecepatan respons AI</p>
                    </div>
                </div>

                {/* Tabbed Content */}
                <div className="overflow-hidden rounded-xl border bg-card">
                    <Tabs defaultValue="logs">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/20 px-3 py-2.5">
                            <TabsList className="h-auto flex-wrap gap-1 rounded-xl bg-muted/60 p-1">
                                <TabsTrigger
                                    value="logs"
                                    className="gap-1.5 rounded-lg px-3 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    <ScanLine className="size-3.5" />
                                    Log Request AI
                                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                        {formatNumber(logs.total)}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger
                                    value="tenant-quota"
                                    className="gap-1.5 rounded-lg px-3 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    <Store className="size-3.5" />
                                    Kuota Tenant
                                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                        {usageByTenant.length}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger
                                    value="supplier-quota"
                                    className="gap-1.5 rounded-lg px-3 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    <Truck className="size-3.5" />
                                    Kuota Supplier
                                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                        {usageBySupplier.length}
                                    </Badge>
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <TabsContent value="logs" className="mt-0">
                            <div className="flex flex-col gap-2 border-b p-3 lg:flex-row lg:items-center lg:justify-between">
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        applyFilters({ search: searchInput.trim() });
                                    }}
                                    className="relative w-full lg:max-w-xs"
                                >
                                    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        value={searchInput}
                                        onChange={(e) => setSearchInput(e.target.value)}
                                        placeholder="Cari tenant, supplier, user, atau error..."
                                        className="h-9 rounded-lg pl-8 text-xs"
                                    />
                                </form>

                                <div className="flex flex-wrap items-center gap-2">
                                    <Select
                                        value={filters.account_type || 'all'}
                                        onValueChange={(value) =>
                                            applyFilters({
                                                account_type: value === 'all' ? '' : value,
                                                tenant_id: value === 'supplier' ? '' : filters.tenant_id,
                                            })
                                        }
                                    >
                                        <SelectTrigger className="h-9 w-36 rounded-lg text-xs">
                                            <SelectValue placeholder="Tipe Akun" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Semua Akun</SelectItem>
                                            <SelectItem value="tenant">Tenant Toko</SelectItem>
                                            <SelectItem value="supplier">Supplier Grosir</SelectItem>
                                        </SelectContent>
                                    </Select>

                                    <div className="w-44">
                                        <Combobox
                                            options={tenantOptions}
                                            value={filters.tenant_id || 'all'}
                                            onValueChange={(value) =>
                                                applyFilters({
                                                    tenant_id: value === 'all' ? '' : value,
                                                })
                                            }
                                            placeholder="Semua Tenant"
                                            searchPlaceholder="Cari tenant..."
                                        />
                                    </div>

                                    <Select
                                        value={filters.mode || 'all'}
                                        onValueChange={(value) =>
                                            applyFilters({ mode: value === 'all' ? '' : value })
                                        }
                                    >
                                        <SelectTrigger className="h-9 w-32 rounded-lg text-xs">
                                            <SelectValue placeholder="Mode" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Semua Mode</SelectItem>
                                            {modes.map((m) => (
                                                <SelectItem key={m} value={m}>
                                                    {m}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    <Select
                                        value={filters.provider || 'all'}
                                        onValueChange={(value) =>
                                            applyFilters({
                                                provider: value === 'all' ? '' : value,
                                            })
                                        }
                                    >
                                        <SelectTrigger className="h-9 w-36 rounded-lg text-xs">
                                            <SelectValue placeholder="Provider" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Semua Provider</SelectItem>
                                            {providers.map((p) => (
                                                <SelectItem key={p} value={p}>
                                                    {p}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>

                                    <Select
                                        value={filters.status || 'all'}
                                        onValueChange={(value) =>
                                            applyFilters({ status: value === 'all' ? '' : value })
                                        }
                                    >
                                        <SelectTrigger className="h-9 w-32 rounded-lg text-xs">
                                            <SelectValue placeholder="Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Semua Status</SelectItem>
                                            <SelectItem value="success">Sukses</SelectItem>
                                            <SelectItem value="failed">Gagal</SelectItem>
                                        </SelectContent>
                                    </Select>

                                    {hasActiveFilters && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={resetFilters}
                                            className="h-9 gap-1 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                                        >
                                            <RotateCcw className="size-3.5" />
                                            Reset
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {logs.data.length > 0 ? (
                                <div className="p-3">
                                    <DataTable
                                        columns={logColumns}
                                        data={logs.data}
                                        pageSize={20}
                                        hideToolbar
                                        hidePagination
                                    />
                                </div>
                            ) : (
                                <TenantEmptyState
                                    icon={ScanLine}
                                    title="Tidak ada log AI ditemukan"
                                    description="Belum ada request AI yang sesuai dengan filter atau periode terpilih."
                                />
                            )}

                            {logs.total > 0 && (
                                <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
                                    <span className="tabular-nums">
                                        Menampilkan {logs.from ?? 0}–{logs.to ?? 0} dari{' '}
                                        {formatNumber(logs.total)} log
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <span className="mr-1 tabular-nums">
                                            Halaman {logs.current_page} / {logs.last_page}
                                        </span>
                                        <Button
                                            size="icon"
                                            variant="outline"
                                            className="size-8 rounded-lg"
                                            disabled={!logs.prev_page_url}
                                            onClick={() =>
                                                logs.prev_page_url &&
                                                router.get(
                                                    logs.prev_page_url,
                                                    {},
                                                    { preserveState: true, preserveScroll: true },
                                                )
                                            }
                                        >
                                            <ChevronLeft className="size-4" />
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="outline"
                                            className="size-8 rounded-lg"
                                            disabled={!logs.next_page_url}
                                            onClick={() =>
                                                logs.next_page_url &&
                                                router.get(
                                                    logs.next_page_url,
                                                    {},
                                                    { preserveState: true, preserveScroll: true },
                                                )
                                            }
                                        >
                                            <ChevronRight className="size-4" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="tenant-quota" className="mt-0 p-3">
                            {usageByTenant.length > 0 ? (
                                <DataTable
                                    columns={tenantUsageColumns}
                                    data={usageByTenant}
                                    searchPlaceholder="Cari tenant atau paket..."
                                    pageSize={10}
                                />
                            ) : (
                                <TenantEmptyState
                                    icon={Store}
                                    title="Belum ada data kuota tenant"
                                    description="Kuota AI tiap tenant akan muncul di sini."
                                />
                            )}
                        </TabsContent>

                        <TabsContent value="supplier-quota" className="mt-0 p-3">
                            {usageBySupplier.length > 0 ? (
                                <DataTable
                                    columns={supplierUsageColumns}
                                    data={usageBySupplier}
                                    searchPlaceholder="Cari supplier atau paket..."
                                    pageSize={10}
                                />
                            ) : (
                                <TenantEmptyState
                                    icon={Truck}
                                    title="Belum ada data kuota supplier"
                                    description="Kuota AI tiap supplier akan muncul di sini."
                                />
                            )}
                        </TabsContent>
                    </Tabs>
                </div>
            </div>

            {/* Detail Log Dialog */}
            <Dialog
                open={detailTarget !== null}
                onOpenChange={(open) => !open && setDetailTarget(null)}
            >
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ScanLine className="size-4 text-primary" />
                            Detail Log AI #{detailTarget?.id}
                        </DialogTitle>
                        <DialogDescription>
                            Informasi request AI Vision, durasi pemrosesan, dan pesan error (jika
                            ada).
                        </DialogDescription>
                    </DialogHeader>
                    {detailTarget && (
                        <div className="space-y-3 text-xs">
                            <div className="grid grid-cols-2 gap-3 rounded-xl border bg-muted/20 p-3">
                                <div>
                                    <p className="text-muted-foreground">Akun</p>
                                    <p className="mt-0.5 font-semibold">
                                        {detailTarget.account_name}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground capitalize">
                                        {detailTarget.account_type}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Pengguna</p>
                                    <p className="mt-0.5 font-semibold">{detailTarget.user_name}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Mode</p>
                                    <p className="mt-0.5 font-medium capitalize">
                                        {detailTarget.mode}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Provider</p>
                                    <p className="mt-0.5 font-mono font-medium">
                                        {detailTarget.provider}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Item Terdeteksi</p>
                                    <p className="mt-0.5 font-bold tabular-nums">
                                        {detailTarget.detected_count} item
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Durasi Proses</p>
                                    <p className="mt-0.5 font-bold tabular-nums">
                                        {detailTarget.processing_ms
                                            ? `${detailTarget.processing_ms} ms`
                                            : '-'}
                                    </p>
                                </div>
                            </div>

                            {detailTarget.error_message && (
                                <div className="space-y-1 rounded-xl border border-destructive/30 bg-destructive/10 p-3">
                                    <p className="font-semibold text-destructive">Pesan Error</p>
                                    <p className="font-mono text-[11px] leading-relaxed text-destructive break-words">
                                        {detailTarget.error_message}
                                    </p>
                                </div>
                            )}

                            <div className="flex items-center justify-between rounded-xl border p-3">
                                <span className="text-muted-foreground">Waktu Request</span>
                                <span className="font-medium tabular-nums">
                                    {formatDateTime(detailTarget.created_at)}
                                </span>
                            </div>
                        </div>
                    )}
                    <DialogFooter className="gap-2 sm:justify-between">
                        {detailTarget?.account_href ? (
                            <Button asChild size="sm" variant="outline" className="rounded-xl">
                                <Link href={detailTarget.account_href}>
                                    Lihat{' '}
                                    {detailTarget.account_type === 'supplier'
                                        ? 'Supplier'
                                        : 'Tenant'}
                                    <ArrowUpRight className="ml-1 size-3.5" />
                                </Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                        <Button
                            size="sm"
                            variant="secondary"
                            className="rounded-xl"
                            onClick={() => setDetailTarget(null)}
                        >
                            Tutup
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
