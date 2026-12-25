import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    ArrowUpDown,
    Crown,
    Eye,
    Package,
    ScanLine,
    ShoppingCart,
    Store,
} from 'lucide-react';
import { DataTable } from '@/components/data-table';
import { TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatDate, formatNumber, formatQuota } from '@/lib/format';
import { cn } from '@/lib/utils';

type TenantRow = {
    id: number;
    name: string;
    owner_name: string | null;
    email: string | null;
    phone: string | null;
    is_active: boolean;
    products_count: number;
    transactions_count: number;
    ai_scan_logs_count: number;
    plan_name: string;
    is_paid_plan: boolean;
    ai_quota_limit: number;
    ai_quota_used: number;
    ends_at: string | null;
    created_at: string;
};

type Props = {
    tenants: { data: TenantRow[] };
    filters: { search: string; status: string; plan_type: string };
    summary: {
        total: number;
        active: number;
        suspended: number;
        paid_ai: number;
        free_or_none: number;
        total_products: number;
        total_transactions: number;
        total_ai_scans: number;
    };
};

const columns: ColumnDef<TenantRow>[] = [
    {
        accessorKey: 'name',
        header: ({ column }) => (
            <Button
                variant="ghost"
                size="sm"
                className="-ml-3 text-xs"
                onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            >
                Toko & Pemilik
                <ArrowUpDown className="ml-1.5 size-3.5" />
            </Button>
        ),
        cell: ({ row }) => (
            <div className="flex min-w-[190px] items-center gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[11px] font-bold text-primary">
                    {row.original.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{row.original.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                        {row.original.owner_name ?? '-'} · {row.original.email ?? '-'}
                    </p>
                </div>
            </div>
        ),
    },
    {
        accessorKey: 'plan_name',
        header: 'Paket',
        cell: ({ row }) => (
            <Badge
                variant="secondary"
                className={cn(
                    'h-5 gap-1 rounded-md px-2 text-[10px] font-semibold',
                    row.original.is_paid_plan
                        ? 'bg-primary/15 text-primary'
                        : 'bg-muted text-muted-foreground',
                )}
            >
                {row.original.is_paid_plan && <Crown className="size-3" />}
                {row.original.plan_name}
            </Badge>
        ),
    },
    {
        id: 'ai_quota',
        header: 'Kuota AI',
        cell: ({ row }) => (
            <span className="text-xs tabular-nums">
                {formatQuota(row.original.ai_quota_limit, row.original.ai_quota_used)}
            </span>
        ),
    },
    {
        id: 'counts',
        header: 'Produk / Trx / Scan',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {formatNumber(row.original.products_count)} ·{' '}
                {formatNumber(row.original.transactions_count)} ·{' '}
                {formatNumber(row.original.ai_scan_logs_count)}
            </span>
        ),
    },
    {
        accessorKey: 'is_active',
        header: 'Status',
        cell: ({ row }) => (
            <Badge
                variant="secondary"
                className={cn(
                    'h-5 rounded-md px-2 text-[10px] font-semibold',
                    row.original.is_active
                        ? 'bg-primary/15 text-primary'
                        : 'bg-destructive/15 text-destructive',
                )}
            >
                {row.original.is_active ? 'Aktif' : 'Suspended'}
            </Badge>
        ),
    },
    {
        accessorKey: 'ends_at',
        header: 'Berlaku s/d',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {row.original.ends_at ? formatDate(row.original.ends_at) : '-'}
            </span>
        ),
    },
    {
        id: 'actions',
        header: 'Aksi',
        enableHiding: false,
        cell: ({ row }) => (
            <div className="flex justify-end gap-1.5">
                <Button asChild variant="outline" size="sm" className="h-7 gap-1 rounded-md px-2.5 text-[11px]">
                    <Link href={`/admin/tenants/${row.original.id}`}>
                        <Eye className="size-3" />
                        Detail
                    </Link>
                </Button>
                <Button
                    variant={row.original.is_active ? 'outline' : 'default'}
                    size="sm"
                    className={cn(
                        'h-7 rounded-md px-2.5 text-[11px]',
                        row.original.is_active &&
                            'text-destructive hover:bg-destructive/10 hover:text-destructive',
                    )}
                    onClick={() =>
                        router.patch(`/admin/tenants/${row.original.id}/toggle-status`)
                    }
                >
                    {row.original.is_active ? 'Suspend' : 'Aktifkan'}
                </Button>
            </div>
        ),
    },
];

export default function AdminTenantsIndex({ tenants, filters, summary }: Props) {
    const applyFilter = (patch: Partial<Props['filters']>) => {
        const next = { ...filters, ...patch };
        router.get(
            '/admin/tenants',
            {
                status: next.status && next.status !== 'all' ? next.status : undefined,
                plan_type: next.plan_type && next.plan_type !== 'all' ? next.plan_type : undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Tenant Toko" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={Store}
                    title="Tenant Toko"
                    description="Kelola seluruh toko yang terdaftar, status langganan AI, dan aktivitas platform."
                />

                {/* 5-KPI Clickable Summary Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card lg:grid-cols-5 lg:divide-y-0">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => applyFilter({ status: 'all', plan_type: 'all' })}
                        className="flex h-auto flex-col items-start gap-0.5 rounded-none px-4 py-3 text-left font-normal hover:bg-muted/40"
                    >
                        <span className="text-[11px] text-muted-foreground">Total Tenant</span>
                        <span className="text-xl font-bold tabular-nums">{formatNumber(summary.total)}</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => applyFilter({ status: 'active', plan_type: 'all' })}
                        className="flex h-auto flex-col items-start gap-0.5 rounded-none px-4 py-3 text-left font-normal hover:bg-muted/40"
                    >
                        <span className="text-[11px] text-muted-foreground">Tenant Aktif</span>
                        <span className="text-xl font-bold text-primary tabular-nums">{formatNumber(summary.active)}</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => applyFilter({ status: 'all', plan_type: 'paid' })}
                        className="flex h-auto flex-col items-start gap-0.5 rounded-none px-4 py-3 text-left font-normal hover:bg-muted/40"
                    >
                        <span className="text-[11px] text-muted-foreground">Berlangganan AI</span>
                        <span className="text-xl font-bold text-primary tabular-nums">{formatNumber(summary.paid_ai)}</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => applyFilter({ status: 'all', plan_type: 'free' })}
                        className="flex h-auto flex-col items-start gap-0.5 rounded-none px-4 py-3 text-left font-normal hover:bg-muted/40"
                    >
                        <span className="text-[11px] text-muted-foreground">Gratis / Tanpa Paket</span>
                        <span className="text-xl font-bold tabular-nums">{formatNumber(summary.free_or_none)}</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => applyFilter({ status: 'suspended', plan_type: 'all' })}
                        className="col-span-2 flex h-auto flex-col items-start gap-0.5 rounded-none px-4 py-3 text-left font-normal hover:bg-muted/40 lg:col-span-1"
                    >
                        <span className="text-[11px] text-muted-foreground">Suspended</span>
                        <span className="text-xl font-bold text-destructive tabular-nums">{formatNumber(summary.suspended)}</span>
                    </Button>
                </div>

                {/* Secondary Ecosystem Activity Strip */}
                <div className="grid grid-cols-3 divide-x overflow-hidden rounded-xl border bg-card">
                    <div className="flex items-center gap-3 px-4 py-2.5">
                        <Package className="size-4 shrink-0 text-primary" />
                        <div>
                            <p className="text-[10px] text-muted-foreground">Total Produk Toko</p>
                            <p className="text-sm font-bold tabular-nums">{formatNumber(summary.total_products)}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-2.5">
                        <ShoppingCart className="size-4 shrink-0 text-primary" />
                        <div>
                            <p className="text-[10px] text-muted-foreground">Total Transaksi POS</p>
                            <p className="text-sm font-bold tabular-nums">{formatNumber(summary.total_transactions)}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-2.5">
                        <ScanLine className="size-4 shrink-0 text-primary" />
                        <div>
                            <p className="text-[10px] text-muted-foreground">Total Scan AI Tenant</p>
                            <p className="text-sm font-bold tabular-nums">{formatNumber(summary.total_ai_scans)}</p>
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border bg-card p-3.5">
                    <DataTable
                        columns={columns}
                        data={tenants.data}
                        searchPlaceholder="Cari nama toko, pemilik, atau email..."
                        toolbar={
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    value={filters.plan_type || 'all'}
                                    onValueChange={(value) => applyFilter({ plan_type: value })}
                                >
                                    <SelectTrigger className="h-9 w-[155px] rounded-lg text-xs">
                                        <SelectValue placeholder="Paket" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Paket</SelectItem>
                                        <SelectItem value="paid">Berlangganan AI</SelectItem>
                                        <SelectItem value="free">Gratis / Tanpa Paket</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Select
                                    value={filters.status || 'all'}
                                    onValueChange={(value) => applyFilter({ status: value })}
                                >
                                    <SelectTrigger className="h-9 w-[140px] rounded-lg text-xs">
                                        <SelectValue placeholder="Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Status</SelectItem>
                                        <SelectItem value="active">Aktif</SelectItem>
                                        <SelectItem value="suspended">Suspended</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        }
                    />
                </div>
            </div>
        </>
    );
}
