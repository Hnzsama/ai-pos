import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    ArrowLeft,
    Ban,
    CheckCircle2,
    CreditCard,
    Crown,
    Mail,
    MapPin,
    Package,
    Phone,
    ReceiptText,
    Truck,
    Users,
} from 'lucide-react';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate, formatNumber, formatRupiah } from '@/lib/format';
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

type ShippingRateItem = {
    id: number;
    label: string | null;
    min_km: number;
    max_km: number | null;
    price: number;
};

type UserItem = {
    id: number;
    name: string;
    email: string;
    is_active: boolean;
};

type Props = {
    supplier: {
        id: number;
        name: string;
        pic_name: string | null;
        email: string | null;
        whatsapp: string | null;
        supplier_type: string | null;
        address: string | null;
        bank_name: string | null;
        bank_account: string | null;
        bank_holder: string | null;
        midtrans_enabled: boolean;
        midtrans_is_production: boolean;
        is_active: boolean;
        products_count: number;
        orders_count: number;
        total_po_value: number;
        active_plan_name: string;
        active_plan_ends_at: string | null;
        created_at: string | null;
        users: UserItem[];
        shipping_rates: ShippingRateItem[];
    };
    subscriptions: SubItem[];
    invoices: InvoiceItem[];
};

const statusMeta: Record<string, { label: string; className: string }> = {
    active: { label: 'Aktif', className: 'bg-primary/15 text-primary' },
    paid: { label: 'Lunas', className: 'bg-primary/15 text-primary' },
    pending: { label: 'Menunggu', className: 'bg-primary/10 text-primary border border-primary/25' },
    expired: { label: 'Berakhir', className: 'bg-muted text-muted-foreground' },
    cancelled: { label: 'Batal', className: 'bg-muted text-muted-foreground' },
    rejected: { label: 'Ditolak', className: 'bg-destructive/15 text-destructive' },
    failed: { label: 'Gagal', className: 'bg-destructive/15 text-destructive' },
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

export default function AdminSupplierShow({ supplier, subscriptions, invoices }: Props) {
    return (
        <>
            <Head title={`Detail Supplier - ${supplier.name}`} />
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button asChild variant="outline" size="icon" className="size-9 shrink-0 rounded-xl">
                            <Link href="/admin/suppliers">
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>
                        <TenantPageHeader
                            icon={Truck}
                            title={supplier.name}
                            description={`PIC: ${supplier.pic_name ?? '-'} · ${supplier.supplier_type ?? 'Grosir'} · Bergabung ${supplier.created_at ? formatDate(supplier.created_at) : '-'}`}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge
                            variant="outline"
                            className={cn(
                                'h-9 gap-1.5 rounded-xl border px-3 text-xs font-semibold',
                                supplier.is_active
                                    ? 'border-primary/30 bg-primary/10 text-primary'
                                    : 'border-destructive/30 bg-destructive/10 text-destructive',
                            )}
                        >
                            {supplier.is_active ? (
                                <CheckCircle2 className="size-3.5" />
                            ) : (
                                <Ban className="size-3.5" />
                            )}
                            {supplier.is_active ? 'Aktif' : 'Suspended'}
                        </Badge>
                        <Button
                            size="sm"
                            variant="outline"
                            className={cn(
                                'h-9 gap-1.5 rounded-xl px-3.5 text-xs font-semibold',
                                supplier.is_active
                                    ? 'border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive'
                                    : 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
                            )}
                            onClick={() => router.patch(`/admin/suppliers/${supplier.id}/toggle-status`)}
                        >
                            {supplier.is_active ? (
                                <>
                                    <Ban className="size-3.5" />
                                    Suspend Supplier
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="size-3.5" />
                                    Aktifkan Supplier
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
                            Produk Grosir
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(supplier.products_count)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <ReceiptText className="size-3.5 text-primary" />
                            Total Pesanan PO
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(supplier.orders_count)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <CreditCard className="size-3.5 text-primary" />
                            Pembayaran Non-Tunai
                        </p>
                        <p className="mt-1 text-sm font-bold">
                            {supplier.midtrans_enabled
                                ? `Midtrans (${supplier.midtrans_is_production ? 'Prod' : 'Sandbox'})`
                                : 'Manual / WA'}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Crown className="size-3.5 text-primary" />
                            Nilai PO Aktif
                        </p>
                        <p className="mt-1 text-lg font-bold text-primary tabular-nums">
                            {formatRupiah(supplier.total_po_value)}
                        </p>
                    </div>
                </div>

                {/* Profile & Active Plan */}
                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2 rounded-xl border bg-card p-4 text-xs">
                        <h2 className="border-b pb-2 text-sm font-bold">Profil Usaha Supplier</h2>
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <Mail className="size-3.5 text-primary" />
                            <span className="text-foreground">{supplier.email ?? '-'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                            <Phone className="size-3.5 text-primary" />
                            <span className="text-foreground">{supplier.whatsapp ?? '-'}</span>
                        </div>
                        <div className="flex items-start gap-2 text-muted-foreground">
                            <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                            <span className="text-foreground">{supplier.address ?? 'Alamat belum diisi'}</span>
                        </div>
                        {supplier.bank_name && (
                            <p className="border-t pt-2 text-[11px] text-muted-foreground">
                                Rekening: <strong className="text-foreground">{supplier.bank_name}</strong>{' '}
                                · <span className="font-mono">{supplier.bank_account}</span> a/n {supplier.bank_holder}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2 rounded-xl border border-primary/25 bg-primary/5 p-4 text-xs">
                        <h2 className="flex items-center gap-1.5 border-b border-primary/20 pb-2 text-sm font-bold">
                            <Crown className="size-4 text-primary" />
                            Langganan AI Aktif
                        </h2>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Paket</span>
                            <span className="text-sm font-bold text-primary">
                                {supplier.active_plan_name}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Berlaku s/d</span>
                            <span className="font-semibold tabular-nums">
                                {supplier.active_plan_ends_at ? formatDate(supplier.active_plan_ends_at) : '-'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Tier Tarif Ongkir</span>
                            <span className="font-semibold tabular-nums">
                                {supplier.shipping_rates.length} rentang jarak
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
                                        {supplier.users.length}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger value="shipping" className="gap-1.5 rounded-lg px-3 text-xs font-medium">
                                    <Truck className="size-3.5" />
                                    Ongkir
                                    <Badge variant="secondary" className="h-4.5 rounded-full px-1.5 text-[10px]">
                                        {supplier.shipping_rates.length}
                                    </Badge>
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <TabsContent value="subscriptions" className="m-0 p-4">
                            {subscriptions.length === 0 ? (
                                <TenantEmptyState
                                    icon={Crown}
                                    title="Belum ada riwayat langganan"
                                    description="Supplier ini belum pernah mengaktifkan atau mengajukan paket AI."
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
                                    description="Invoice akan otomatis tercatat saat supplier memilih paket AI berbayar."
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
                            {supplier.users.length === 0 ? (
                                <TenantEmptyState
                                    icon={Users}
                                    title="Belum ada pengguna terdaftar"
                                    description="Tidak ada akun user yang terhubung ke profil supplier ini."
                                />
                            ) : (
                                <div className="grid gap-2.5 sm:grid-cols-2">
                                    {supplier.users.map((u) => (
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

                        <TabsContent value="shipping" className="m-0 p-4">
                            {supplier.shipping_rates.length === 0 ? (
                                <TenantEmptyState
                                    icon={Truck}
                                    title="Belum ada tarif ongkir"
                                    description="Supplier belum menambahkan rentang jarak dan biaya pengiriman khusus."
                                />
                            ) : (
                                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                    {supplier.shipping_rates.map((r) => (
                                        <div
                                            key={r.id}
                                            className="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 p-3.5 text-xs"
                                        >
                                            <div className="flex min-w-0 items-start gap-2.5">
                                                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                                                    <MapPin className="size-4" />
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="font-bold tabular-nums">
                                                        {r.min_km} – {r.max_km !== null ? `${r.max_km} km` : 'ke atas'}
                                                    </p>
                                                    <p className="truncate text-[11px] text-muted-foreground">
                                                        {r.label || 'Tarif jarak'}
                                                    </p>
                                                </div>
                                            </div>
                                            <Badge
                                                variant="secondary"
                                                className={cn(
                                                    'h-6 shrink-0 rounded-lg px-2.5 text-xs font-bold tabular-nums',
                                                    r.price === 0
                                                        ? 'bg-primary/15 text-primary'
                                                        : 'bg-background text-foreground ring-1 ring-border',
                                                )}
                                            >
                                                {r.price === 0 ? 'Gratis' : formatRupiah(r.price)}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </>
    );
}
