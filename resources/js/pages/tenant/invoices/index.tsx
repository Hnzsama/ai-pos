import { Head, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    AlertCircle,
    Ban,
    CheckCircle2,
    ChevronRight,
    Clock,
    CreditCard,
    Crown,
    ExternalLink,
    Plus,
    ReceiptText,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Drawer,
    DrawerContent,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui/drawer';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';

type InvoiceRow = {
    id: number;
    invoice_number: string;
    plan_id: number;
    plan_name: string;
    plan_duration_days: number;
    amount: number;
    status: 'pending' | 'paid' | 'expired' | 'failed' | 'cancelled';
    payment_gateway: string;
    payment_type: string | null;
    midtrans_order_id: string | null;
    midtrans_transaction_id: string | null;
    midtrans_redirect_url: string | null;
    has_snap_url: boolean;
    due_at: string | null;
    paid_at: string | null;
    created_at: string;
};

type PlanOption = {
    id: number;
    name: string;
    description: string | null;
    price: number;
    duration_days: number;
    ai_quota: number;
};

type Props = {
    invoices: InvoiceRow[];
    summary: {
        pending_count: number;
        pending_amount: number;
        paid_count: number;
        paid_amount: number;
    };
    filters: {
        status: string;
    };
    plans: PlanOption[];
    midtransConfigured: boolean;
};

const statusConfig: Record<
    InvoiceRow['status'],
    { label: string; className: string; icon: typeof Clock }
> = {
    pending: {
        label: 'Menunggu Bayar',
        className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
        icon: Clock,
    },
    paid: {
        label: 'Lunas',
        className: 'bg-primary/15 text-primary ',
        icon: CheckCircle2,
    },
    expired: {
        label: 'Kedaluwarsa',
        className: 'bg-muted text-muted-foreground',
        icon: AlertCircle,
    },
    failed: {
        label: 'Gagal',
        className: 'bg-destructive/15 text-destructive',
        icon: AlertCircle,
    },
    cancelled: {
        label: 'Dibatalkan',
        className: 'bg-muted text-muted-foreground',
        icon: Ban,
    },
};

export default function TenantInvoicesIndex({
    invoices,
    summary,
    filters,
    plans,
    midtransConfigured,
}: Props) {
    const [detailTarget, setDetailTarget] = useState<InvoiceRow | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [cancelTarget, setCancelTarget] = useState<InvoiceRow | null>(null);
    const [selectedPlanId, setSelectedPlanId] = useState<string>(
        plans[0] ? String(plans[0].id) : '',
    );
    const [note, setNote] = useState('');

    const changeStatus = (status: string) => {
        router.get(
            '/tenant/invoices',
            status === 'all' ? {} : { status },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const submitCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedPlanId) return;
        router.post(
            '/tenant/invoices',
            {
                plan_id: Number(selectedPlanId),
                note: note.trim() || null,
            },
            {
                onSuccess: () => {
                    setCreateOpen(false);
                    setNote('');
                },
            },
        );
    };

    const payInvoice = (invoice: InvoiceRow) => {
        router.post(`/tenant/invoices/${invoice.id}/pay`);
    };

    const selectedPlan = plans.find((p) => String(p.id) === selectedPlanId);

    const columns = useMemo<ColumnDef<InvoiceRow>[]>(
        () => [
            {
                accessorKey: 'invoice_number',
                header: 'Invoice & Tanggal',
                cell: ({ row }) => {
                    const inv = row.original;
                    return (
                        <button
                            type="button"
                            className="block text-left hover:underline"
                            onClick={() => setDetailTarget(inv)}
                        >
                            <p className="font-mono text-xs font-bold">{inv.invoice_number}</p>
                            <p className="text-[11px] font-normal text-muted-foreground tabular-nums">
                                {formatDateTime(inv.created_at)}
                            </p>
                        </button>
                    );
                },
            },
            {
                accessorKey: 'plan_name',
                header: 'Paket',
                cell: ({ row }) => (
                    <div>
                        <p className="text-xs font-semibold">{row.original.plan_name}</p>
                        <p className="text-[11px] text-muted-foreground">
                            {row.original.plan_duration_days} hari
                        </p>
                    </div>
                ),
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => {
                    const cfg = statusConfig[row.original.status] ?? statusConfig.pending;
                    const StatusIcon = cfg.icon;
                    return (
                        <Badge
                            variant="secondary"
                            className={`h-5 gap-1 rounded-md px-2 text-[10px] ${cfg.className}`}
                        >
                            <StatusIcon className="size-3" />
                            {cfg.label}
                        </Badge>
                    );
                },
            },
            {
                id: 'schedule',
                header: 'Jatuh Tempo / Dibayar',
                cell: ({ row }) => {
                    const inv = row.original;
                    return (
                        <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                            {inv.status === 'paid' && inv.paid_at
                                ? formatDateTime(inv.paid_at)
                                : inv.due_at
                                  ? formatDate(inv.due_at)
                                  : '-'}
                        </span>
                    );
                },
            },
            {
                id: 'payment',
                header: 'Metode',
                cell: ({ row }) => {
                    const inv = row.original;
                    return (
                        <span className="text-xs text-muted-foreground uppercase">
                            {inv.payment_type || inv.payment_gateway}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'amount',
                header: 'Total',
                cell: ({ row }) => {
                    const inv = row.original;
                    return (
                        <span
                            className={`text-xs font-bold tabular-nums ${
                                inv.status === 'pending'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : inv.status === 'paid'
                                      ? 'text-primary '
                                      : 'text-muted-foreground'
                            }`}
                        >
                            {formatRupiah(inv.amount)}
                        </span>
                    );
                },
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => {
                    const inv = row.original;
                    const isPending = inv.status === 'pending';
                    return (
                        <div className="flex items-center justify-end gap-1">
                            {isPending && (
                                <>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 rounded-md px-2 text-[11px] text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => setCancelTarget(inv)}
                                    >
                                        Batal
                                    </Button>
                                    <Button
                                        size="sm"
                                        className="h-7 rounded-md bg-primary px-2.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90"
                                        onClick={() => payInvoice(inv)}
                                    >
                                        <CreditCard className="mr-1 size-3" />
                                        Bayar
                                    </Button>
                                </>
                            )}
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 gap-0.5 rounded-md px-2 text-[11px]"
                                onClick={() => setDetailTarget(inv)}
                            >
                                Detail
                                <ChevronRight className="size-3" />
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Tagihan Langganan AI" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={ReceiptText}
                    title="Tagihan"
                    description="Invoice pembayaran & perpanjangan otomatis langganan AI."
                    action={
                        <Button
                            onClick={() => setCreateOpen(true)}
                            disabled={plans.length === 0 || summary.pending_count > 0}
                            className="h-9 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            <Plus className="mr-1.5 size-4" />
                            Buat Tagihan
                        </Button>
                    }
                />

                {/* Pending Notice Banner */}
                {summary.pending_count > 0 && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/[0.08] px-3.5 py-2.5 text-xs">
                        <Clock className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="font-semibold text-amber-700 dark:text-amber-300">
                                {summary.pending_count} tagihan menunggu pembayaran (
                                {formatRupiah(summary.pending_amount)})
                            </p>
                            <p className="text-muted-foreground">
                                Selesaikan pembayaran agar fitur AI Camera tetap aktif tanpa gangguan.
                                {!midtransConfigured &&
                                    ' Midtrans belum dikonfigurasi pada server ini.'}
                            </p>
                        </div>
                    </div>
                )}

                {/* Compact 4-Metric Summary Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Menunggu Bayar</p>
                        <p className="mt-0.5 text-sm font-bold text-amber-600 tabular-nums sm:text-base dark:text-amber-400">
                            {formatRupiah(summary.pending_amount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                            {summary.pending_count} invoice
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total Lunas</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {formatRupiah(summary.paid_amount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                            {summary.paid_count} invoice
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Invoice Ditampilkan</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {invoices.length}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                            Filter: {filters.status === 'all' ? 'Semua' : filters.status}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Payment Gateway</p>
                        <p className="mt-0.5 text-sm font-bold sm:text-base">Midtrans</p>
                        <Badge
                            variant="secondary"
                            className={
                                midtransConfigured
                                    ? 'mt-0.5 h-4.5 rounded-md bg-primary/15 px-1.5 text-[10px] text-primary '
                                    : 'mt-0.5 h-4.5 rounded-md bg-muted px-1.5 text-[10px] text-muted-foreground'
                            }
                        >
                            {midtransConfigured ? 'Siap Digunakan' : 'Belum Aktif'}
                        </Badge>
                    </div>
                </div>

                {/* Status Filter Tabs */}
                <Tabs value={filters.status} onValueChange={changeStatus}>
                    <TabsList className="grid h-10 w-full grid-cols-4 rounded-xl sm:inline-grid sm:w-auto">
                        <TabsTrigger value="all" className="rounded-lg px-4 text-xs">
                            Semua
                        </TabsTrigger>
                        <TabsTrigger value="pending" className="rounded-lg px-4 text-xs">
                            Menunggu
                        </TabsTrigger>
                        <TabsTrigger value="paid" className="rounded-lg px-4 text-xs">
                            Lunas
                        </TabsTrigger>
                        <TabsTrigger value="cancelled" className="rounded-lg px-4 text-xs">
                            Batal
                        </TabsTrigger>
                    </TabsList>
                </Tabs>

                {/* Desktop DataTable */}
                <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                    <DataTable
                        columns={columns}
                        data={invoices}
                        searchPlaceholder="Cari nomor invoice atau nama paket..."
                        emptyMessage="Belum ada tagihan pada filter ini."
                        pageSize={10}
                    />
                </div>

                {/* Mobile Compact List */}
                <div className="md:hidden">
                    {invoices.length === 0 ? (
                        <TenantEmptyState
                            icon={ReceiptText}
                            title="Belum ada tagihan"
                            description="Tagihan perpanjangan langganan AI akan muncul otomatis 7 hari sebelum masa aktif berakhir."
                            action={
                                plans.length > 0 && summary.pending_count === 0 ? (
                                    <Button
                                        size="sm"
                                        className="h-9 rounded-lg bg-primary text-xs text-primary-foreground hover:bg-primary/90"
                                        onClick={() => setCreateOpen(true)}
                                    >
                                        <Plus className="mr-1 size-4" />
                                        Buat Tagihan Langganan
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : (
                        <div className="divide-y overflow-hidden rounded-xl border bg-card">
                            {invoices.map((inv) => {
                                const cfg = statusConfig[inv.status] ?? statusConfig.pending;
                                const StatusIcon = cfg.icon;
                                const isPending = inv.status === 'pending';

                                return (
                                    <div
                                        key={inv.id}
                                        className="cursor-pointer px-3.5 py-3 transition-colors hover:bg-muted/40"
                                        onClick={() => setDetailTarget(inv)}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <p className="font-mono text-xs font-bold">
                                                        {inv.invoice_number}
                                                    </p>
                                                    <Badge
                                                        variant="secondary"
                                                        className={`h-5 gap-1 rounded-md px-1.5 text-[10px] ${cfg.className}`}
                                                    >
                                                        <StatusIcon className="size-3" />
                                                        {cfg.label}
                                                    </Badge>
                                                </div>
                                                <p className="text-xs font-medium text-foreground/90">
                                                    Paket {inv.plan_name} · {inv.plan_duration_days} hari
                                                </p>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {inv.status === 'paid' && inv.paid_at
                                                        ? `Dibayar ${formatDateTime(inv.paid_at)}`
                                                        : inv.due_at
                                                          ? `Jatuh tempo ${formatDate(inv.due_at)}`
                                                          : `Dibuat ${formatDate(inv.created_at)}`}
                                                    {inv.payment_type
                                                        ? ` · ${inv.payment_type.toUpperCase()}`
                                                        : ''}
                                                </p>
                                            </div>

                                            <p
                                                className={`shrink-0 text-sm font-bold tabular-nums ${
                                                    isPending
                                                        ? 'text-amber-600 dark:text-amber-400'
                                                        : inv.status === 'paid'
                                                          ? 'text-primary '
                                                          : 'text-muted-foreground'
                                                }`}
                                            >
                                                {formatRupiah(inv.amount)}
                                            </p>
                                        </div>

                                        <div
                                            className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="h-8 gap-1 rounded-lg px-2 text-xs text-muted-foreground hover:text-foreground"
                                                onClick={() => setDetailTarget(inv)}
                                            >
                                                Detail
                                                <ChevronRight className="size-3.5" />
                                            </Button>
                                            {isPending && (
                                                <div className="flex gap-1.5">
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-8 rounded-lg px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                        onClick={() => setCancelTarget(inv)}
                                                    >
                                                        Batalkan
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        className="h-8 rounded-lg bg-primary px-3 text-xs text-primary-foreground hover:bg-primary/90"
                                                        onClick={() => payInvoice(inv)}
                                                    >
                                                        <CreditCard className="mr-1 size-3.5" />
                                                        Bayar
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                <p className="text-center text-[11px] text-muted-foreground">
                    Sistem otomatis mengirim invoice & notifikasi 7 hari sebelum paket AI berakhir.
                </p>
            </div>

            {/* Detail Drawer */}
            <Drawer
                open={detailTarget !== null}
                onOpenChange={(open) => !open && setDetailTarget(null)}
            >
                <DrawerContent className="max-h-[90vh]">
                    <DrawerHeader className="text-left">
                        <div className="flex items-center justify-between gap-2">
                            <DrawerTitle className="font-mono text-base">
                                {detailTarget?.invoice_number}
                            </DrawerTitle>
                            {detailTarget && (
                                <Badge
                                    variant="secondary"
                                    className={`text-[10px] ${statusConfig[detailTarget.status]?.className ?? ''}`}
                                >
                                    {statusConfig[detailTarget.status]?.label ?? detailTarget.status}
                                </Badge>
                            )}
                        </div>
                    </DrawerHeader>
                    {detailTarget && (
                        <div className="space-y-4 overflow-y-auto px-4 pb-4">
                            <div className="space-y-2 rounded-xl border bg-muted/25 p-3.5 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Paket</span>
                                    <span className="font-semibold">{detailTarget.plan_name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Durasi</span>
                                    <span>{detailTarget.plan_duration_days} hari</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Gateway</span>
                                    <span className="uppercase">{detailTarget.payment_gateway}</span>
                                </div>
                                {detailTarget.payment_type && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Metode</span>
                                        <span className="uppercase">{detailTarget.payment_type}</span>
                                    </div>
                                )}
                                {detailTarget.midtrans_order_id && (
                                    <div className="flex justify-between gap-2">
                                        <span className="text-muted-foreground">Order ID</span>
                                        <span className="truncate font-mono">
                                            {detailTarget.midtrans_order_id}
                                        </span>
                                    </div>
                                )}
                                <Separator />
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Dibuat</span>
                                    <span>{formatDateTime(detailTarget.created_at)}</span>
                                </div>
                                {detailTarget.due_at && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Jatuh Tempo</span>
                                        <span>{formatDateTime(detailTarget.due_at)}</span>
                                    </div>
                                )}
                                {detailTarget.paid_at && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Dibayar</span>
                                        <span>{formatDateTime(detailTarget.paid_at)}</span>
                                    </div>
                                )}
                                <Separator />
                                <div className="flex justify-between text-sm font-bold">
                                    <span>Total Tagihan</span>
                                    <span className="text-primary tabular-nums">
                                        {formatRupiah(detailTarget.amount)}
                                    </span>
                                </div>
                            </div>

                            {detailTarget.status === 'pending' && (
                                <DrawerFooter className="flex-row gap-2 px-0">
                                    <Button
                                        variant="outline"
                                        className="h-10 flex-1 rounded-xl text-destructive hover:text-destructive"
                                        onClick={() => {
                                            const target = detailTarget;
                                            setDetailTarget(null);
                                            setCancelTarget(target);
                                        }}
                                    >
                                        Batalkan
                                    </Button>
                                    <Button
                                        className="h-10 flex-1 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                                        onClick={() => payInvoice(detailTarget)}
                                    >
                                        <ExternalLink className="mr-1.5 size-4" />
                                        Bayar Midtrans
                                    </Button>
                                </DrawerFooter>
                            )}
                        </div>
                    )}
                </DrawerContent>
            </Drawer>

            {/* Create Invoice Drawer */}
            <Drawer open={createOpen} onOpenChange={setCreateOpen}>
                <DrawerContent>
                    <DrawerHeader className="text-left">
                        <DrawerTitle>Buat Tagihan Langganan AI</DrawerTitle>
                    </DrawerHeader>
                    <form onSubmit={submitCreate} className="space-y-3.5 px-4 pb-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs">Pilih Paket AI</Label>
                            <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
                                <SelectTrigger className="h-10 rounded-xl">
                                    <SelectValue placeholder="Pilih paket" />
                                </SelectTrigger>
                                <SelectContent>
                                    {plans.map((p) => (
                                        <SelectItem key={p.id} value={String(p.id)}>
                                            {p.name} — {formatRupiah(p.price)} / {p.duration_days} hari
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {selectedPlan && (
                            <div className="flex items-start gap-2.5 rounded-xl border bg-primary/10 p-3 text-xs">
                                <Crown className="mt-0.5 size-4 shrink-0 text-primary" />
                                <div className="space-y-0.5">
                                    <p className="font-semibold text-primary">
                                        {selectedPlan.name} (
                                        {selectedPlan.ai_quota < 0
                                            ? 'Kuota AI Unlimited'
                                            : `${selectedPlan.ai_quota} scan AI / bulan`}
                                        )
                                    </p>
                                    {selectedPlan.description && (
                                        <p className="text-muted-foreground">
                                            {selectedPlan.description}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label className="text-xs">Catatan (Opsional)</Label>
                            <Textarea
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="Misal: Perpanjangan paket bulan depan"
                                rows={2}
                                className="rounded-xl"
                            />
                        </div>

                        <DrawerFooter className="px-0">
                            <Button
                                type="submit"
                                className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                Buat Invoice & Kirim Notifikasi
                            </Button>
                        </DrawerFooter>
                    </form>
                </DrawerContent>
            </Drawer>

            {/* Cancel Confirmation */}
            <AlertDialog
                open={cancelTarget !== null}
                onOpenChange={(next) => !next && setCancelTarget(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Batalkan tagihan?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Tagihan {cancelTarget?.invoice_number} senilai{' '}
                            {cancelTarget ? formatRupiah(cancelTarget.amount) : ''} akan dibatalkan.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Tidak</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => {
                                if (!cancelTarget) return;
                                router.post(
                                    `/tenant/invoices/${cancelTarget.id}/cancel`,
                                    {},
                                    { onSuccess: () => setCancelTarget(null) },
                                );
                            }}
                        >
                            Batalkan Tagihan
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
