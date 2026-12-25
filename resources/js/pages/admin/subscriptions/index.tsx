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
    FileText,
    Plus,
    Printer,
    RotateCcw,
    ScanLine,
    Search,
    Store,
    Truck,
    Wallet,
    XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { PeriodFilterButton } from '@/components/tenant/period-filter-button';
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
import { Combobox } from '@/components/combobox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, formatDateTime, formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type SubRow = {
    id: number;
    tenant_id: number | null;
    supplier_profile_id: number | null;
    account_type: 'tenant' | 'supplier';
    account_name: string;
    account_href: string | null;
    plan_id: number;
    plan_name: string;
    plan_price: number;
    duration_days: number;
    status: string;
    amount_paid: number;
    starts_at: string | null;
    ends_at: string | null;
    days_remaining: number | null;
    ai_quota_limit: number;
    ai_quota_used: number;
    payment_proof_url: string | null;
    payment_note: string | null;
    admin_note: string | null;
    approver_name: string | null;
    approved_at: string | null;
    created_at: string;
    latest_invoice: {
        id: number;
        invoice_number: string;
        status: string;
        payment_method: string | null;
    } | null;
};

type PaginationMeta = {
    data: SubRow[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
};

type Summary = {
    total: number;
    active: number;
    pending: number;
    expiring_soon: number;
    ended: number;
    mrr_active: number;
    revenue_period: number;
    tenant_active: number;
    supplier_active: number;
};

type Props = {
    subscriptions: PaginationMeta;
    summary: Summary;
    filters: {
        period: string;
        from: string;
        to: string;
        status: string;
        account_type: string;
        plan_id: string;
        search: string;
    };
    tenants: Array<{ id: number; name: string }>;
    plans: Array<{
        id: number;
        name: string;
        price: number;
        duration_days: number;
        ai_quota: number;
    }>;
};

const statusMeta: Record<
    string,
    { label: string; className: string; icon: typeof CheckCircle2 }
> = {
    active: {
        label: 'Aktif',
        className: 'border-primary/30 bg-primary/10 text-primary',
        icon: CheckCircle2,
    },
    pending: {
        label: 'Menunggu Midtrans',
        className: 'border-primary/25 bg-primary/5 text-primary',
        icon: Clock,
    },
    expired: {
        label: 'Berakhir',
        className: 'border-border bg-muted/60 text-muted-foreground',
        icon: Clock,
    },
    rejected: {
        label: 'Ditolak',
        className: 'border-destructive/30 bg-destructive/10 text-destructive',
        icon: XCircle,
    },
    cancelled: {
        label: 'Dibatalkan',
        className: 'border-border bg-muted/60 text-muted-foreground',
        icon: Ban,
    },
};

export default function AdminSubscriptionsIndex({
    subscriptions,
    summary,
    filters,
    tenants,
    plans,
}: Props) {
    const [searchInput, setSearchInput] = useState(filters.search ?? '');
    const [detailTarget, setDetailTarget] = useState<SubRow | null>(null);
    const [revokeTarget, setRevokeTarget] = useState<SubRow | null>(null);
    const [assignOpen, setAssignOpen] = useState(false);
    const [assignTenantId, setAssignTenantId] = useState('');
    const [assignPlanId, setAssignPlanId] = useState('');
    const [assignNote, setAssignNote] = useState('');

    const tenantOptions = useMemo(
        () => tenants.map((t) => ({ value: String(t.id), label: t.name })),
        [tenants],
    );

    const activeTotal = summary.tenant_active + summary.supplier_active;
    const tenantShare =
        activeTotal > 0 ? Math.round((summary.tenant_active / activeTotal) * 100) : 0;
    const supplierShare = activeTotal > 0 ? 100 - tenantShare : 0;

    const applyFilters = (patch: Partial<Props['filters']>) => {
        const next = {
            period: filters.period || 'all',
            from: filters.from || '',
            to: filters.to || '',
            status: filters.status || '',
            account_type: filters.account_type || '',
            plan_id: filters.plan_id || '',
            search: filters.search || '',
            ...patch,
        };

        router.get(
            '/admin/subscriptions',
            {
                period: next.period !== 'all' ? next.period : undefined,
                from: next.period === 'custom' && next.from ? next.from : undefined,
                to: next.period === 'custom' && next.to ? next.to : undefined,
                status: next.status && next.status !== 'all' ? next.status : undefined,
                account_type:
                    next.account_type && next.account_type !== 'all'
                        ? next.account_type
                        : undefined,
                plan_id: next.plan_id && next.plan_id !== 'all' ? next.plan_id : undefined,
                search: next.search || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const hasActiveFilters = Boolean(
        (filters.period && filters.period !== 'all') ||
            filters.status ||
            filters.account_type ||
            filters.plan_id ||
            filters.search,
    );

    const resetFilters = () => {
        setSearchInput('');
        router.get('/admin/subscriptions', {}, { preserveState: true, replace: true });
    };

    const selectedAssignPlan = plans.find((p) => String(p.id) === assignPlanId);

    const columns: ColumnDef<SubRow>[] = [
        {
            id: 'account',
            header: 'Akun & Tipe',
            cell: ({ row }) => {
                const sub = row.original;
                const isSupplier = sub.account_type === 'supplier';
                return (
                    <div className="min-w-[170px] space-y-1">
                        {sub.account_href ? (
                            <Link
                                href={sub.account_href}
                                className="inline-flex items-center gap-1 text-xs font-semibold hover:text-primary hover:underline"
                            >
                                <span>{sub.account_name}</span>
                                <ArrowUpRight className="size-3 opacity-60" />
                            </Link>
                        ) : (
                            <span className="text-xs font-semibold">{sub.account_name}</span>
                        )}
                        <div className="flex items-center gap-1.5">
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
                            <span className="text-[10px] text-muted-foreground tabular-nums">
                                #{sub.id}
                            </span>
                        </div>
                    </div>
                );
            },
        },
        {
            id: 'plan',
            header: 'Paket & Kuota AI',
            cell: ({ row }) => {
                const sub = row.original;
                const isUnlimited = sub.ai_quota_limit === -1;
                const pct =
                    !isUnlimited && sub.ai_quota_limit > 0
                        ? Math.min(100, Math.round((sub.ai_quota_used / sub.ai_quota_limit) * 100))
                        : 0;

                return (
                    <div className="min-w-[155px] space-y-1.5">
                        <div className="flex items-center gap-1.5">
                            <Crown className="size-3 shrink-0 text-primary" />
                            <span className="text-xs font-semibold">{sub.plan_name}</span>
                        </div>
                        {isUnlimited ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-primary">
                                <ScanLine className="size-3" />
                                Unlimited ({formatNumber(sub.ai_quota_used)} terpakai)
                            </span>
                        ) : (
                            <div className="space-y-1">
                                <div className="flex items-center justify-between text-[10px] text-muted-foreground tabular-nums">
                                    <span>
                                        {formatNumber(sub.ai_quota_used)} /{' '}
                                        {formatNumber(sub.ai_quota_limit)} scan
                                    </span>
                                    <span>{pct}%</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full rounded-full bg-primary transition-all"
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'billing',
            header: 'Nominal & Invoice',
            cell: ({ row }) => {
                const sub = row.original;
                return (
                    <div className="min-w-[130px] space-y-0.5 tabular-nums">
                        <p className="text-xs font-bold">
                            {sub.amount_paid === 0 ? 'Gratis' : formatRupiah(sub.amount_paid)}
                        </p>
                        {sub.latest_invoice ? (
                            <p className="font-mono text-[10px] text-muted-foreground">
                                {sub.latest_invoice.invoice_number}
                                {sub.latest_invoice.payment_method
                                    ? ` · ${sub.latest_invoice.payment_method.toUpperCase()}`
                                    : ''}
                            </p>
                        ) : (
                            <p className="text-[10px] text-muted-foreground">
                                {sub.payment_note ? 'Catatan tersedia' : 'Tanpa invoice'}
                            </p>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'period',
            header: 'Periode & Sisa',
            cell: ({ row }) => {
                const sub = row.original;
                const expiringSoon =
                    sub.status === 'active' &&
                    sub.days_remaining !== null &&
                    sub.days_remaining >= 0 &&
                    sub.days_remaining <= 7;

                return (
                    <div className="min-w-[155px] space-y-1 text-xs tabular-nums">
                        {sub.starts_at ? (
                            <p className="text-muted-foreground">
                                {formatDate(sub.starts_at)} –{' '}
                                {sub.ends_at ? formatDate(sub.ends_at) : 'Selamanya'}
                            </p>
                        ) : (
                            <p className="text-muted-foreground">Belum aktif</p>
                        )}
                        {sub.status === 'active' && sub.days_remaining !== null && (
                            <Badge
                                variant="outline"
                                className={cn(
                                    'h-5 gap-1 rounded-md px-1.5 text-[10px] font-medium',
                                    expiringSoon
                                        ? 'border-destructive/30 bg-destructive/10 text-destructive'
                                        : 'border-border bg-muted/40 text-muted-foreground',
                                )}
                            >
                                {expiringSoon && <AlertTriangle className="size-2.5" />}
                                {sub.days_remaining < 0
                                    ? 'Lewat jatuh tempo'
                                    : sub.days_remaining === 0
                                      ? 'Berakhir hari ini'
                                      : `Sisa ${sub.days_remaining} hari`}
                            </Badge>
                        )}
                    </div>
                );
            },
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => {
                const st = row.original.status;
                const meta = statusMeta[st] ?? {
                    label: st,
                    className: 'border-border bg-muted/60 text-muted-foreground',
                    icon: Clock,
                };
                const Icon = meta.icon;
                return (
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
                );
            },
        },
        {
            id: 'actions',
            header: 'Aksi',
            enableHiding: false,
            cell: ({ row }) => {
                const sub = row.original;
                return (
                    <div className="flex items-center gap-1.5">
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 rounded-lg px-2.5 text-[11px] font-medium"
                            onClick={() => setDetailTarget(sub)}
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
                                href={`/admin/subscriptions/${sub.id}/receipt`}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <Printer className="size-3" />
                                Struk
                            </a>
                        </Button>
                        {sub.status === 'active' && (
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 rounded-lg border-destructive/30 bg-destructive/10 px-2.5 text-[11px] font-medium text-destructive hover:bg-destructive/15 hover:text-destructive"
                                onClick={() => setRevokeTarget(sub)}
                            >
                                Cabut
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

    const kpiCards = [
        {
            label: 'Total Langganan',
            value: formatNumber(summary.total),
            sub: `${formatNumber(summary.ended)} berakhir / batal`,
            icon: CreditCard,
            active: !filters.status || filters.status === 'all',
            onClick: () => applyFilters({ status: '' }),
        },
        {
            label: 'Langganan Aktif',
            value: formatNumber(summary.active),
            sub: `${summary.tenant_active} tenant · ${summary.supplier_active} supplier`,
            icon: CheckCircle2,
            active: filters.status === 'active',
            onClick: () => applyFilters({ status: 'active' }),
        },
        {
            label: 'Menunggu Midtrans',
            value: formatNumber(summary.pending),
            sub: 'Otomatis aktif saat lunas',
            icon: Clock,
            active: filters.status === 'pending',
            onClick: () => applyFilters({ status: 'pending' }),
        },
        {
            label: 'Berakhir ≤ 7 Hari',
            value: formatNumber(summary.expiring_soon),
            sub: 'Perlu pantau perpanjangan',
            icon: AlertTriangle,
            active: filters.status === 'expiring_soon',
            onClick: () => applyFilters({ status: 'expiring_soon' }),
            highlight: summary.expiring_soon > 0,
        },
    ];

    return (
        <>
            <Head title="Subscription & Pembayaran" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={CreditCard}
                    title="Subscription & Pembayaran"
                    description="Pantau langganan tenant & supplier, verifikasi otomatis Midtrans, kuota AI, serta aktivasi manual."
                    action={
                        <div className="flex flex-wrap items-center gap-2">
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
                            <Button
                                onClick={() => setAssignOpen(true)}
                                size="sm"
                                className="h-9 gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                <Plus className="size-4" />
                                Aktivasi Manual
                            </Button>
                        </div>
                    }
                />

                {/* 5-Column KPI Strip */}
                <div className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card sm:grid-cols-3 lg:grid-cols-5">
                    {kpiCards.map((card, idx) => {
                        const Icon = card.icon;
                        return (
                            <button
                                key={card.label}
                                type="button"
                                onClick={card.onClick}
                                className={cn(
                                    'flex flex-col items-start gap-1 border-b border-r px-4 py-3 text-left transition-colors hover:bg-muted/40 lg:border-b-0',
                                    card.active && 'bg-primary/5 ring-1 ring-inset ring-primary/30',
                                    idx === 4 && 'border-r-0',
                                )}
                            >
                                <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                                    <Icon
                                        className={cn(
                                            'size-3.5',
                                            card.highlight ? 'text-destructive' : 'text-primary',
                                        )}
                                    />
                                    {card.label}
                                </span>
                                <span
                                    className={cn(
                                        'text-xl font-bold tabular-nums',
                                        card.highlight && 'text-destructive',
                                    )}
                                >
                                    {card.value}
                                </span>
                                <span className="text-[10px] text-muted-foreground">{card.sub}</span>
                            </button>
                        );
                    })}

                    <div className="col-span-2 flex flex-col justify-center gap-1 bg-primary/5 px-4 py-3 sm:col-span-1">
                        <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                            <Wallet className="size-3.5 text-primary" />
                            MRR Aktif
                        </span>
                        <span className="text-xl font-bold text-primary tabular-nums">
                            {formatRupiah(summary.mrr_active)}
                        </span>
                        <span className="text-[10px] text-muted-foreground tabular-nums">
                            Masuk periode: {formatRupiah(summary.revenue_period)}
                        </span>
                    </div>
                </div>

                {/* Ecosystem Split Strip */}
                <div className="flex flex-col gap-3 rounded-xl border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                        <span className="font-semibold">Distribusi Langganan Aktif:</span>
                        <span className="inline-flex items-center gap-1.5">
                            <Store className="size-3.5 text-primary" />
                            <span className="font-semibold tabular-nums">
                                {summary.tenant_active}
                            </span>
                            <span className="text-muted-foreground">Tenant ({tenantShare}%)</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Truck className="size-3.5 text-foreground" />
                            <span className="font-semibold tabular-nums">
                                {summary.supplier_active}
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
                    {/* Filter Bar */}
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
                                placeholder="Cari tenant, supplier, atau paket..."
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
                                value={filters.plan_id || 'all'}
                                onValueChange={(value) =>
                                    applyFilters({ plan_id: value === 'all' ? '' : value })
                                }
                            >
                                <SelectTrigger className="h-9 w-40 rounded-lg text-xs">
                                    <SelectValue placeholder="Semua Paket" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Paket</SelectItem>
                                    {plans.map((plan) => (
                                        <SelectItem key={plan.id} value={String(plan.id)}>
                                            {plan.name}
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
                                <SelectTrigger className="h-9 w-44 rounded-lg text-xs">
                                    <SelectValue placeholder="Filter status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Status</SelectItem>
                                    <SelectItem value="active">Aktif</SelectItem>
                                    <SelectItem value="pending">Menunggu Midtrans</SelectItem>
                                    <SelectItem value="expiring_soon">Berakhir ≤ 7 Hari</SelectItem>
                                    <SelectItem value="expired">Berakhir</SelectItem>
                                    <SelectItem value="rejected">Ditolak</SelectItem>
                                    <SelectItem value="cancelled">Dibatalkan</SelectItem>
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

                    {subscriptions.data.length > 0 ? (
                        <div className="p-3">
                            <DataTable
                                columns={columns}
                                data={subscriptions.data}
                                pageSize={15}
                                hidePagination
                                hideToolbar
                            />
                        </div>
                    ) : (
                        <TenantEmptyState
                            icon={CreditCard}
                            title="Tidak ada data langganan"
                            description="Tidak ditemukan langganan yang sesuai dengan filter atau pencarian saat ini."
                        />
                    )}

                    {/* Server Pagination Footer */}
                    {subscriptions.total > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
                            <span className="tabular-nums">
                                Menampilkan {subscriptions.from ?? 0}–{subscriptions.to ?? 0} dari{' '}
                                {formatNumber(subscriptions.total)} langganan
                            </span>
                            <div className="flex items-center gap-1.5">
                                <span className="mr-1 tabular-nums">
                                    Halaman {subscriptions.current_page} /{' '}
                                    {subscriptions.last_page}
                                </span>
                                <Button
                                    size="icon"
                                    variant="outline"
                                    className="size-8 rounded-lg"
                                    disabled={!subscriptions.prev_page_url}
                                    onClick={() =>
                                        subscriptions.prev_page_url &&
                                        router.get(
                                            subscriptions.prev_page_url,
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
                                    disabled={!subscriptions.next_page_url}
                                    onClick={() =>
                                        subscriptions.next_page_url &&
                                        router.get(
                                            subscriptions.next_page_url,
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
                        <DialogTitle className="flex items-center gap-2">
                            <CreditCard className="size-4 text-primary" />
                            Detail Langganan #{detailTarget?.id}
                        </DialogTitle>
                        <DialogDescription>
                            Informasi lengkap paket, kuota AI, invoice, dan riwayat aktivasi.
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
                                    <p className="text-[10px] text-muted-foreground tabular-nums">
                                        Harga normal {formatRupiah(detailTarget.plan_price)} /{' '}
                                        {detailTarget.duration_days} hari
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Nominal Dibayar</p>
                                    <p className="mt-0.5 font-bold text-primary tabular-nums">
                                        {detailTarget.amount_paid === 0
                                            ? 'Gratis'
                                            : formatRupiah(detailTarget.amount_paid)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Kuota AI</p>
                                    <p className="mt-0.5 font-semibold tabular-nums">
                                        {detailTarget.ai_quota_limit === -1
                                            ? `Unlimited (${formatNumber(detailTarget.ai_quota_used)} terpakai)`
                                            : `${formatNumber(detailTarget.ai_quota_used)} / ${formatNumber(detailTarget.ai_quota_limit)} scan`}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-2 rounded-xl border p-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Dibuat Pada</span>
                                    <span className="font-medium tabular-nums">
                                        {formatDateTime(detailTarget.created_at)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Periode Aktif</span>
                                    <span className="font-medium tabular-nums">
                                        {detailTarget.starts_at
                                            ? `${formatDate(detailTarget.starts_at)} – ${detailTarget.ends_at ? formatDate(detailTarget.ends_at) : '-'}`
                                            : '-'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-muted-foreground">Diaktifkan Oleh</span>
                                    <span className="font-medium">
                                        {detailTarget.approver_name ?? 'Sistem / Midtrans'}
                                        {detailTarget.approved_at
                                            ? ` (${formatDate(detailTarget.approved_at)})`
                                            : ''}
                                    </span>
                                </div>
                                {detailTarget.latest_invoice && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground">Invoice</span>
                                        <span className="inline-flex items-center gap-1 font-mono font-semibold">
                                            <FileText className="size-3 text-primary" />
                                            {detailTarget.latest_invoice.invoice_number}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {(detailTarget.payment_note ||
                                detailTarget.admin_note ||
                                detailTarget.payment_proof_url) && (
                                <div className="space-y-2 rounded-xl border p-3">
                                    {detailTarget.payment_note && (
                                        <div>
                                            <p className="text-muted-foreground">Catatan Pembayaran</p>
                                            <p className="mt-0.5 font-medium">
                                                {detailTarget.payment_note}
                                            </p>
                                        </div>
                                    )}
                                    {detailTarget.admin_note && (
                                        <div>
                                            <p className="text-muted-foreground">Catatan Admin</p>
                                            <p className="mt-0.5 font-medium">
                                                {detailTarget.admin_note}
                                            </p>
                                        </div>
                                    )}
                                    {detailTarget.payment_proof_url && (
                                        <a
                                            href={detailTarget.payment_proof_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 font-semibold text-primary underline"
                                        >
                                            Lihat Bukti Bayar
                                            <ArrowUpRight className="size-3" />
                                        </a>
                                    )}
                                </div>
                            )}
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
                                <Button asChild size="sm" variant="outline" className="gap-1.5 rounded-xl">
                                    <a
                                        href={`/admin/subscriptions/${detailTarget.id}/receipt`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Printer className="size-3.5" />
                                        Cetak Struk PDF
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

            {/* Revoke Confirmation */}
            <AlertDialog
                open={revokeTarget !== null}
                onOpenChange={(open) => !open && setRevokeTarget(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cabut Langganan Aktif?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Langganan <strong>{revokeTarget?.plan_name}</strong> milik{' '}
                            <strong>{revokeTarget?.account_name}</strong> akan segera dibatalkan dan
                            akses AI Vision akan mengikuti paket gratis.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-xl">Batal</AlertDialogCancel>
                        <AlertDialogAction
                            className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => {
                                if (!revokeTarget) return;
                                router.post(
                                    `/admin/subscriptions/${revokeTarget.id}/revoke`,
                                    {},
                                    { onSuccess: () => setRevokeTarget(null) },
                                );
                            }}
                        >
                            Ya, Cabut Langganan
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Manual Assignment Dialog */}
            <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Aktivasi Manual Paket Tenant</DialogTitle>
                        <DialogDescription>
                            Aktifkan paket langganan untuk toko tertentu tanpa pembayaran Midtrans.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <Label>Pilih Tenant</Label>
                            <Combobox
                                options={tenantOptions}
                                value={assignTenantId}
                                onValueChange={setAssignTenantId}
                                placeholder="Cari dan pilih toko..."
                                searchPlaceholder="Ketik nama toko..."
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Pilih Paket</Label>
                            <Select value={assignPlanId} onValueChange={setAssignPlanId}>
                                <SelectTrigger className="rounded-lg">
                                    <SelectValue placeholder="Pilih paket..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {plans.map((p) => (
                                        <SelectItem key={p.id} value={String(p.id)}>
                                            {p.name} ({formatRupiah(p.price)})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {selectedAssignPlan && (
                                <p className="text-[11px] text-muted-foreground">
                                    Durasi {selectedAssignPlan.duration_days} hari · Kuota AI:{' '}
                                    {selectedAssignPlan.ai_quota === -1
                                        ? 'Unlimited'
                                        : `${formatNumber(selectedAssignPlan.ai_quota)} scan`}
                                </p>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <Label>Catatan Admin (Opsional)</Label>
                            <Textarea
                                value={assignNote}
                                onChange={(e) => setAssignNote(e.target.value)}
                                placeholder="Aktivasi manual / bonus promo..."
                                rows={2}
                                className="rounded-lg"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            className="rounded-xl"
                            onClick={() => setAssignOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            className="rounded-xl"
                            disabled={!assignTenantId || !assignPlanId}
                            onClick={() =>
                                router.post(
                                    '/admin/subscriptions/assign',
                                    {
                                        tenant_id: assignTenantId,
                                        plan_id: assignPlanId,
                                        admin_note: assignNote,
                                    },
                                    {
                                        onSuccess: () => {
                                            setAssignOpen(false);
                                            setAssignTenantId('');
                                            setAssignPlanId('');
                                            setAssignNote('');
                                        },
                                    },
                                )
                            }
                        >
                            Aktifkan Sekarang
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
