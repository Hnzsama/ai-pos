import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    AlertTriangle,
    ArrowUpRight,
    Ban,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    CreditCard,
    Crown,
    Eye,
    Printer,
    ReceiptText,
    RotateCcw,
    Search,
    Store,
    Truck,
    Wallet,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatDate, formatDateTime, formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type InvoiceRow = {
    id: number;
    subscription_id: number | null;
    invoice_number: string;
    account_name: string;
    account_type: 'tenant' | 'supplier';
    account_href: string | null;
    plan_name: string;
    method_code: string | null;
    method_name: string;
    subtotal_amount: number;
    admin_fee: number;
    amount: number;
    status: string;
    midtrans_status: string | null;
    paid_at: string | null;
    created_at: string | null;
};

type PaginationMeta = {
    data: InvoiceRow[];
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
    invoices: PaginationMeta;
    paymentMethods: Array<{ code: string; name: string }>;
    filters: {
        period: string;
        from: string;
        to: string;
        status: string;
        account_type: string;
        method: string;
        search: string;
    };
    summary: {
        total: number;
        paid_total: number;
        paid_count: number;
        pending_count: number;
        pending_total: number;
        issue_count: number;
        admin_fee_total: number;
        tenant_paid_total: number;
        supplier_paid_total: number;
        period_paid_total: number;
    };
};

const statusMeta: Record<
    string,
    { label: string; className: string; icon: typeof CheckCircle2 }
> = {
    paid: {
        label: 'Lunas',
        className: 'border-primary/30 bg-primary/10 text-primary',
        icon: CheckCircle2,
    },
    pending: {
        label: 'Menunggu',
        className: 'border-primary/25 bg-primary/5 text-primary',
        icon: Clock,
    },
    expired: {
        label: 'Kedaluwarsa',
        className: 'border-border bg-muted/60 text-muted-foreground',
        icon: Clock,
    },
    cancelled: {
        label: 'Batal',
        className: 'border-border bg-muted/60 text-muted-foreground',
        icon: Ban,
    },
    failed: {
        label: 'Gagal',
        className: 'border-destructive/30 bg-destructive/10 text-destructive',
        icon: XCircle,
    },
};

export default function AdminInvoicesIndex({
    invoices,
    paymentMethods,
    filters,
    summary,
}: Props) {
    const [searchInput, setSearchInput] = useState(filters.search ?? '');
    const [detailTarget, setDetailTarget] = useState<InvoiceRow | null>(null);

    const applyFilters = (patch: Partial<Props['filters']>) => {
        const next = {
            period: filters.period || 'all',
            from: filters.from || '',
            to: filters.to || '',
            status: filters.status || '',
            account_type: filters.account_type || '',
            method: filters.method || '',
            search: filters.search || '',
            ...patch,
        };

        router.get(
            '/admin/invoices',
            {
                period: next.period !== 'all' ? next.period : undefined,
                from: next.period === 'custom' && next.from ? next.from : undefined,
                to: next.period === 'custom' && next.to ? next.to : undefined,
                status: next.status && next.status !== 'all' ? next.status : undefined,
                account_type:
                    next.account_type && next.account_type !== 'all'
                        ? next.account_type
                        : undefined,
                method: next.method && next.method !== 'all' ? next.method : undefined,
                search: next.search || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const hasActiveFilters = Boolean(
        (filters.period && filters.period !== 'all') ||
            filters.status ||
            filters.account_type ||
            filters.method ||
            filters.search,
    );

    const resetFilters = () => {
        setSearchInput('');
        router.get('/admin/invoices', {}, { preserveState: true, replace: true });
    };

    const paidTotal = summary.tenant_paid_total + summary.supplier_paid_total;
    const tenantShare = paidTotal > 0 ? Math.round((summary.tenant_paid_total / paidTotal) * 100) : 0;
    const supplierShare = paidTotal > 0 ? 100 - tenantShare : 0;

    const columns: ColumnDef<InvoiceRow>[] = [
        {
            accessorKey: 'invoice_number',
            header: 'No. Invoice',
            cell: ({ row }) => {
                const inv = row.original;
                return (
                    <div className="min-w-[155px] space-y-0.5">
                        <p className="font-mono text-xs font-semibold">{inv.invoice_number}</p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            {inv.created_at ? formatDateTime(inv.created_at) : '-'}
                        </p>
                    </div>
                );
            },
        },
        {
            id: 'account',
            header: 'Akun & Tipe',
            cell: ({ row }) => {
                const inv = row.original;
                const isSupplier = inv.account_type === 'supplier';
                return (
                    <div className="min-w-[160px] space-y-1">
                        {inv.account_href ? (
                            <Link
                                href={inv.account_href}
                                className="inline-flex items-center gap-1 text-xs font-semibold hover:text-primary hover:underline"
                            >
                                <span>{inv.account_name}</span>
                                <ArrowUpRight className="size-3 opacity-60" />
                            </Link>
                        ) : (
                            <span className="text-xs font-semibold">{inv.account_name}</span>
                        )}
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
            id: 'plan_method',
            header: 'Paket & Metode',
            cell: ({ row }) => {
                const inv = row.original;
                return (
                    <div className="min-w-[140px] space-y-0.5">
                        <p className="inline-flex items-center gap-1 text-xs font-medium">
                            <Crown className="size-3 text-primary" />
                            {inv.plan_name}
                        </p>
                        <p className="text-[10px] text-muted-foreground">{inv.method_name}</p>
                    </div>
                );
            },
        },
        {
            accessorKey: 'amount',
            header: 'Rincian Nominal',
            cell: ({ row }) => {
                const inv = row.original;
                return (
                    <div className="min-w-[125px] space-y-0.5 tabular-nums">
                        <p className="text-xs font-bold">{formatRupiah(inv.amount)}</p>
                        <p className="text-[10px] text-muted-foreground">
                            {inv.admin_fee > 0
                                ? `Sub ${formatRupiah(inv.subtotal_amount)} · Adm ${formatRupiah(inv.admin_fee)}`
                                : 'Tanpa biaya admin'}
                        </p>
                    </div>
                );
            },
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => {
                const inv = row.original;
                const meta = statusMeta[inv.status] ?? {
                    label: inv.status,
                    className: 'border-border bg-muted/60 text-muted-foreground',
                    icon: Clock,
                };
                const Icon = meta.icon;
                return (
                    <div className="space-y-1">
                        <Badge
                            variant="outline"
                            className={cn(
                                'h-6 gap-1 rounded-lg border px-2 text-[10px] font-semibold whitespace-nowrap',
                                meta.className,
                            )}
                        >
                            <Icon className="size-3" />
                            {meta.label}
                        </Badge>
                        {inv.paid_at && (
                            <p className="text-[10px] text-muted-foreground tabular-nums">
                                Lunas {formatDate(inv.paid_at)}
                            </p>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: 'Aksi',
            enableHiding: false,
            cell: ({ row }) => {
                const inv = row.original;
                return (
                    <div className="flex items-center gap-1.5">
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 rounded-lg px-2.5 text-[11px] font-medium"
                            onClick={() => setDetailTarget(inv)}
                        >
                            <Eye className="size-3" />
                            Detail
                        </Button>
                        <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 rounded-lg px-2.5 text-[11px] font-medium"
                        >
                            <a
                                href={`/admin/invoices/${inv.id}/receipt`}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <Printer className="size-3" />
                                PDF
                            </a>
                        </Button>
                    </div>
                );
            },
        },
    ];

    const kpiCards = [
        {
            label: 'Total Invoice',
            value: formatNumber(summary.total),
            sub: `Masuk periode: ${formatRupiah(summary.period_paid_total)}`,
            icon: ReceiptText,
            active: !filters.status || filters.status === 'all',
            onClick: () => applyFilters({ status: '' }),
        },
        {
            label: `Lunas (${summary.paid_count})`,
            value: formatRupiah(summary.paid_total),
            sub: 'Total pembayaran terkonfirmasi',
            icon: CheckCircle2,
            active: filters.status === 'paid',
            onClick: () => applyFilters({ status: 'paid' }),
            primaryValue: true,
        },
        {
            label: `Menunggu (${summary.pending_count})`,
            value: formatRupiah(summary.pending_total),
            sub: 'Menunggu pelunasan Midtrans',
            icon: Clock,
            active: filters.status === 'pending',
            onClick: () => applyFilters({ status: 'pending' }),
        },
        {
            label: 'Batal / Gagal / Exp',
            value: formatNumber(summary.issue_count),
            sub: 'Tidak selesai dibayar',
            icon: AlertTriangle,
            active: filters.status === 'issues',
            onClick: () => applyFilters({ status: 'issues' }),
        },
    ];

    return (
        <>
            <Head title="Invoice Platform" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={ReceiptText}
                    title="Invoice Platform"
                    description="Kelola seluruh tagihan langganan AI dari tenant toko dan supplier grosir."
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
                    {kpiCards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <button
                                key={card.label}
                                type="button"
                                onClick={card.onClick}
                                className={cn(
                                    'flex flex-col items-start gap-1 border-b border-r px-4 py-3 text-left transition-colors hover:bg-muted/40 lg:border-b-0',
                                    card.active && 'bg-primary/5 ring-1 ring-inset ring-primary/30',
                                )}
                            >
                                <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                                    <Icon className="size-3.5 text-primary" />
                                    {card.label}
                                </span>
                                <span
                                    className={cn(
                                        'text-lg font-bold tabular-nums',
                                        card.primaryValue && 'text-primary',
                                    )}
                                >
                                    {card.value}
                                </span>
                                <span className="text-[10px] text-muted-foreground tabular-nums">
                                    {card.sub}
                                </span>
                            </button>
                        );
                    })}

                    <div className="col-span-2 flex flex-col justify-center gap-1 bg-primary/5 px-4 py-3 sm:col-span-1">
                        <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                            <Wallet className="size-3.5 text-primary" />
                            Total Biaya Admin
                        </span>
                        <span className="text-lg font-bold text-primary tabular-nums">
                            {formatRupiah(summary.admin_fee_total)}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                            Dari invoice berstatus lunas
                        </span>
                    </div>
                </div>

                {/* Revenue Split Strip */}
                <div className="flex flex-col gap-3 rounded-xl border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                        <span className="font-semibold">Sumber Invoice Lunas:</span>
                        <span className="inline-flex items-center gap-1.5">
                            <Store className="size-3.5 text-primary" />
                            <span className="font-semibold tabular-nums">
                                {formatRupiah(summary.tenant_paid_total)}
                            </span>
                            <span className="text-muted-foreground">Tenant ({tenantShare}%)</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Truck className="size-3.5 text-foreground" />
                            <span className="font-semibold tabular-nums">
                                {formatRupiah(summary.supplier_paid_total)}
                            </span>
                            <span className="text-muted-foreground">
                                Supplier ({supplierShare}%)
                            </span>
                        </span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted sm:w-52">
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

                {/* Table Section */}
                <div className="overflow-hidden rounded-xl border bg-card">
                    <div className="flex flex-col gap-2 border-b bg-muted/20 p-3 lg:flex-row lg:items-center lg:justify-between">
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
                                placeholder="Cari no. invoice, akun, atau paket..."
                                className="h-9 rounded-lg pl-8 text-xs"
                            />
                        </form>

                        <div className="flex flex-wrap items-center gap-2">
                            <Select
                                value={filters.account_type || 'all'}
                                onValueChange={(value) =>
                                    applyFilters({ account_type: value === 'all' ? '' : value })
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

                            <Select
                                value={filters.method || 'all'}
                                onValueChange={(value) =>
                                    applyFilters({ method: value === 'all' ? '' : value })
                                }
                            >
                                <SelectTrigger className="h-9 w-40 rounded-lg text-xs">
                                    <SelectValue placeholder="Metode Bayar" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Metode</SelectItem>
                                    {paymentMethods.map((m) => (
                                        <SelectItem key={m.code} value={m.code}>
                                            {m.name}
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
                                <SelectTrigger className="h-9 w-40 rounded-lg text-xs">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Status</SelectItem>
                                    <SelectItem value="paid">Lunas</SelectItem>
                                    <SelectItem value="pending">Menunggu</SelectItem>
                                    <SelectItem value="issues">Batal / Gagal / Exp</SelectItem>
                                    <SelectItem value="expired">Kedaluwarsa</SelectItem>
                                    <SelectItem value="cancelled">Batal</SelectItem>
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

                    {invoices.data.length > 0 ? (
                        <div className="p-3">
                            <DataTable
                                columns={columns}
                                data={invoices.data}
                                pageSize={15}
                                hideToolbar
                                hidePagination
                            />
                        </div>
                    ) : (
                        <TenantEmptyState
                            icon={ReceiptText}
                            title="Tidak ada invoice ditemukan"
                            description="Belum ada invoice yang sesuai dengan filter atau pencarian saat ini."
                        />
                    )}

                    {invoices.total > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
                            <span className="tabular-nums">
                                Menampilkan {invoices.from ?? 0}–{invoices.to ?? 0} dari{' '}
                                {formatNumber(invoices.total)} invoice
                            </span>
                            <div className="flex items-center gap-1.5">
                                <span className="mr-1 tabular-nums">
                                    Halaman {invoices.current_page} / {invoices.last_page}
                                </span>
                                <Button
                                    size="icon"
                                    variant="outline"
                                    className="size-8 rounded-lg"
                                    disabled={!invoices.prev_page_url}
                                    onClick={() =>
                                        invoices.prev_page_url &&
                                        router.get(
                                            invoices.prev_page_url,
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
                                    disabled={!invoices.next_page_url}
                                    onClick={() =>
                                        invoices.next_page_url &&
                                        router.get(
                                            invoices.next_page_url,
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
                </div>
            </div>

            {/* Detail Dialog */}
            <Dialog
                open={detailTarget !== null}
                onOpenChange={(open) => !open && setDetailTarget(null)}
            >
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 font-mono text-base">
                            <CreditCard className="size-4 text-primary" />
                            {detailTarget?.invoice_number}
                        </DialogTitle>
                        <DialogDescription>
                            Rincian lengkap tagihan langganan AI dan status pembayaran.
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
                                    <p className="text-muted-foreground">Paket</p>
                                    <p className="mt-0.5 font-semibold">{detailTarget.plan_name}</p>
                                    <p className="text-[10px] text-muted-foreground">
                                        {detailTarget.method_name}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2 rounded-xl border p-3 tabular-nums">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Subtotal Paket</span>
                                    <span className="font-medium">
                                        {formatRupiah(detailTarget.subtotal_amount)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Biaya Admin</span>
                                    <span className="font-medium">
                                        {formatRupiah(detailTarget.admin_fee)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between border-t pt-2 text-sm font-bold">
                                    <span>Total Tagihan</span>
                                    <span className="text-primary">
                                        {formatRupiah(detailTarget.amount)}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-2 rounded-xl border p-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Dibuat Pada</span>
                                    <span className="font-medium tabular-nums">
                                        {detailTarget.created_at
                                            ? formatDateTime(detailTarget.created_at)
                                            : '-'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Waktu Lunas</span>
                                    <span className="font-medium tabular-nums">
                                        {detailTarget.paid_at
                                            ? formatDateTime(detailTarget.paid_at)
                                            : '-'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Status Midtrans</span>
                                    <span className="font-mono font-medium">
                                        {detailTarget.midtrans_status ?? '-'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                    <DialogFooter className="gap-2 sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            {detailTarget?.account_href && (
                                <Button asChild size="sm" variant="outline" className="rounded-xl">
                                    <Link href={detailTarget.account_href}>
                                        Lihat Profil{' '}
                                        {detailTarget.account_type === 'supplier'
                                            ? 'Supplier'
                                            : 'Tenant'}
                                        <ArrowUpRight className="ml-1 size-3.5" />
                                    </Link>
                                </Button>
                            )}
                            {detailTarget && (
                                <Button
                                    asChild
                                    size="sm"
                                    variant="outline"
                                    className="gap-1.5 rounded-xl"
                                >
                                    <a
                                        href={`/admin/invoices/${detailTarget.id}/receipt`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Printer className="size-3.5" />
                                        Cetak Invoice PDF
                                    </a>
                                </Button>
                            )}
                        </div>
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
