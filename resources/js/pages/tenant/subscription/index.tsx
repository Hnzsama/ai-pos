import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    ChevronRight,
    Clock,
    Crown,
    ExternalLink,
    ReceiptText,
} from 'lucide-react';
import { useState } from 'react';
import { TenantPageHeader } from '@/components/tenant/page-header';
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
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';
import type { SubscriptionSummary } from '@/types/auth';

type Plan = {
    id: number;
    name: string;
    description: string | null;
    price: number;
    duration_days: number;
    ai_quota: number;
    features: string[] | null;
};

type InvoiceRow = {
    id: number;
    invoice_number: string;
    plan_name: string;
    amount: number;
    status: string;
    payment_gateway: string;
    payment_type: string | null;
    midtrans_order_id: string | null;
    midtrans_redirect_url: string | null;
    due_at: string | null;
    paid_at: string | null;
    created_at: string;
};

type PaymentMethodItem = {
    id: number;
    code: string;
    name: string;
    group: string;
    fee_type: 'fixed' | 'percent';
    fee_value: number;
};

type Props = {
    plans: Plan[];
    paymentMethods: PaymentMethodItem[];
    invoices: InvoiceRow[];
    midtransConfigured: boolean;
    currentPlanId: number | null;
    currentPlanPrice: number;
    hasPendingInvoice: boolean;
};

function calcAdminFee(subtotal: number, method?: PaymentMethodItem | null): number {
    if (!method || subtotal <= 0) return 0;
    if (method.fee_type === 'percent') {
        return Math.ceil((subtotal * Number(method.fee_value)) / 100);
    }
    return Math.round(Number(method.fee_value));
}

export default function TenantSubscriptionIndex({
    plans,
    paymentMethods,
    invoices,
    midtransConfigured,
    currentPlanId,
    currentPlanPrice,
    hasPendingInvoice,
}: Props) {
    const { props } = usePage<{ subscription: SubscriptionSummary | null }>();
    const activeSub = props.subscription;
    const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
    const [selectedMethodCode, setSelectedMethodCode] = useState<string>(
        paymentMethods[0]?.code ?? '',
    );
    const [paymentNote, setPaymentNote] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const selectedMethod = paymentMethods.find((m) => m.code === selectedMethodCode) ?? paymentMethods[0] ?? null;
    const previewSubtotal = selectedPlan?.price ?? 0;
    const previewAdminFee = calcAdminFee(previewSubtotal, selectedMethod);
    const previewTotal = previewSubtotal + previewAdminFee;

    const quotaPct =
        activeSub && activeSub.ai_quota_limit > 0
            ? Math.min(
                  100,
                  Math.round(
                      (activeSub.ai_quota_used / activeSub.ai_quota_limit) * 100,
                  ),
              )
            : 0;

    const submitUpgrade = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedPlan || !selectedMethod) return;
        setSubmitting(true);
        router.post(
            '/tenant/subscription',
            {
                plan_id: selectedPlan.id,
                payment_method_code: selectedMethod.code,
                payment_note: paymentNote || undefined,
            },
            {
                onSuccess: () => {
                    setSelectedPlan(null);
                    setPaymentNote('');
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const getPlanState = (plan: Plan) => {
        const isCurrent =
            currentPlanId !== null
                ? plan.id === currentPlanId
                : activeSub?.plan_name === plan.name;
        const isFree = plan.price === 0;
        const isLower = !isCurrent && currentPlanPrice > 0 && plan.price < currentPlanPrice;
        const isUpgrade = !isCurrent && !isFree && plan.price > currentPlanPrice;

        return { isCurrent, isFree, isLower, isUpgrade };
    };

    return (
        <>
            <Head title="Langganan AI" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Crown}
                    title="Langganan AI"
                    description="Atur paket AI Camera dan kelola tagihan langganan."
                    action={
                        <Button asChild size="sm" variant="outline" className="h-8 rounded-lg text-xs">
                            <Link href="/tenant/invoices">
                                <ReceiptText className="mr-1.5 size-3.5" />
                                Semua Tagihan
                            </Link>
                        </Button>
                    }
                />

                {/* Active Plan Banner */}
                <div className="rounded-xl bg-primary p-4 text-primary-foreground shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Crown className="size-4" />
                            <p className="text-sm font-bold sm:text-base">
                                Paket {activeSub?.plan_name ?? 'Free / Basic'}
                            </p>
                        </div>
                        <Badge className="border-0 bg-white/20 text-[11px] text-white hover:bg-white/20">
                            {activeSub?.has_ai_access ? 'AI Aktif' : 'AI Tidak Aktif'}
                        </Badge>
                    </div>
                    <p className="mt-1 text-xs text-primary-foreground/85">
                        Berlaku hingga: {formatDate(activeSub?.ends_at)}
                    </p>
                    {activeSub && activeSub.ai_quota_limit > 0 && (
                        <div className="mt-3 space-y-1">
                            <div className="flex justify-between text-xs text-primary-foreground/85">
                                <span>Kuota scan AI terpakai</span>
                                <span className="font-semibold text-white tabular-nums">
                                    {activeSub.ai_quota_used} / {activeSub.ai_quota_limit}
                                </span>
                            </div>
                            <Progress value={quotaPct} className="h-1.5 bg-white/20" />
                        </div>
                    )}
                    {activeSub?.is_unlimited_ai && (
                        <p className="mt-2 text-xs font-medium text-primary-foreground">
                            Kuota AI tidak terbatas (Unlimited).
                        </p>
                    )}
                </div>

                {/* Pending Invoice Notice */}
                {hasPendingInvoice && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/[0.08] px-3.5 py-2.5 text-xs">
                        <div className="flex items-center gap-2">
                            <Clock className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span className="font-medium text-amber-700 dark:text-amber-300">
                                Anda memiliki tagihan yang menunggu pembayaran. Selesaikan atau batalkan sebelum berganti paket.
                            </span>
                        </div>
                        <Button asChild size="sm" variant="outline" className="h-7 rounded-lg text-[11px]">
                            <Link href="/tenant/invoices">Lihat Tagihan</Link>
                        </Button>
                    </div>
                )}

                {/* Plans Grid */}
                <div className="grid gap-3 md:grid-cols-3">
                    {plans.map((plan) => {
                        const { isCurrent, isFree, isLower, isUpgrade } = getPlanState(plan);
                        const isDisabled = isCurrent || isFree || isLower || hasPendingInvoice;

                        let buttonLabel = `Pilih ${plan.name}`;
                        if (isCurrent) {
                            buttonLabel = 'Paket Aktif';
                        } else if (isFree) {
                            buttonLabel = currentPlanPrice > 0 ? 'Termasuk di Paket Anda' : 'Paket Dasar';
                        } else if (isLower) {
                            buttonLabel = 'Termasuk di Paket Anda';
                        } else if (hasPendingInvoice) {
                            buttonLabel = 'Ada Tagihan Menunggu';
                        } else if (isUpgrade) {
                            buttonLabel = `Upgrade ke ${plan.name}`;
                        }

                        return (
                            <Card
                                key={plan.id}
                                className={`relative flex flex-col gap-3 py-4 shadow-none transition-colors ${
                                    isCurrent
                                        ? 'border-primary/70 bg-primary/5 ring-1 ring-primary/30'
                                        : ''
                                }`}
                            >
                                <CardHeader className="px-4 pb-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <CardTitle className="text-sm font-bold">{plan.name}</CardTitle>
                                        {isCurrent && (
                                            <Badge className="h-5 gap-1 rounded-md bg-primary px-2 text-[10px] text-primary-foreground hover:bg-primary/90">
                                                <CheckCircle2 className="size-3" />
                                                Aktif
                                            </Badge>
                                        )}
                                    </div>
                                    <CardDescription className="text-xs leading-snug">
                                        {plan.description}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 space-y-3 px-4">
                                    <div>
                                        <p className="text-xl font-extrabold tabular-nums">
                                            {isFree ? 'Gratis' : formatRupiah(plan.price)}
                                        </p>
                                        <p className="text-[11px] text-muted-foreground">
                                            per {plan.duration_days} hari ·{' '}
                                            {plan.ai_quota === -1
                                                ? 'AI Unlimited'
                                                : plan.ai_quota === 0
                                                  ? 'Tanpa AI'
                                                  : `${plan.ai_quota} scan AI`}
                                        </p>
                                    </div>
                                    <ul className="space-y-1.5 text-xs">
                                        {(plan.features ?? []).map((f, i) => (
                                            <li key={i} className="flex items-start gap-2">
                                                <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                                                <span className="text-muted-foreground">{f}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                                <CardFooter className="px-4 pt-0">
                                    <Button
                                        className={`h-9 w-full rounded-lg text-xs font-semibold ${
                                            isUpgrade && !hasPendingInvoice
                                                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                                : isCurrent
                                                  ? 'border-primary/40 text-primary '
                                                  : ''
                                        }`}
                                        disabled={isDisabled}
                                        variant={isUpgrade && !hasPendingInvoice ? 'default' : 'outline'}
                                        onClick={() => setSelectedPlan(plan)}
                                    >
                                        {isCurrent && <CheckCircle2 className="mr-1.5 size-3.5" />}
                                        {buttonLabel}
                                    </Button>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>

                {/* Recent Invoices / Tagihan */}
                <Card className="gap-0 overflow-hidden py-0 shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between gap-2 border-b px-4 py-3 [.border-b]:pb-3">
                        <div>
                            <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
                                <ReceiptText className="size-4 text-primary" />
                                Tagihan Terbaru ({invoices.length})
                            </CardTitle>
                            <CardDescription className="text-[11px]">
                                {midtransConfigured
                                    ? 'Pembayaran Midtrans (QRIS, VA, E-Wallet) aktif otomatis.'
                                    : 'MIDTRANS_SERVER_KEY belum diisi di .env.'}
                            </CardDescription>
                        </div>
                        <Button asChild variant="outline" size="sm" className="h-7 gap-0.5 rounded-lg px-2.5 text-[11px]">
                            <Link href="/tenant/invoices">
                                Lihat Semua
                                <ChevronRight className="size-3.5" />
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        {invoices.length === 0 ? (
                            <p className="py-8 text-center text-xs text-muted-foreground">
                                Belum ada tagihan.
                            </p>
                        ) : (
                            <>
                                {/* Desktop Compact Table */}
                                <div className="hidden md:block">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="bg-muted/30 hover:bg-muted/30">
                                                <TableHead className="px-4 text-[11px]">Invoice</TableHead>
                                                <TableHead className="text-[11px]">Paket</TableHead>
                                                <TableHead className="text-[11px]">Metode</TableHead>
                                                <TableHead className="text-[11px]">Waktu</TableHead>
                                                <TableHead className="text-[11px]">Status</TableHead>
                                                <TableHead className="text-right text-[11px]">Total</TableHead>
                                                <TableHead className="px-4 text-right text-[11px]">Aksi</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {invoices.slice(0, 5).map((inv) => {
                                                const isPaid = inv.status === 'paid';
                                                const isPending = inv.status === 'pending';
                                                return (
                                                    <TableRow key={inv.id}>
                                                        <TableCell className="px-4 font-mono text-xs font-bold">
                                                            {inv.invoice_number}
                                                        </TableCell>
                                                        <TableCell className="text-xs font-medium">
                                                            {inv.plan_name}
                                                        </TableCell>
                                                        <TableCell className="text-xs text-muted-foreground uppercase">
                                                            {inv.payment_gateway}
                                                            {inv.payment_type ? ` · ${inv.payment_type}` : ''}
                                                        </TableCell>
                                                        <TableCell className="whitespace-nowrap text-[11px] text-muted-foreground tabular-nums">
                                                            {inv.paid_at
                                                                ? formatDateTime(inv.paid_at)
                                                                : formatDateTime(inv.due_at)}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge
                                                                variant={isPaid || isPending ? 'secondary' : 'destructive'}
                                                                className={
                                                                    isPaid
                                                                        ? 'h-5 gap-1 rounded-md bg-primary/15 px-2 text-[10px] text-primary '
                                                                        : isPending
                                                                          ? 'h-5 gap-1 rounded-md bg-amber-500/15 px-2 text-[10px] text-amber-700 dark:text-amber-300'
                                                                          : 'h-5 rounded-md px-2 text-[10px]'
                                                                }
                                                            >
                                                                {isPaid && <CheckCircle2 className="size-3" />}
                                                                {isPending && <Clock className="size-3" />}
                                                                {isPaid
                                                                    ? 'Lunas'
                                                                    : isPending
                                                                      ? 'Menunggu'
                                                                      : inv.status === 'cancelled'
                                                                        ? 'Dibatalkan'
                                                                        : inv.status}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell
                                                            className={`text-right text-xs font-bold tabular-nums ${
                                                                isPaid
                                                                    ? 'text-primary '
                                                                    : isPending
                                                                      ? 'text-amber-600 dark:text-amber-400'
                                                                      : 'text-muted-foreground'
                                                            }`}
                                                        >
                                                            {formatRupiah(inv.amount)}
                                                        </TableCell>
                                                        <TableCell className="px-4 text-right">
                                                            {isPending ? (
                                                                <Button
                                                                    asChild
                                                                    size="sm"
                                                                    className="h-7 rounded-md bg-primary px-2.5 text-[11px] text-primary-foreground hover:bg-primary/90"
                                                                >
                                                                    <Link href={`/tenant/subscription/invoices/${inv.id}`}>
                                                                        Bayar
                                                                        <ChevronRight className="ml-0.5 size-3" />
                                                                    </Link>
                                                                </Button>
                                                            ) : (
                                                                <Button
                                                                    asChild
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    className="h-7 gap-0.5 rounded-md px-2 text-[11px]"
                                                                >
                                                                    <Link href="/tenant/invoices">
                                                                        Detail
                                                                        <ChevronRight className="size-3" />
                                                                    </Link>
                                                                </Button>
                                                            )}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>

                                {/* Mobile Compact List */}
                                <div className="divide-y md:hidden">
                                    {invoices.slice(0, 5).map((inv) => {
                                        const isPaid = inv.status === 'paid';
                                        const isPending = inv.status === 'pending';
                                        return (
                                            <div key={inv.id} className="space-y-2 px-4 py-3">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="min-w-0 space-y-0.5">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className="font-mono text-xs font-bold">
                                                                {inv.invoice_number}
                                                            </span>
                                                            <Badge
                                                                variant={isPaid || isPending ? 'secondary' : 'destructive'}
                                                                className={
                                                                    isPaid
                                                                        ? 'h-4.5 bg-primary/15 px-1.5 text-[10px] text-primary '
                                                                        : isPending
                                                                          ? 'h-4.5 bg-amber-500/15 px-1.5 text-[10px] text-amber-700 dark:text-amber-300'
                                                                          : 'h-4.5 px-1.5 text-[10px]'
                                                                }
                                                            >
                                                                {isPaid
                                                                    ? 'Lunas'
                                                                    : isPending
                                                                      ? 'Menunggu'
                                                                      : inv.status === 'cancelled'
                                                                        ? 'Dibatalkan'
                                                                        : inv.status}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-[11px] text-muted-foreground">
                                                            Paket {inv.plan_name} · {inv.payment_gateway.toUpperCase()}
                                                            {inv.payment_type ? ` (${inv.payment_type.toUpperCase()})` : ''}
                                                        </p>
                                                        <p className="text-[11px] text-muted-foreground/80 tabular-nums">
                                                            {inv.paid_at
                                                                ? `Lunas ${formatDateTime(inv.paid_at)}`
                                                                : `Jatuh tempo ${formatDateTime(inv.due_at)}`}
                                                        </p>
                                                    </div>
                                                    <span
                                                        className={`shrink-0 text-sm font-bold tabular-nums ${
                                                            isPaid
                                                                ? 'text-primary '
                                                                : isPending
                                                                  ? 'text-amber-600 dark:text-amber-400'
                                                                  : 'text-muted-foreground'
                                                        }`}
                                                    >
                                                        {formatRupiah(inv.amount)}
                                                    </span>
                                                </div>
                                                {isPending && (
                                                    <Button
                                                        asChild
                                                        size="sm"
                                                        className="h-8 w-full rounded-lg bg-primary text-xs text-primary-foreground hover:bg-primary/90"
                                                    >
                                                        <Link href={`/tenant/subscription/invoices/${inv.id}`}>
                                                            Lanjutkan Pembayaran
                                                            <ChevronRight className="ml-1 size-3.5" />
                                                        </Link>
                                                    </Button>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Drawer
                open={selectedPlan !== null}
                onOpenChange={(open) => !open && setSelectedPlan(null)}
            >
                <DrawerContent className="max-h-[90vh]">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>Upgrade ke {selectedPlan?.name}</DrawerTitle>
                        <DrawerDescription>
                            Pilih metode pembayaran aktif. QRIS atau nomor Virtual Account langsung tampil di halaman pembayaran.
                        </DrawerDescription>
                    </DrawerHeader>
                    <form onSubmit={submitUpgrade} className="space-y-4 overflow-y-auto px-4 pb-4">
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold">Pilih Metode Pembayaran</Label>
                            {paymentMethods.length === 0 ? (
                                <p className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
                                    Belum ada metode pembayaran aktif dari admin.
                                </p>
                            ) : (
                                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {paymentMethods.map((m) => {
                                        const fee = calcAdminFee(previewSubtotal, m);
                                        const active = selectedMethod?.code === m.code;
                                        return (
                                            <Button
                                                key={m.code}
                                                type="button"
                                                variant="outline"
                                                onClick={() => setSelectedMethodCode(m.code)}
                                                className={`h-auto justify-between rounded-xl px-3 py-2.5 text-left ${
                                                    active
                                                        ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary/30 hover:bg-primary/10'
                                                        : 'hover:border-primary/40'
                                                }`}
                                            >
                                                <div className="min-w-0">
                                                    <p className="truncate text-xs font-semibold">
                                                        {m.name}
                                                    </p>
                                                    <p className="text-[10px] font-normal text-muted-foreground uppercase">
                                                        {m.group}
                                                    </p>
                                                </div>
                                                <span className="shrink-0 text-[11px] font-semibold text-primary tabular-nums">
                                                    +{formatRupiah(fee)}
                                                </span>
                                            </Button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {selectedPlan && (
                            <div className="space-y-1.5 rounded-xl border bg-muted/20 p-3 text-xs tabular-nums">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        Harga Paket {selectedPlan.name} ({selectedPlan.duration_days} hari)
                                    </span>
                                    <span className="font-medium">{formatRupiah(previewSubtotal)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">
                                        Biaya Admin ({selectedMethod?.name ?? '-'})
                                    </span>
                                    <span className="font-medium">{formatRupiah(previewAdminFee)}</span>
                                </div>
                                <div className="flex justify-between border-t pt-1.5 text-sm font-bold">
                                    <span>Total Bayar</span>
                                    <span className="text-primary">{formatRupiah(previewTotal)}</span>
                                </div>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label className="text-xs">Catatan (Opsional)</Label>
                            <Textarea
                                value={paymentNote}
                                onChange={(e) => setPaymentNote(e.target.value)}
                                placeholder="Catatan tambahan untuk tagihan ini..."
                                rows={2}
                                className="rounded-xl"
                            />
                        </div>
                        <DrawerFooter className="px-0 pt-0">
                            <Button
                                type="submit"
                                disabled={submitting || !selectedMethod}
                                className="h-11 w-full rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                {submitting
                                    ? 'Membuat Kode Pembayaran...'
                                    : `Buat Tagihan & Bayar ${formatRupiah(previewTotal)}`}
                            </Button>
                        </DrawerFooter>
                    </form>
                </DrawerContent>
            </Drawer>
        </>
    );
}
