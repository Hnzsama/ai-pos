import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    FileText,
    MessageCircle,
    ReceiptText,
    RotateCcw,
} from 'lucide-react';
import { useMemo } from 'react';
import { Combobox } from '@/components/combobox';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import {
    PeriodFilterButton,
    type PeriodPreset,
} from '@/components/tenant/period-filter-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { buildWhatsAppUrl, formatDate, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type InvoiceRow = {
    id: number;
    order_number: string;
    tenant_id: number;
    tenant_name: string;
    tenant_phone: string | null;
    status: string;
    payment_status: 'unpaid' | 'paid';
    subtotal_amount: number;
    shipping_cost: number;
    total_amount: number;
    due_date: string | null;
    is_overdue: boolean;
    paid_at: string | null;
    created_at: string;
};

type Props = {
    invoices: InvoiceRow[];
    summary: {
        unpaid_count: number;
        unpaid_amount: number;
        paid_count: number;
        paid_amount: number;
        overdue_count: number;
        overdue_amount: number;
    };
    stores: Array<{ id: number; name: string }>;
    filters: {
        period: string;
        from: string;
        to: string;
        payment_status: string;
        tenant_id: string;
    };
};

export default function SupplierInvoicesIndex({
    invoices,
    summary,
    stores,
    filters,
}: Props) {
    const applyFilters = (patch: Partial<Props['filters']>) => {
        const next = { ...filters, ...patch };
        const params: Record<string, string> = {};

        if (next.period && next.period !== 'year') params.period = next.period;
        if (next.period === 'custom') {
            if (next.from) params.from = next.from;
            if (next.to) params.to = next.to;
        }
        if (next.payment_status && next.payment_status !== 'all') {
            params.payment_status = next.payment_status;
        }
        if (next.tenant_id) params.tenant_id = next.tenant_id;

        router.get('/supplier/invoices', params, {
            preserveState: true,
            replace: true,
            preserveScroll: true,
        });
    };

    const hasActiveFilters =
        filters.period !== 'year' ||
        filters.payment_status !== 'all' ||
        filters.tenant_id !== '';

    const storeOptions = useMemo(
        () => [
            { value: 'all', label: 'Semua Toko' },
            ...stores.map((s) => ({ value: String(s.id), label: s.name })),
        ],
        [stores],
    );

    const columns = useMemo<ColumnDef<InvoiceRow>[]>(
        () => [
            {
                accessorKey: 'order_number',
                header: 'No. PO / Invoice',
                cell: ({ row }) => (
                    <div>
                        <p className="font-mono text-xs font-bold">{row.original.order_number}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                            {formatDate(row.original.created_at)}
                        </p>
                    </div>
                ),
            },
            {
                accessorKey: 'tenant_name',
                header: 'Toko',
                cell: ({ row }) => (
                    <span className="text-xs font-semibold">{row.original.tenant_name}</span>
                ),
            },
            {
                accessorKey: 'due_date',
                header: 'Jatuh Tempo',
                cell: ({ row }) => {
                    const inv = row.original;
                    return (
                        <span
                            className={cn(
                                'text-xs tabular-nums',
                                inv.is_overdue
                                    ? 'font-bold text-destructive'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {inv.due_date ? formatDate(inv.due_date) : '-'}
                            {inv.is_overdue ? ' (Lewat)' : ''}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'payment_status',
                header: 'Status',
                cell: ({ row }) => {
                    const inv = row.original;
                    const paid = inv.payment_status === 'paid';
                    return (
                        <Badge
                            variant="secondary"
                            className={cn(
                                'h-5 gap-1 rounded-md px-2 text-[10px] font-semibold',
                                paid
                                    ? 'bg-primary/15 text-primary'
                                    : inv.is_overdue
                                      ? 'bg-destructive/15 text-destructive'
                                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                            )}
                        >
                            {paid ? (
                                <CheckCircle2 className="size-3" />
                            ) : inv.is_overdue ? (
                                <AlertTriangle className="size-3" />
                            ) : (
                                <Clock className="size-3" />
                            )}
                            {paid ? 'Lunas' : inv.is_overdue ? 'Jatuh Tempo' : 'Belum Lunas'}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'total_amount',
                header: 'Total Tagihan',
                cell: ({ row }) => {
                    const inv = row.original;
                    return (
                        <div className="text-xs tabular-nums">
                            <p className="font-bold">{formatRupiah(inv.total_amount)}</p>
                            {inv.shipping_cost > 0 && (
                                <p className="text-[10px] text-muted-foreground">
                                    Ongkir {formatRupiah(inv.shipping_cost)}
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
                        <div className="flex items-center justify-end gap-1">
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 rounded-md px-2 text-[11px]"
                                title="Lihat / Cetak Invoice"
                            >
                                <Link href={`/supplier/orders/${inv.id}/invoice`}>
                                    <FileText className="size-3.5" />
                                    Invoice
                                </Link>
                            </Button>
                            {inv.tenant_phone && inv.payment_status === 'unpaid' && (
                                <Button
                                    asChild
                                    size="icon"
                                    variant="outline"
                                    className="size-7 rounded-md"
                                    title="Kirim pengingat WhatsApp"
                                >
                                    <a
                                        href={buildWhatsAppUrl(
                                            inv.tenant_phone,
                                            `Halo ${inv.tenant_name}, pengingat tagihan PO ${inv.order_number} senilai ${formatRupiah(inv.total_amount)}. Terima kasih.`,
                                        )}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <MessageCircle className="size-3.5 text-primary" />
                                    </a>
                                </Button>
                            )}
                            {inv.payment_status === 'unpaid' && (
                                <Button
                                    size="sm"
                                    className="h-7 rounded-md bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90"
                                    onClick={() => router.patch(`/supplier/orders/${inv.id}/paid`)}
                                >
                                    Tandai Lunas
                                </Button>
                            )}
                        </div>
                    );
                },
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Tagihan & Tempo PO" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={ReceiptText}
                    title="Tagihan & Tempo"
                    description="Pantau piutang pesanan toko, jatuh tempo, dan pelunasan."
                    action={
                        <PeriodFilterButton
                            period={filters.period}
                            from={filters.from}
                            to={filters.to}
                            onApply={(next: {
                                period: PeriodPreset;
                                from?: string;
                                to?: string;
                            }) =>
                                applyFilters({
                                    period: next.period,
                                    from: next.from ?? '',
                                    to: next.to ?? '',
                                })
                            }
                        />
                    }
                />

                {/* Clickable 4-metric Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => applyFilters({ payment_status: 'unpaid' })}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Belum Lunas</p>
                        <p className="text-sm font-bold text-amber-600 tabular-nums sm:text-base dark:text-amber-400">
                            {formatRupiah(summary.unpaid_amount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">{summary.unpaid_count} tagihan</p>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => applyFilters({ payment_status: 'overdue' })}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Jatuh Tempo</p>
                        <p
                            className={cn(
                                'text-sm font-bold tabular-nums sm:text-base',
                                summary.overdue_count > 0 && 'text-destructive',
                            )}
                        >
                            {summary.overdue_count}
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            {formatRupiah(summary.overdue_amount)}
                        </p>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => applyFilters({ payment_status: 'paid' })}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Total Lunas</p>
                        <p className="text-sm font-bold text-primary tabular-nums sm:text-base">
                            {formatRupiah(summary.paid_amount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">{summary.paid_count} tagihan</p>
                    </Button>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Ditampilkan</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {invoices.length}
                        </p>
                        <p className="text-[10px] text-muted-foreground">sesuai filter</p>
                    </div>
                </div>

                {/* Proper Filter Toolbar */}
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <Tabs
                        value={filters.payment_status}
                        onValueChange={(v) => applyFilters({ payment_status: v })}
                    >
                        <div className="overflow-x-auto pb-0.5">
                            <TabsList className="inline-flex h-9 w-max rounded-xl">
                                <TabsTrigger value="all" className="rounded-lg px-3 text-xs">
                                    Semua
                                </TabsTrigger>
                                <TabsTrigger value="unpaid" className="rounded-lg px-3 text-xs">
                                    Belum Lunas
                                </TabsTrigger>
                                <TabsTrigger value="overdue" className="rounded-lg px-3 text-xs">
                                    Jatuh Tempo
                                </TabsTrigger>
                                <TabsTrigger value="paid" className="rounded-lg px-3 text-xs">
                                    Lunas
                                </TabsTrigger>
                            </TabsList>
                        </div>
                    </Tabs>

                    <div className="flex flex-wrap items-center gap-2">
                        {stores.length > 0 && (
                            <div className="w-full sm:w-52">
                                <Combobox
                                    options={storeOptions}
                                    value={filters.tenant_id || 'all'}
                                    onValueChange={(v) =>
                                        applyFilters({ tenant_id: v === 'all' ? '' : v })
                                    }
                                    placeholder="Semua Toko"
                                    searchPlaceholder="Cari toko..."
                                    className="h-9 rounded-lg bg-card text-xs"
                                />
                            </div>
                        )}
                        {hasActiveFilters && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-9 gap-1 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                                onClick={() =>
                                    router.get('/supplier/invoices', {}, { replace: true })
                                }
                            >
                                <RotateCcw className="size-3.5" />
                                Reset
                            </Button>
                        )}
                    </div>
                </div>

                {/* Desktop DataTable */}
                <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                    <DataTable
                        columns={columns}
                        data={invoices}
                        searchPlaceholder="Cari nomor PO atau toko..."
                        emptyMessage="Belum ada tagihan pada filter ini."
                        pageSize={10}
                    />
                </div>

                {/* Mobile List */}
                <div className="md:hidden">
                    {invoices.length === 0 ? (
                        <TenantEmptyState
                            icon={ReceiptText}
                            title="Belum ada tagihan"
                            description="Tidak ada tagihan yang sesuai dengan filter periode atau status saat ini."
                        />
                    ) : (
                        <div className="divide-y overflow-hidden rounded-xl border bg-card">
                            {invoices.map((inv) => {
                                const paid = inv.payment_status === 'paid';
                                return (
                                    <div key={inv.id} className="space-y-2 p-3.5">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="font-mono text-xs font-bold">
                                                    {inv.order_number}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {inv.tenant_name}
                                                </p>
                                                <p
                                                    className={cn(
                                                        'mt-0.5 text-[10px] tabular-nums',
                                                        inv.is_overdue
                                                            ? 'font-semibold text-destructive'
                                                            : 'text-muted-foreground',
                                                    )}
                                                >
                                                    Tempo:{' '}
                                                    {inv.due_date ? formatDate(inv.due_date) : '-'}
                                                    {inv.is_overdue ? ' (Lewat)' : ''}
                                                </p>
                                            </div>
                                            <Badge
                                                variant="secondary"
                                                className={cn(
                                                    'h-5 shrink-0 px-1.5 text-[10px]',
                                                    paid
                                                        ? 'bg-primary/15 text-primary'
                                                        : inv.is_overdue
                                                          ? 'bg-destructive/15 text-destructive'
                                                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                                                )}
                                            >
                                                {paid
                                                    ? 'Lunas'
                                                    : inv.is_overdue
                                                      ? 'Jatuh Tempo'
                                                      : 'Belum Lunas'}
                                            </Badge>
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <div>
                                                <span className="text-sm font-bold tabular-nums">
                                                    {formatRupiah(inv.total_amount)}
                                                </span>
                                                {inv.shipping_cost > 0 && (
                                                    <span className="ml-1.5 text-[10px] text-muted-foreground">
                                                        (ongkir {formatRupiah(inv.shipping_cost)})
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    asChild
                                                    size="icon"
                                                    variant="outline"
                                                    className="size-7 rounded-lg"
                                                    title="Invoice"
                                                >
                                                    <Link href={`/supplier/orders/${inv.id}/invoice`}>
                                                        <FileText className="size-3.5" />
                                                    </Link>
                                                </Button>
                                                {inv.tenant_phone && !paid && (
                                                    <Button
                                                        asChild
                                                        size="icon"
                                                        variant="outline"
                                                        className="size-7 rounded-lg"
                                                    >
                                                        <a
                                                            href={buildWhatsAppUrl(
                                                                inv.tenant_phone,
                                                                `Halo ${inv.tenant_name}, pengingat tagihan PO ${inv.order_number} senilai ${formatRupiah(inv.total_amount)}.`,
                                                            )}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                        >
                                                            <MessageCircle className="size-3.5 text-primary" />
                                                        </a>
                                                    </Button>
                                                )}
                                                {!paid && (
                                                    <Button
                                                        size="sm"
                                                        className="h-7 rounded-lg bg-primary px-2.5 text-[11px] text-primary-foreground"
                                                        onClick={() =>
                                                            router.patch(
                                                                `/supplier/orders/${inv.id}/paid`,
                                                            )
                                                        }
                                                    >
                                                        Tandai Lunas
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
