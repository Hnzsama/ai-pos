import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    ArrowLeft,
    Ban,
    CheckCircle2,
    Crown,
    Mail,
    MapPin,
    Package,
    Phone,
    ReceiptText,
    ScanLine,
    ShoppingCart,
    Store,
    Truck,
    Users,
} from 'lucide-react';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate, formatDateTime, formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type SubItem = {
    id: number;
    status: string;
    amount_paid: number;
    starts_at: string | null;
    ends_at: string | null;
    ai_quota_limit: number;
    ai_quota_used: number;
    plan?: { name: string } | null;
};

type InvoiceItem = {
    id: number;
    invoice_number: string;
    plan_name: string;
    amount: number;
    admin_fee: number;
    status: string;
    paid_at: string | null;
    created_at: string | null;
};

type LogItem = {
    id: number;
    mode: string;
    provider: string;
    status: string;
    processing_ms: number | null;
    created_at: string;
};

type UserItem = {
    id: number;
    name: string;
    email: string;
    is_active: boolean;
};

type Props = {
    tenant: {
        id: number;
        name: string;
        owner_name: string | null;
        email: string | null;
        phone: string | null;
        address: string | null;
        is_active: boolean;
        products_count: number;
        suppliers_count: number;
        transactions_count: number;
        created_at: string | null;
        users?: UserItem[];
        active_subscription?: SubItem | null;
    };
    totalRevenue: number;
    subscriptions: SubItem[];
    invoices: InvoiceItem[];
    recentAiLogs: LogItem[];
};

const statusMeta: Record<string, { label: string; className: string }> = {
    active: { label: 'Aktif', className: 'bg-primary/15 text-primary' },
    paid: { label: 'Lunas', className: 'bg-primary/15 text-primary' },
    pending: { label: 'Menunggu', className: 'bg-primary/10 text-primary border border-primary/25' },
    expired: { label: 'Berakhir', className: 'bg-muted text-muted-foreground' },
    cancelled: { label: 'Batal', className: 'bg-muted text-muted-foreground' },
    rejected: { label: 'Ditolak', className: 'bg-destructive/15 text-destructive' },
    failed: { label: 'Gagal', className: 'bg-destructive/15 text-destructive' },
    success: { label: 'Sukses', className: 'bg-primary/15 text-primary' },
};

const subColumns: ColumnDef<SubItem>[] = [
    {
        id: 'plan',
        header: 'Paket',
        cell: ({ row }) => (
            <span className="text-xs font-semibold">{row.original.plan?.name ?? 'Paket'}</span>
        ),
    },
    {
        accessorKey: 'amount_paid',
        header: 'Nominal',
        cell: ({ row }) => (
            <span className="text-xs font-bold tabular-nums">
                {row.original.amount_paid === 0 ? 'Gratis' : formatRupiah(row.original.amount_paid)}
            </span>
        ),
    },
    {
        id: 'quota',
        header: 'Kuota AI',
        cell: ({ row }) => (
            <span className="text-xs tabular-nums">
                {row.original.ai_quota_limit === -1
                    ? 'Unlimited'
                    : `${row.original.ai_quota_used} / ${row.original.ai_quota_limit}`}
            </span>
        ),
    },
    {
        id: 'period',
        header: 'Periode',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {row.original.starts_at ? formatDate(row.original.starts_at) : '-'} –{' '}
                {row.original.ends_at ? formatDate(row.original.ends_at) : '-'}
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
                <Badge variant="secondary" className={cn('h-5 rounded-md px-2 text-[10px] font-semibold', meta.className)}>
                    {meta.label}
                </Badge>
            );
        },
    },
];

const invColumns: ColumnDef<InvoiceItem>[] = [
    {
        accessorKey: 'invoice_number',
        header: 'No. Invoice',
        cell: ({ row }) => (
            <span className="font-mono text-xs font-semibold">{row.original.invoice_number}</span>
        ),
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
            <span className="text-xs font-bold tabular-nums">{formatRupiah(row.original.amount)}</span>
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
                <Badge variant="secondary" className={cn('h-5 rounded-md px-2 text-[10px] font-semibold', meta.className)}>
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
                {row.original.created_at ? formatDate(row.original.created_at) : '-'}
            </span>
        ),
    },
];

const logColumns: ColumnDef<LogItem>[] = [
    {
        accessorKey: 'created_at',
        header: 'Waktu',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {formatDateTime(row.original.created_at)}
            </span>
        ),
    },
    { accessorKey: 'mode', header: 'Mode' },
    { accessorKey: 'provider', header: 'Provider' },
    {
        accessorKey: 'processing_ms',
        header: 'Durasi',
        cell: ({ row }) => (
            <span className="text-xs tabular-nums">
                {row.original.processing_ms ? `${row.original.processing_ms} ms` : '-'}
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
                <Badge variant="secondary" className={cn('h-5 rounded-md px-2 text-[10px] font-semibold', meta.className)}>
                    {meta.label}
                </Badge>
            );
        },
    },
];

export default function AdminTenantShow({
    tenant,
    totalRevenue = 0,
    subscriptions,
    invoices = [],
    recentAiLogs,
}: Props) {
    const activePlan = tenant.active_subscription;
    const users = tenant.users ?? [];

    return (
        <>
            <Head title={`Detail Tenant - ${tenant.name}`} />
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button asChild variant="outline" size="icon" className="size-9 shrink-0 rounded-xl">
                            <Link href="/admin/tenants">
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>
                        <TenantPageHeader
                            icon={Store}
                            title={tenant.name}
                            description={`Pemilik: ${tenant.owner_name ?? '-'} · Bergabung ${tenant.created_at ? formatDate(tenant.created_at) : '-'}`}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge
                            variant="outline"
                            className={cn(
                                'h-9 gap-1.5 rounded-xl border px-3 text-xs font-semibold',
                                tenant.is_active
                                    ? 'border-primary/30 bg-primary/10 text-primary'
                                    : 'border-destructive/30 bg-destructive/10 text-destructive',
                            )}
                        >
                            {tenant.is_active ? (
                                <CheckCircle2 className="size-3.5" />
                            ) : (
                                <Ban className="size-3.5" />
                            )}
                            {tenant.is_active ? 'Aktif' : 'Suspended'}
                        </Badge>
                        <Button
                            size="sm"
                            variant="outline"
                            className={cn(
                                'h-9 gap-1.5 rounded-xl px-3.5 text-xs font-semibold',
                                tenant.is_active
                                    ? 'border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive'
                                    : 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
                            )}
                            onClick={() => router.patch(`/admin/tenants/${tenant.id}/toggle-status`)}
                        >
                            {tenant.is_active ? (
                                <>
                                    <Ban className="size-3.5" />
                                    Suspend Tenant
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="size-3.5" />
                                    Aktifkan Tenant
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                {/* 4-Metric Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card lg:grid-cols-4 lg:divide-y-0">
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Package className="size-3.5 text-primary" />
                            Produk & Jasa
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(tenant.products_count)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Truck className="size-3.5 text-primary" />
                            Supplier Terhubung
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(tenant.suppliers_count)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <ShoppingCart className="size-3.5 text-primary" />
                            Transaksi POS
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(tenant.transactions_count)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Crown className="size-3.5 text-primary" />
                            Omzet Selesai
                        </p>
                        <p className="mt-1 text-lg font-bold text-primary tabular-nums">
                            {formatRupiah(totalRevenue)}
                        </p>
                    </div>
                </div>

                {/* Profile & Active Plan */}
                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2 rounded-xl border bg-card p-4 text-xs">
                        <h2 className="border-b pb-2 text-sm font-bold">Profil Toko</h2>
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <Mail className="size-3.5 text-primary" />
                            <span className="text-foreground">{tenant.email ?? '-'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <Phone className="size-3.5 text-primary" />
                            <span className="text-foreground">{tenant.phone ?? '-'}</span>
                        </div>
                        <div className="flex items-start gap-2 text-muted-foreground">
                            <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                            <span className="text-foreground">{tenant.address ?? 'Alamat belum diisi'}</span>
                        </div>
                    </div>

                    <div className="space-y-2 rounded-xl border border-primary/25 bg-primary/5 p-4 text-xs">
                        <h2 className="flex items-center gap-1.5 border-b border-primary/20 pb-2 text-sm font-bold">
                            <Crown className="size-4 text-primary" />
                            Langganan Aktif
                        </h2>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Paket</span>
                            <span className="text-sm font-bold text-primary">
                                {activePlan?.plan?.name ?? 'Tanpa Paket'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Kuota AI</span>
                            <span className="font-semibold tabular-nums">
                                {!activePlan
                                    ? '-'
                                    : activePlan.ai_quota_limit === -1
                                      ? 'Unlimited'
                                      : `${activePlan.ai_quota_used} / ${activePlan.ai_quota_limit}`}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Berlaku s/d</span>
                            <span className="font-semibold tabular-nums">
                                {activePlan?.ends_at ? formatDate(activePlan.ends_at) : '-'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Tabbed Details */}
                <div className="overflow-hidden rounded-xl border bg-card">
                    <Tabs defaultValue="subscriptions">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/20 px-4 py-3">
                            <TabsList className="h-9 rounded-xl bg-background/80 p-1">
                                <TabsTrigger value="subscriptions" className="gap-1.5 rounded-lg px-3 text-xs font-medium">
                                    <Crown className="size-3.5" />
                                    Langganan
                                    <Badge variant="secondary" className="h-4.5 rounded-full px-1.5 text-[10px]">
                                        {subscriptions.length}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger value="invoices" className="gap-1.5 rounded-lg px-3 text-xs font-medium">
                                    <ReceiptText className="size-3.5" />
                                    Invoice
                                    <Badge variant="secondary" className="h-4.5 rounded-full px-1.5 text-[10px]">
                                        {invoices.length}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger value="users" className="gap-1.5 rounded-lg px-3 text-xs font-medium">
                                    <Users className="size-3.5" />
                                    Pengguna
                                    <Badge variant="secondary" className="h-4.5 rounded-full px-1.5 text-[10px]">
                                        {users.length}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger value="logs" className="gap-1.5 rounded-lg px-3 text-xs font-medium">
                                    <ScanLine className="size-3.5" />
                                    Log AI
                                    <Badge variant="secondary" className="h-4.5 rounded-full px-1.5 text-[10px]">
                                        {recentAiLogs.length}
                                    </Badge>
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <TabsContent value="subscriptions" className="m-0 p-4">
                            {subscriptions.length === 0 ? (
                                <TenantEmptyState
                                    icon={Crown}
                                    title="Belum ada riwayat langganan"
                                    description="Toko ini belum pernah mengaktifkan atau mengajukan paket AI."
                                />
                            ) : (
                                <DataTable
                                    columns={subColumns}
                                    data={subscriptions}
                                    searchPlaceholder="Cari paket..."
                                    pageSize={6}
                                />
                            )}
                        </TabsContent>

                        <TabsContent value="invoices" className="m-0 p-4">
                            {invoices.length === 0 ? (
                                <TenantEmptyState
                                    icon={ReceiptText}
                                    title="Belum ada invoice langganan"
                                    description="Invoice akan otomatis tercatat saat toko memilih paket AI berbayar."
                                />
                            ) : (
                                <DataTable
                                    columns={invColumns}
                                    data={invoices}
                                    searchPlaceholder="Cari nomor invoice..."
                                    pageSize={6}
                                />
                            )}
                        </TabsContent>

                        <TabsContent value="users" className="m-0 p-4">
                            {users.length === 0 ? (
                                <TenantEmptyState
                                    icon={Users}
                                    title="Belum ada pengguna terdaftar"
                                    description="Tidak ada akun user yang terhubung ke toko ini."
                                />
                            ) : (
                                <div className="grid gap-2.5 sm:grid-cols-2">
                                    {users.map((u) => (
                                        <div
                                            key={u.id}
                                            className="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 p-3 text-xs"
                                        >
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                <Avatar className="size-9 shrink-0 border">
                                                    <AvatarFallback className="bg-primary/10 text-[11px] font-bold text-primary">
                                                        {u.name.slice(0, 2).toUpperCase()}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="min-w-0">
                                                    <p className="truncate font-semibold">{u.name}</p>
                                                    <p className="truncate text-[11px] text-muted-foreground">
                                                        {u.email}
                                                    </p>
                                                </div>
                                            </div>
                                            <Badge
                                                variant="secondary"
                                                className={cn(
                                                    'h-5 shrink-0 rounded-md px-2 text-[10px] font-semibold',
                                                    u.is_active
                                                        ? 'bg-primary/15 text-primary'
                                                        : 'bg-destructive/15 text-destructive',
                                                )}
                                            >
                                                {u.is_active ? 'Aktif' : 'Nonaktif'}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="logs" className="m-0 p-4">
                            {recentAiLogs.length === 0 ? (
                                <TenantEmptyState
                                    icon={ScanLine}
                                    title="Belum ada log scan AI"
                                    description="Aktivitas pengenalan barang lewat kamera AI akan muncul di sini."
                                />
                            ) : (
                                <DataTable
                                    columns={logColumns}
                                    data={recentAiLogs}
                                    searchPlaceholder="Cari mode atau provider..."
                                    pageSize={6}
                                />
                            )}
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </>
    );
}
