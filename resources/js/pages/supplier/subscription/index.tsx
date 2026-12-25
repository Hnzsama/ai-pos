import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Check,
    Clock,
    CreditCard,
    Crown,
    ExternalLink,
    Infinity as InfinityIcon,
    Loader2,
    Printer,
    QrCode,
    Rocket,
    Zap,
} from 'lucide-react';
import { useState } from 'react';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui/drawer';
import { Separator } from '@/components/ui/separator';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDate, formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SubscriptionSummary } from '@/types/auth';

type PlanRow = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    price: number;
    duration_days: number;
    ai_quota: number;
    features: string[] | null;
};

type PaymentMethodRow = {
    id: number;
    code: string;
    name: string;
    group: string;
    fee_type: 'fixed' | 'percent';
    fee_value: number;
};

type PendingInvoice = {
    id: number;
    invoice_number: string;
    plan_name: string;
    payment_method_code: string | null;
    subtotal_amount: number;
    admin_fee: number;
    amount: number;
    va_number: string | null;
    bill_key: string | null;
    biller_code: string | null;
    qr_url: string | null;
    midtrans_status: string | null;
    payment_expires_at: string | null;
};

type HistoryRow = {
    id: number;
    plan_name: string;
    status: string;
    amount_paid: number;
    starts_at: string | null;
    ends_at: string | null;
    ai_quota_limit: number;
    ai_quota_used: number;
    created_at: string | null;
    invoice_id: number | null;
    invoice_number: string | null;
    invoice_status: string | null;
    payment_method_name: string | null;
    subtotal_amount: number;
    admin_fee: number;
    paid_at: string | null;
};

type Props = {
    plans: PlanRow[];
    paymentMethods: PaymentMethodRow[];
    pendingInvoice: PendingInvoice | null;
    history: HistoryRow[];
    currentPlanId: number | null;
    currentPlanPrice: number;
    hasPendingSubscription: boolean;
};

const statusMeta: Record<string, { label: string; className: string }> = {
    active: { label: 'Aktif', className: 'bg-primary/15 text-primary' },
    pending: { label: 'Menunggu', className: 'bg-primary/10 text-primary border border-primary/25' },
    expired: { label: 'Berakhir', className: 'bg-muted text-muted-foreground' },
    rejected: { label: 'Ditolak', className: 'bg-destructive/15 text-destructive' },
    cancelled: { label: 'Batal', className: 'bg-muted text-muted-foreground' },
};

function calcFee(subtotal: number, method: PaymentMethodRow | undefined): number {
    if (!method) return 0;
    if (method.fee_type === 'percent') {
        return Math.ceil((subtotal * method.fee_value) / 100);
    }
    return Math.round(method.fee_value);
}

export default function SupplierSubscriptionIndex({
    plans,
    paymentMethods,
    pendingInvoice,
    history,
    currentPlanId,
    currentPlanPrice,
    hasPendingSubscription,
}: Props) {
    const page = usePage<{ subscription: SubscriptionSummary | null }>();
    const subscription = page.props.subscription;

    const [selectedPlan, setSelectedPlan] = useState<PlanRow | null>(null);
    const [selectedMethodCode, setSelectedMethodCode] = useState<string>(
        paymentMethods[0]?.code ?? 'qris',
    );
    const [submitting, setSubmitting] = useState(false);

    const activeMethod = paymentMethods.find((m) => m.code === selectedMethodCode);
    const selectedFee = selectedPlan ? calcFee(selectedPlan.price, activeMethod) : 0;

    const submitPayment = () => {
        if (!selectedPlan) return;
        setSubmitting(true);
        router.post(
            '/supplier/subscription',
            {
                plan_id: selectedPlan.id,
                payment_method_code: selectedPlan.price === 0 ? null : selectedMethodCode,
            },
            {
                onSuccess: () => setSelectedPlan(null),
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const quotaPct =
        subscription && !subscription.is_unlimited_ai && subscription.ai_quota_limit > 0
            ? Math.min(100, Math.round((subscription.ai_quota_used / subscription.ai_quota_limit) * 100))
            : 0;

    return (
        <>
            <Head title="Langganan AI" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={Crown}
                    title="Langganan AI Supplier"
                    description="Aktifkan paket AI secara otomatis lewat Midtrans QRIS atau Virtual Account — tanpa menunggu konfirmasi manual."
                />

                {/* Slim Pending Payment Banner → Dedicated Payment Page */}
                {pendingInvoice && (
                    <div className="flex flex-col gap-3 rounded-xl border border-primary/40 bg-primary/10 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-2.5">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary">
                                <Clock className="size-4" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-bold">
                                    Ada tagihan menunggu pembayaran · {pendingInvoice.plan_name}
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                                    <span className="font-mono">{pendingInvoice.invoice_number}</span>
                                    {' · '}
                                    Total <strong className="text-foreground">{formatRupiah(pendingInvoice.amount)}</strong>
                                </p>
                            </div>
                        </div>
                        <Button asChild size="sm" className="h-9 shrink-0 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
                            <Link href={`/supplier/subscription/invoices/${pendingInvoice.id}`}>
                                Lanjutkan Pembayaran
                            </Link>
                        </Button>
                    </div>
                )}

                {/* Active Plan Hero Summary */}
                <Card className="gap-0 overflow-hidden rounded-2xl border-primary/30 bg-primary/[0.05] py-0 shadow-none">
                    <div className="h-1 bg-primary" />
                    <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                        <div className="flex items-start gap-3">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                                <Crown className="size-5.5" />
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-base font-bold tracking-tight">
                                        {subscription?.plan_name ?? 'Tanpa Paket'}
                                    </span>
                                    <Badge
                                        variant="secondary"
                                        className={cn(
                                            'h-5 rounded-full px-2 text-[10px] font-semibold',
                                            subscription?.id
                                                ? 'bg-primary/15 text-primary'
                                                : 'text-muted-foreground',
                                        )}
                                    >
                                        {subscription?.id ? 'Aktif' : 'Belum Berlangganan'}
                                    </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {subscription?.is_unlimited_ai
                                        ? 'Scan kamera AI tanpa batas untuk barang masuk & keluar gudang.'
                                        : subscription?.ai_quota_limit
                                          ? `Sisa ${formatNumber(subscription.ai_quota_remaining ?? 0)} dari ${formatNumber(subscription.ai_quota_limit)} scan AI bulan ini.`
                                          : 'Input stok manual tetap gratis. Aktifkan paket AI untuk scan kamera otomatis.'}
                                </p>
                                {subscription?.ends_at && (
                                    <p className="text-[11px] font-medium text-muted-foreground">
                                        Berlaku hingga {formatDate(subscription.ends_at)}
                                    </p>
                                )}
                            </div>
                        </div>

                        {subscription?.is_unlimited_ai ? (
                            <Badge className="h-8 gap-1.5 self-start rounded-xl bg-primary/15 px-3 text-xs font-semibold text-primary sm:self-center">
                                <InfinityIcon className="size-4" />
                                Kuota Unlimited
                            </Badge>
                        ) : subscription && subscription.ai_quota_limit > 0 ? (
                            <div className="w-full space-y-1.5 rounded-xl border bg-background/80 p-3 sm:w-56">
                                <div className="flex items-center justify-between text-[11px] tabular-nums">
                                    <span className="text-muted-foreground">Terpakai</span>
                                    <span className="font-bold">
                                        {formatNumber(subscription.ai_quota_used)} /{' '}
                                        {formatNumber(subscription.ai_quota_limit)}
                                    </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full rounded-full bg-primary transition-all"
                                        style={{ width: `${quotaPct}%` }}
                                    />
                                </div>
                            </div>
                        ) : null}
                    </CardContent>
                </Card>

                {/* Plans Grid */}
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                    {plans.map((plan) => {
                        const isCurrent = currentPlanId === plan.id;
                        const isLowerOrEqual =
                            currentPlanId !== null && plan.price <= currentPlanPrice && !isCurrent;
                        const isPopular = plan.ai_quota > 0 && !isCurrent;
                        const disabled = isCurrent || isLowerOrEqual || hasPendingSubscription;

                        return (
                            <Card
                                key={plan.id}
                                className={cn(
                                    'relative flex flex-col gap-0 overflow-hidden rounded-2xl py-0 shadow-none transition-colors',
                                    isCurrent
                                        ? 'border-primary ring-1 ring-primary/30'
                                        : isPopular
                                          ? 'border-primary/50 hover:border-primary'
                                          : 'hover:border-foreground/20',
                                )}
                            >
                                {(isCurrent || isPopular) && <div className="h-1 bg-primary" />}

                                <CardHeader className="space-y-2 p-5 pb-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <CardTitle className="flex items-center gap-1.5 text-base font-bold">
                                            {plan.ai_quota === -1 ? (
                                                <Crown className="size-4 text-primary" />
                                            ) : plan.ai_quota > 0 ? (
                                                <Rocket className="size-4 text-primary" />
                                            ) : (
                                                <Zap className="size-4 text-muted-foreground" />
                                            )}
                                            {plan.name}
                                        </CardTitle>
                                        {isCurrent ? (
                                            <Badge className="rounded-full bg-primary px-2.5 text-[10px] font-semibold text-primary-foreground">
                                                Aktif
                                            </Badge>
                                        ) : isPopular ? (
                                            <Badge
                                                variant="secondary"
                                                className="rounded-full bg-primary/15 px-2.5 text-[10px] font-semibold text-primary"
                                            >
                                                Populer
                                            </Badge>
                                        ) : null}
                                    </div>
                                    <CardDescription className="text-xs leading-relaxed">
                                        {plan.description || 'Paket langganan supplier Inventrack.'}
                                    </CardDescription>
                                </CardHeader>

                                <CardContent className="flex-1 space-y-4 px-5 pb-4">
                                    <div>
                                        <p className="text-2xl font-bold tracking-tight text-primary tabular-nums sm:text-3xl">
                                            {plan.price === 0 ? 'Gratis' : formatRupiah(plan.price)}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                                            per {plan.duration_days} hari
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between rounded-xl border bg-muted/30 px-3 py-2 text-xs">
                                        <span className="text-muted-foreground">Kuota Scan AI</span>
                                        <span className="font-bold text-foreground">
                                            {plan.ai_quota === -1
                                                ? 'Unlimited'
                                                : plan.ai_quota === 0
                                                  ? 'Tidak termasuk'
                                                  : `${formatNumber(plan.ai_quota)} scan`}
                                        </span>
                                    </div>

                                    <Separator />

                                    {Array.isArray(plan.features) && plan.features.length > 0 && (
                                        <ul className="space-y-2 text-xs text-muted-foreground">
                                            {plan.features.map((feat, idx) => (
                                                <li key={idx} className="flex items-start gap-2">
                                                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                                                        <Check className="size-2.5" strokeWidth={3} />
                                                    </span>
                                                    <span className="leading-snug text-foreground/90">
                                                        {feat}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>

                                <CardFooter className="p-5 pt-2">
                                    <Button
                                        type="button"
                                        disabled={disabled}
                                        onClick={() => setSelectedPlan(plan)}
                                        variant={disabled ? 'outline' : 'default'}
                                        className={cn(
                                            'h-10 w-full rounded-xl text-xs font-semibold',
                                            !disabled &&
                                                'bg-primary text-primary-foreground hover:bg-primary/90',
                                        )}
                                    >
                                        {isCurrent
                                            ? 'Paket Aktif Saat Ini'
                                            : hasPendingSubscription
                                              ? 'Selesaikan Tagihan Aktif'
                                              : isLowerOrEqual
                                                ? 'Paket Lebih Rendah'
                                                : plan.price === 0
                                                  ? 'Aktifkan Gratis'
                                                  : `Pilih ${plan.name}`}
                                    </Button>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>

                {/* History */}
                <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-none">
                    <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                        <CardTitle className="text-sm font-semibold">Riwayat Langganan</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        {history.length === 0 ? (
                            <div className="p-4">
                                <TenantEmptyState
                                    icon={Crown}
                                    title="Belum ada riwayat langganan"
                                    description="Pilih salah satu paket di atas untuk mulai mengaktifkan AI gudang supplier."
                                />
                            </div>
                        ) : (
                            <>
                                <div className="hidden md:block">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="px-4 text-xs">Paket & Invoice</TableHead>
                                                <TableHead className="text-xs">Metode</TableHead>
                                                <TableHead className="text-xs">Tanggal / Berlaku s/d</TableHead>
                                                <TableHead className="text-xs">Kuota AI</TableHead>
                                                <TableHead className="text-right text-xs">Nominal</TableHead>
                                                <TableHead className="text-right text-xs">Status</TableHead>
                                                <TableHead className="px-4 text-right text-xs">Aksi</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {history.map((row) => {
                                                const meta = statusMeta[row.status] ?? {
                                                    label: row.status,
                                                    className: 'bg-muted text-muted-foreground',
                                                };
                                                const isPaidInv = row.invoice_id !== null && row.invoice_status === 'paid';
                                                const isPendingInv = row.invoice_id !== null && row.invoice_status === 'pending';

                                                return (
                                                    <TableRow key={row.id}>
                                                        <TableCell className="px-4">
                                                            <p className="text-xs font-semibold">{row.plan_name}</p>
                                                            {row.invoice_number && (
                                                                <p className="font-mono text-[10px] text-muted-foreground">
                                                                    {row.invoice_number}
                                                                </p>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-xs text-muted-foreground">
                                                            {row.payment_method_name ?? (row.amount_paid === 0 ? 'Gratis' : '-')}
                                                        </TableCell>
                                                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                                                            <p>{row.created_at ? formatDate(row.created_at) : '-'}</p>
                                                            {row.ends_at && (
                                                                <p className="text-[10px]">
                                                                    s/d {formatDate(row.ends_at)}
                                                                </p>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-xs tabular-nums">
                                                            {row.ai_quota_limit === -1
                                                                ? 'Unlimited'
                                                                : row.ai_quota_limit === 0
                                                                  ? '-'
                                                                  : `${formatNumber(row.ai_quota_used)} / ${formatNumber(row.ai_quota_limit)}`}
                                                        </TableCell>
                                                        <TableCell className="text-right tabular-nums">
                                                            <p className="text-xs font-bold">
                                                                {row.amount_paid === 0
                                                                    ? 'Gratis'
                                                                    : formatRupiah(row.amount_paid)}
                                                            </p>
                                                            {row.admin_fee > 0 && (
                                                                <p className="text-[10px] text-muted-foreground">
                                                                    +{formatRupiah(row.admin_fee)} admin
                                                                </p>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <Badge
                                                                variant="secondary"
                                                                className={cn(
                                                                    'h-5 rounded-md px-2 text-[10px] font-semibold',
                                                                    meta.className,
                                                                )}
                                                            >
                                                                {meta.label}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="px-4 text-right">
                                                            <div className="flex items-center justify-end gap-1">
                                                                {isPaidInv && (
                                                                    <Button
                                                                        asChild
                                                                        size="sm"
                                                                        variant="outline"
                                                                        className="h-7 gap-1 rounded-md px-2 text-[11px]"
                                                                    >
                                                                        <a
                                                                            href={`/supplier/subscription/invoices/${row.invoice_id}/receipt`}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                        >
                                                                            <Printer className="size-3 text-primary" />
                                                                            Invoice
                                                                        </a>
                                                                    </Button>
                                                                )}
                                                                {isPendingInv && (
                                                                    <Button
                                                                        asChild
                                                                        size="sm"
                                                                        className="h-7 rounded-md bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground"
                                                                    >
                                                                        <Link href={`/supplier/subscription/invoices/${row.invoice_id}`}>
                                                                            Bayar
                                                                        </Link>
                                                                    </Button>
                                                                )}
                                                                {row.invoice_id !== null && (
                                                                    <Button
                                                                        asChild
                                                                        size="icon"
                                                                        variant="ghost"
                                                                        className="size-7 rounded-md"
                                                                        title="Lihat detail invoice"
                                                                    >
                                                                        <Link href={`/supplier/subscription/invoices/${row.invoice_id}`}>
                                                                            <ExternalLink className="size-3.5" />
                                                                        </Link>
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>

                                <div className="divide-y md:hidden">
                                    {history.map((row) => {
                                        const meta = statusMeta[row.status] ?? {
                                            label: row.status,
                                            className: 'bg-muted text-muted-foreground',
                                        };
                                        const isPaidInv = row.invoice_id !== null && row.invoice_status === 'paid';
                                        const isPendingInv = row.invoice_id !== null && row.invoice_status === 'pending';

                                        return (
                                            <div key={row.id} className="space-y-2.5 p-3.5 text-xs">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="truncate font-semibold">{row.plan_name}</p>
                                                        {row.invoice_number && (
                                                            <p className="truncate font-mono text-[10px] text-muted-foreground">
                                                                {row.invoice_number}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <Badge
                                                        variant="secondary"
                                                        className={cn('h-5 shrink-0 px-2 text-[10px] font-semibold', meta.className)}
                                                    >
                                                        {meta.label}
                                                    </Badge>
                                                </div>

                                                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-lg border bg-muted/20 p-2.5 text-[11px]">
                                                    <div>
                                                        <p className="text-muted-foreground">Tanggal</p>
                                                        <p className="font-medium tabular-nums">
                                                            {row.created_at ? formatDate(row.created_at) : '-'}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-muted-foreground">Berlaku s/d</p>
                                                        <p className="font-medium tabular-nums">
                                                            {row.ends_at ? formatDate(row.ends_at) : '-'}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-muted-foreground">Metode</p>
                                                        <p className="truncate font-medium">
                                                            {row.payment_method_name ?? (row.amount_paid === 0 ? 'Gratis' : '-')}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-muted-foreground">Kuota AI</p>
                                                        <p className="font-medium tabular-nums">
                                                            {row.ai_quota_limit === -1
                                                                ? 'Unlimited'
                                                                : row.ai_quota_limit === 0
                                                                  ? '-'
                                                                  : `${formatNumber(row.ai_quota_used)} / ${formatNumber(row.ai_quota_limit)}`}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="tabular-nums">
                                                        <p className="text-sm font-bold text-primary">
                                                            {row.amount_paid === 0
                                                                ? 'Gratis'
                                                                : formatRupiah(row.amount_paid)}
                                                        </p>
                                                        {row.admin_fee > 0 && (
                                                            <p className="text-[10px] text-muted-foreground">
                                                                Paket {formatRupiah(row.subtotal_amount)} + admin {formatRupiah(row.admin_fee)}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {row.invoice_id !== null && (
                                                        <div className="flex items-center gap-1.5">
                                                            {isPaidInv && (
                                                                <Button
                                                                    asChild
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="h-8 gap-1.5 rounded-lg px-2.5 text-[11px]"
                                                                >
                                                                    <a
                                                                        href={`/supplier/subscription/invoices/${row.invoice_id}/receipt`}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                    >
                                                                        <Printer className="size-3.5 text-primary" />
                                                                        Invoice
                                                                    </a>
                                                                </Button>
                                                            )}
                                                            {isPendingInv ? (
                                                                <Button
                                                                    asChild
                                                                    size="sm"
                                                                    className="h-8 rounded-lg bg-primary px-3 text-[11px] font-semibold text-primary-foreground"
                                                                >
                                                                    <Link href={`/supplier/subscription/invoices/${row.invoice_id}`}>
                                                                        Lanjutkan Bayar
                                                                    </Link>
                                                                </Button>
                                                            ) : (
                                                                <Button
                                                                    asChild
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="h-8 rounded-lg px-2.5 text-[11px]"
                                                                >
                                                                    <Link href={`/supplier/subscription/invoices/${row.invoice_id}`}>
                                                                        Detail
                                                                    </Link>
                                                                </Button>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Select Payment Method Drawer */}
            <Drawer open={selectedPlan !== null} onOpenChange={(next) => !next && setSelectedPlan(null)}>
                <DrawerContent className="max-h-[92vh] md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-md md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>Pilih Metode Pembayaran</DrawerTitle>
                        <DrawerDescription>
                            Paket <strong>{selectedPlan?.name}</strong> ({selectedPlan?.duration_days} hari)
                        </DrawerDescription>
                    </DrawerHeader>

                    {selectedPlan && (
                        <div className="space-y-3 overflow-y-auto px-4 pb-4">
                            {selectedPlan.price > 0 ? (
                                <>
                                    <div className="space-y-1.5">
                                        {paymentMethods.map((m) => {
                                            const active = m.code === selectedMethodCode;
                                            const fee = calcFee(selectedPlan.price, m);
                                            return (
                                                <Button
                                                    key={m.code}
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() => setSelectedMethodCode(m.code)}
                                                    className={cn(
                                                        'flex h-auto w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left',
                                                        active && 'border-primary bg-primary/10 text-foreground',
                                                    )}
                                                >
                                                    <div className="flex items-center gap-2.5">
                                                        {m.group === 'qris' ? (
                                                            <QrCode className="size-4 text-primary" />
                                                        ) : (
                                                            <CreditCard className="size-4 text-primary" />
                                                        )}
                                                        <div>
                                                            <p className="text-xs font-semibold">{m.name}</p>
                                                            <p className="text-[10px] font-normal text-muted-foreground">
                                                                Biaya admin:{' '}
                                                                {m.fee_type === 'percent'
                                                                    ? `${m.fee_value}%`
                                                                    : formatRupiah(m.fee_value)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <span className="text-xs font-bold tabular-nums">
                                                        +{formatRupiah(fee)}
                                                    </span>
                                                </Button>
                                            );
                                        })}
                                    </div>

                                    <div className="space-y-1.5 rounded-xl border bg-muted/25 p-3 text-xs">
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>Harga Paket</span>
                                            <span className="tabular-nums">{formatRupiah(selectedPlan.price)}</span>
                                        </div>
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>Biaya Admin</span>
                                            <span className="tabular-nums">{formatRupiah(selectedFee)}</span>
                                        </div>
                                        <Separator className="my-1.5" />
                                        <div className="flex items-center justify-between text-sm font-bold">
                                            <span>Total Bayar</span>
                                            <span className="text-primary tabular-nums">
                                                {formatRupiah(selectedPlan.price + selectedFee)}
                                            </span>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <p className="rounded-xl border bg-muted/25 p-3 text-xs text-muted-foreground">
                                    Paket gratis ini langsung aktif tanpa biaya pembayaran.
                                </p>
                            )}

                            <DrawerFooter className="px-0 pt-0">
                                <Button
                                    type="button"
                                    disabled={submitting || (selectedPlan.price > 0 && paymentMethods.length === 0)}
                                    onClick={submitPayment}
                                    className="h-11 w-full rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="mr-1.5 size-4 animate-spin" />
                                            Membuat Kode Pembayaran...
                                        </>
                                    ) : selectedPlan.price === 0 ? (
                                        'Aktifkan Gratis Sekarang'
                                    ) : (
                                        `Bayar ${formatRupiah(selectedPlan.price + selectedFee)}`
                                    )}
                                </Button>
                            </DrawerFooter>
                        </div>
                    )}
                </DrawerContent>
            </Drawer>
        </>
    );
}
