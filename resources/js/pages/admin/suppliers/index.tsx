import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    CreditCard,
    Crown,
    Eye,
    Package,
    ReceiptText,
    Truck,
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
import { formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type SupplierRow = {
    id: number;
    name: string;
    pic_name: string | null;
    email: string | null;
    whatsapp: string | null;
    supplier_type: string | null;
    products_count: number;
    orders_count: number;
    plan_name: string;
    is_paid_plan: boolean;
    midtrans_enabled: boolean;
    is_active: boolean;
    created_at: string | null;
};

type Props = {
    suppliers: SupplierRow[];
    filters: { status: string; plan_type: string };
    summary: {
        total: number;
        active: number;
        inactive: number;
        paid_ai: number;
        free_or_none: number;
        total_products: number;
        total_orders: number;
        midtrans_enabled_count: number;
    };
};

const columns: ColumnDef<SupplierRow>[] = [
    {
        accessorKey: 'name',
        header: 'Supplier & PIC',
        cell: ({ row }) => {
            const s = row.original;
            return (
                <div className="flex min-w-[190px] items-center gap-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[11px] font-bold text-primary">
                        {s.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{s.name}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                            {s.pic_name ?? '-'} · {s.email ?? '-'}
                        </p>
                    </div>
                </div>
            );
        },
    },
    {
        accessorKey: 'supplier_type',
        header: 'Kategori',
        cell: ({ row }) => (
            <Badge variant="secondary" className="text-[10px]">
                {row.original.supplier_type ?? '-'}
            </Badge>
        ),
    },
    {
        accessorKey: 'plan_name',
        header: 'Paket AI',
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
        accessorKey: 'midtrans_enabled',
        header: 'Pembayaran',
        cell: ({ row }) => (
            <Badge
                variant="outline"
                className={cn(
                    'h-5 gap-1 rounded-md px-2 text-[10px]',
                    row.original.midtrans_enabled
                        ? 'border-primary/30 bg-primary/10 text-primary'
                        : 'text-muted-foreground',
                )}
            >
                {row.original.midtrans_enabled ? (
                    <>
                        <CreditCard className="size-3" />
                        Midtrans
                    </>
                ) : (
                    'Manual / WA'
                )}
            </Badge>
        ),
    },
    {
        accessorKey: 'products_count',
        header: 'Produk / PO',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {formatNumber(row.original.products_count)} · {formatNumber(row.original.orders_count)} PO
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
                {row.original.is_active ? 'Aktif' : 'Suspend'}
            </Badge>
        ),
    },
    {
        accessorKey: 'created_at',
        header: 'Terdaftar',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {row.original.created_at ? formatDate(row.original.created_at) : '-'}
            </span>
        ),
    },
    {
        id: 'actions',
        header: 'Aksi',
        enableHiding: false,
        cell: ({ row }) => {
            const s = row.original;
            return (
                <div className="flex justify-end gap-1.5">
                    <Button asChild variant="outline" size="sm" className="h-7 gap-1 rounded-md px-2.5 text-[11px]">
                        <Link href={`/admin/suppliers/${s.id}`}>
                            <Eye className="size-3" />
                            Detail
                        </Link>
                    </Button>
                    <Button
                        size="sm"
                        variant={s.is_active ? 'outline' : 'default'}
                        className={cn(
                            'h-7 rounded-md px-2.5 text-[11px]',
                            s.is_active &&
                                'text-destructive hover:bg-destructive/10 hover:text-destructive',
                        )}
                        onClick={() => router.patch(`/admin/suppliers/${s.id}/toggle-status`)}
                    >
                        {s.is_active ? 'Suspend' : 'Aktifkan'}
                    </Button>
                </div>
            );
        },
    },
];

export default function AdminSuppliersIndex({ suppliers, filters, summary }: Props) {
    const applyFilter = (patch: Partial<Props['filters']>) => {
        const next = { ...filters, ...patch };
        router.get(
            '/admin/suppliers',
            {
                status: next.status && next.status !== 'all' ? next.status : undefined,
                plan_type: next.plan_type && next.plan_type !== 'all' ? next.plan_type : undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Supplier Terdaftar" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={Truck}
                    title="Supplier Grosir"
                    description="Kelola seluruh akun supplier grosir, status langganan AI, dan pembayaran Midtrans."
                />

                {/* 5-KPI Clickable Summary Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card lg:grid-cols-5 lg:divide-y-0">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => applyFilter({ status: 'all', plan_type: 'all' })}
                        className="flex h-auto flex-col items-start gap-0.5 rounded-none px-4 py-3 text-left font-normal hover:bg-muted/40"
                    >
                        <span className="text-[11px] text-muted-foreground">Total Supplier</span>
                        <span className="text-xl font-bold tabular-nums">{formatNumber(summary.total)}</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => applyFilter({ status: 'active', plan_type: 'all' })}
                        className="flex h-auto flex-col items-start gap-0.5 rounded-none px-4 py-3 text-left font-normal hover:bg-muted/40"
                    >
                        <span className="text-[11px] text-muted-foreground">Supplier Aktif</span>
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
                        onClick={() => applyFilter({ status: 'inactive', plan_type: 'all' })}
                        className="col-span-2 flex h-auto flex-col items-start gap-0.5 rounded-none px-4 py-3 text-left font-normal hover:bg-muted/40 lg:col-span-1"
                    >
                        <span className="text-[11px] text-muted-foreground">Suspend</span>
                        <span className="text-xl font-bold text-destructive tabular-nums">{formatNumber(summary.inactive)}</span>
                    </Button>
                </div>

                {/* Secondary Ecosystem Activity Strip */}
                <div className="grid grid-cols-3 divide-x overflow-hidden rounded-xl border bg-card">
                    <div className="flex items-center gap-3 px-4 py-2.5">
                        <Package className="size-4 shrink-0 text-primary" />
                        <div>
                            <p className="text-[10px] text-muted-foreground">Total Produk Grosir</p>
                            <p className="text-sm font-bold tabular-nums">{formatNumber(summary.total_products)}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-2.5">
                        <ReceiptText className="size-4 shrink-0 text-primary" />
                        <div>
                            <p className="text-[10px] text-muted-foreground">Total Pesanan PO</p>
                            <p className="text-sm font-bold tabular-nums">{formatNumber(summary.total_orders)}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-2.5">
                        <CreditCard className="size-4 shrink-0 text-primary" />
                        <div>
                            <p className="text-[10px] text-muted-foreground">Midtrans Aktif</p>
                            <p className="text-sm font-bold tabular-nums">{formatNumber(summary.midtrans_enabled_count)}</p>
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border bg-card p-3.5">
                    <DataTable
                        columns={columns}
                        data={suppliers}
                        searchPlaceholder="Cari nama supplier, PIC, atau email..."
                        toolbar={
                            <div className="flex flex-wrap items-center gap-2">
                                <Select
                                    value={filters.plan_type || 'all'}
                                    onValueChange={(v) => applyFilter({ plan_type: v })}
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
                                    onValueChange={(v) => applyFilter({ status: v })}
                                >
                                    <SelectTrigger className="h-9 w-[140px] rounded-lg text-xs">
                                        <SelectValue placeholder="Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Status</SelectItem>
                                        <SelectItem value="active">Aktif</SelectItem>
                                        <SelectItem value="inactive">Suspend</SelectItem>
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
