import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowLeftRight,
    Building2,
    Camera,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    CreditCard,
    Crown,
    Download,
    Infinity as InfinityIcon,
    Loader2,
    Printer,
    QrCode,
    RefreshCw,
    ShieldCheck,
    XCircle,
    Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui/drawer';
import { Separator } from '@/components/ui/separator';
import { formatDateTime, formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type PaymentMethodRow = {
    id: number;
    code: string;
    name: string;
    group: string;
    fee_type: 'fixed' | 'percent';
    fee_value: number;
};

type Props = {
    invoice: {
        id: number;
        invoice_number: string;
        status: string;
        midtrans_status: string | null;
        payment_method_code: string | null;
        payment_method_name: string;
        payment_type: string | null;
        subtotal_amount: number;
        admin_fee: number;
        amount: number;
        va_number: string | null;
        bill_key: string | null;
        biller_code: string | null;
        qr_url: string | null;
        payment_expires_at: string | null;
        paid_at: string | null;
        created_at: string | null;
        plan: {
            name: string;
            duration_days: number;
            ai_quota: number;
        };
    };
    paymentMethods: PaymentMethodRow[];
};

function formatCountdownParts(targetIso: string | null, nowMs: number): { h: string; m: string; s: string; expired: boolean } {
    if (!targetIso) return { h: '--', m: '--', s: '--', expired: false };
    const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
    if (diff === 0) return { h: '00', m: '00', s: '00', expired: true };
    const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
    const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
    const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
    return { h, m, s, expired: false };
}

function calcFee(subtotal: number, method: PaymentMethodRow | undefined): number {
    if (!method) return 0;
    if (method.fee_type === 'percent') {
        return Math.ceil((subtotal * method.fee_value) / 100);
    }
    return Math.round(method.fee_value);
}

function methodGroupLabel(group: string | null): string {
    switch (group) {
        case 'qris':
            return 'QRIS Instan';
        case 'virtual_account':
        case 'bank_transfer':
            return 'Virtual Account';
        case 'e_wallet':
            return 'E-Wallet';
        case 'cstore':
            return 'Gerai Retail';
        default:
            return 'Pembayaran Online';
    }
}

export default function SupplierSubscriptionPayment({ invoice, paymentMethods }: Props) {
    const [status, setStatus] = useState(invoice.status);
    const [checking, setChecking] = useState(false);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [nowMs, setNowMs] = useState(() => Date.now());
    const [methodDrawerOpen, setMethodDrawerOpen] = useState(false);
    const [selectedMethodCode, setSelectedMethodCode] = useState<string>(
        invoice.payment_method_code ?? paymentMethods[0]?.code ?? 'qris',
    );
    const [changingMethod, setChangingMethod] = useState(false);

    useEffect(() => {
        setStatus(invoice.status);
        if (invoice.payment_method_code) {
            setSelectedMethodCode(invoice.payment_method_code);
        }
    }, [invoice.status, invoice.payment_method_code, invoice.invoice_number]);

    const isPending = status === 'pending';
    const isPaid = status === 'paid';
    const isClosed = ['expired', 'cancelled', 'failed'].includes(status);

    const countdown = useMemo(
        () => formatCountdownParts(invoice.payment_expires_at, nowMs),
        [invoice.payment_expires_at, nowMs],
    );

    const previewMethod = paymentMethods.find((m) => m.code === selectedMethodCode);
    const previewFee = calcFee(invoice.subtotal_amount, previewMethod);
    const previewTotal = invoice.subtotal_amount + previewFee;

    useEffect(() => {
        if (!isPending) return;
        const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
        return () => window.clearInterval(tick);
    }, [isPending]);

    const checkPaymentStatus = async (silent = false) => {
        if (!isPending) return;
        if (!silent) setChecking(true);
        try {
            const res = await fetch(`/supplier/subscription/invoices/${invoice.id}/status`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) return;
            const data = await res.json();
            if (data.status === 'paid' && data.activated) {
                setStatus('paid');
                toast.success('Pembayaran diterima! Paket AI Anda sekarang aktif.');
                return;
            }
            if (['expired', 'cancelled', 'failed'].includes(data.status)) {
                setStatus(data.status);
                toast.error('Tagihan telah kedaluwarsa atau dibatalkan.');
                return;
            }
            if (!silent) {
                toast.info('Pembayaran belum terdeteksi. Silakan selesaikan pembayaran lalu cek kembali.');
            }
        } catch {
            if (!silent) toast.error('Gagal menghubungi server untuk cek status.');
        } finally {
            if (!silent) setChecking(false);
        }
    };

    useEffect(() => {
        if (!isPending) return;
        const poller = window.setInterval(() => {
            void checkPaymentStatus(true);
        }, 5000);
        return () => window.clearInterval(poller);
    }, [isPending, invoice.id]);

    const copyText = async (value: string, key: string, label: string) => {
        try {
            await navigator.clipboard.writeText(value);
            setCopiedKey(key);
            toast.success(`${label} berhasil disalin.`);
            setTimeout(() => setCopiedKey(null), 1500);
        } catch {
            toast.error('Gagal menyalin teks.');
        }
    };

    const submitChangeMethod = () => {
        if (!selectedMethodCode || selectedMethodCode === invoice.payment_method_code) {
            setMethodDrawerOpen(false);
            return;
        }
        setChangingMethod(true);
        router.post(
            `/supplier/subscription/invoices/${invoice.id}/change-method`,
            { payment_method_code: selectedMethodCode },
            {
                preserveScroll: true,
                onSuccess: () => setMethodDrawerOpen(false),
                onFinish: () => setChangingMethod(false),
            },
        );
    };

    const instructions = useMemo(() => {
        const code = invoice.payment_method_code ?? '';
        if (code === 'qris' || invoice.qr_url) {
            return [
                {
                    title: 'Aplikasi E-Wallet & Mobile Banking (QRIS)',
                    steps: [
                        'Buka GoPay, OVO, DANA, ShopeePay, BCA Mobile, BRImo, Livin’, atau aplikasi pendukung QRIS.',
                        'Pilih menu Scan / Bayar QRIS.',
                        'Scan QR Code di atas atau unggah gambar QR yang telah diunduh.',
                        'Pastikan nominal tepat sesuai Total Bayar, lalu konfirmasi PIN.',
                    ],
                },
            ];
        }
        if (code === 'bca_va') {
            return [
                {
                    title: 'BCA Mobile (m-BCA)',
                    steps: [
                        'Login ke aplikasi BCA Mobile dan pilih m-BCA.',
                        'Pilih menu m-Transfer → BCA Virtual Account.',
                        `Masukkan nomor Virtual Account: ${invoice.va_number ?? '-'}.`,
                        'Periksa nama penerima & nominal tagihan, lalu masukkan PIN m-BCA.',
                    ],
                },
                {
                    title: 'ATM BCA',
                    steps: [
                        'Masukkan kartu ATM & PIN BCA Anda.',
                        'Pilih Transaksi Lainnya → Transfer → ke Rekening BCA Virtual Account.',
                        `Masukkan nomor Virtual Account: ${invoice.va_number ?? '-'}.`,
                        'Konfirmasi detail tagihan dan selesaikan pembayaran.',
                    ],
                },
            ];
        }
        if (code === 'bri_va') {
            return [
                {
                    title: 'BRImo',
                    steps: [
                        'Login ke aplikasi BRImo.',
                        'Pilih menu BRIVA → Pembayaran Baru.',
                        `Masukkan nomor BRIVA: ${invoice.va_number ?? '-'}.`,
                        'Periksa nominal tagihan lalu konfirmasi PIN BRImo.',
                    ],
                },
                {
                    title: 'ATM BRI',
                    steps: [
                        'Masukkan kartu ATM & PIN BRI.',
                        'Pilih Transaksi Lain → Pembayaran → Lainnya → BRIVA.',
                        `Masukkan nomor BRIVA: ${invoice.va_number ?? '-'}.`,
                        'Konfirmasi tagihan lalu tekan Ya.',
                    ],
                },
            ];
        }
        if (code === 'mandiri_va') {
            return [
                {
                    title: 'Livin’ by Mandiri',
                    steps: [
                        'Login ke aplikasi Livin’ by Mandiri.',
                        'Pilih Bayar → Multipayment.',
                        `Masukkan Kode Perusahaan: ${invoice.biller_code ?? '-'} dan Bill Key: ${invoice.bill_key ?? '-'}.`,
                        'Periksa nominal lalu konfirmasi pembayaran.',
                    ],
                },
            ];
        }
        return [
            {
                title: `Panduan Pembayaran ${invoice.payment_method_name}`,
                steps: [
                    'Buka aplikasi mobile banking atau gerai pembayaran pilihan Anda.',
                    `Masukkan nomor/kode pembayaran: ${invoice.va_number ?? '-'}.`,
                    `Pastikan nominal tepat ${formatRupiah(invoice.amount)}.`,
                    'Selesaikan pembayaran — status akan terverifikasi otomatis dalam beberapa detik.',
                ],
            },
        ];
    }, [invoice]);

    return (
        <>
            <Head title={`Pembayaran ${invoice.invoice_number}`} />
            <div className="space-y-3.5 pb-4">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <Button asChild variant="outline" size="icon" className="size-10 shrink-0 rounded-xl">
                            <Link href="/supplier/subscription" aria-label="Kembali">
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                                    {isPaid
                                        ? 'Bukti Pembayaran'
                                        : isClosed
                                          ? 'Detail Tagihan'
                                          : 'Selesaikan Pembayaran'}
                                </h1>
                                {isPending && (
                                    <Badge
                                        variant="secondary"
                                        className="gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary"
                                    >
                                        <span className="relative flex size-1.5">
                                            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                                            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
                                        </span>
                                        Menunggu Pembayaran
                                    </Badge>
                                )}
                                {isPaid && (
                                    <Badge className="gap-1 rounded-full bg-primary/15 px-2.5 text-[11px] font-semibold text-primary">
                                        <CheckCircle2 className="size-3" />
                                        Lunas
                                    </Badge>
                                )}
                                {isClosed && (
                                    <Badge variant="destructive" className="gap-1 rounded-full px-2.5 text-[11px]">
                                        <XCircle className="size-3" />
                                        {status === 'expired' ? 'Kedaluwarsa' : 'Dibatalkan'}
                                    </Badge>
                                )}
                            </div>
                            <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                                {invoice.invoice_number}
                            </p>
                        </div>
                    </div>

                    {isPending && (
                        <div className="flex items-center gap-2 self-start rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 sm:self-auto">
                            <Clock className="size-4 text-primary" />
                            <div className="flex items-center gap-1 font-mono text-sm font-bold text-primary tabular-nums">
                                <span className="rounded-md bg-background px-1.5 py-0.5 shadow-2xs ring-1 ring-border/70">
                                    {countdown.h}
                                </span>
                                <span className="opacity-60">:</span>
                                <span className="rounded-md bg-background px-1.5 py-0.5 shadow-2xs ring-1 ring-border/70">
                                    {countdown.m}
                                </span>
                                <span className="opacity-60">:</span>
                                <span className="rounded-md bg-background px-1.5 py-0.5 shadow-2xs ring-1 ring-border/70">
                                    {countdown.s}
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Progress Steps */}
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border bg-card/60 p-2 sm:gap-2.5 sm:p-2.5">
                    <div className="flex items-center gap-1.5 rounded-lg bg-muted/40 px-2 py-1.5 sm:gap-2 sm:rounded-xl sm:px-3 sm:py-2">
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground sm:size-6">
                            <Check className="size-3 sm:size-3.5" strokeWidth={3} />
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-[11px] font-semibold">
                                <span className="sm:hidden">Dibuat</span>
                                <span className="hidden sm:inline">Tagihan Dibuat</span>
                            </p>
                            <p className="hidden truncate text-[10px] text-muted-foreground sm:block">
                                Paket {invoice.plan.name}
                            </p>
                        </div>
                    </div>

                    <div
                        className={cn(
                            'flex items-center gap-1.5 rounded-lg px-2 py-1.5 sm:gap-2 sm:rounded-xl sm:px-3 sm:py-2',
                            isPending ? 'border border-primary/30 bg-primary/10' : 'bg-muted/40',
                        )}
                    >
                        <span
                            className={cn(
                                'flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold sm:size-6 sm:text-[11px]',
                                isPaid
                                    ? 'bg-primary text-primary-foreground'
                                    : isPending
                                      ? 'bg-primary text-primary-foreground'
                                      : 'bg-muted text-muted-foreground',
                            )}
                        >
                            {isPaid ? <Check className="size-3 sm:size-3.5" strokeWidth={3} /> : '2'}
                        </span>
                        <div className="min-w-0">
                            <p className={cn('truncate text-[11px] font-semibold', isPending && 'text-primary')}>
                                <span className="sm:hidden">{isPaid ? 'Dibayar' : 'Bayar'}</span>
                                <span className="hidden sm:inline">Bayar Tagihan</span>
                            </p>
                            <p className="hidden truncate text-[10px] text-muted-foreground sm:block">
                                {invoice.payment_method_name}
                            </p>
                        </div>
                    </div>

                    <div
                        className={cn(
                            'flex items-center gap-1.5 rounded-lg px-2 py-1.5 sm:gap-2 sm:rounded-xl sm:px-3 sm:py-2',
                            isPaid ? 'border border-primary/30 bg-primary/10' : 'bg-muted/20',
                        )}
                    >
                        <span
                            className={cn(
                                'flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold sm:size-6 sm:text-[11px]',
                                isPaid
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-muted-foreground',
                            )}
                        >
                            {isPaid ? <Check className="size-3 sm:size-3.5" strokeWidth={3} /> : '3'}
                        </span>
                        <div className="min-w-0">
                            <p className={cn('truncate text-[11px] font-semibold', isPaid ? 'text-primary' : 'text-muted-foreground')}>
                                <span className="sm:hidden">Aktif</span>
                                <span className="hidden sm:inline">Paket Aktif</span>
                            </p>
                            <p className="hidden truncate text-[10px] text-muted-foreground sm:block">
                                Otomatis & instan
                            </p>
                        </div>
                    </div>
                </div>

                {/* PAID SUCCESS RECEIPT STATE */}
                {isPaid ? (
                    <Card className="mx-auto max-w-lg gap-0 overflow-hidden rounded-2xl border-primary/35 py-0 shadow-none">
                        <div className="h-1.5 bg-primary" />
                        <CardContent className="space-y-4 p-4 sm:p-5">
                            <div className="flex flex-col items-center space-y-2 pt-1 text-center">
                                <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary ring-4 ring-primary/10">
                                    <CheckCircle2 className="size-7.5" />
                                </div>
                                <div className="space-y-1">
                                    <h2 className="text-lg font-bold tracking-tight sm:text-xl">
                                        Pembayaran Berhasil!
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Paket <strong className="text-foreground">{invoice.plan.name}</strong> sudah aktif otomatis di akun supplier Anda.
                                    </p>
                                </div>
                            </div>

                            <Separator className="border-dashed bg-transparent border-t border-border" />

                            <div className="space-y-2 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-muted-foreground">No. Invoice</span>
                                    <span className="font-mono font-semibold text-right">{invoice.invoice_number}</span>
                                </div>
                                {invoice.paid_at && (
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-muted-foreground">Tanggal Bayar</span>
                                        <span className="font-medium tabular-nums">{formatDateTime(invoice.paid_at)}</span>
                                    </div>
                                )}
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-muted-foreground">Paket & Durasi</span>
                                    <span className="font-medium">
                                        {invoice.plan.name} · {invoice.plan.duration_days} hari
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-muted-foreground">Kuota Scan AI</span>
                                    <span className="font-medium text-primary">
                                        {invoice.plan.ai_quota === -1
                                            ? 'Unlimited'
                                            : `${formatNumber(invoice.plan.ai_quota)} scan`}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-muted-foreground">Metode Pembayaran</span>
                                    <span className="font-medium">{invoice.payment_method_name}</span>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-1.5 text-xs">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>Harga Paket</span>
                                    <span className="tabular-nums">{formatRupiah(invoice.subtotal_amount)}</span>
                                </div>
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>Biaya Admin</span>
                                    <span className="tabular-nums">{formatRupiah(invoice.admin_fee)}</span>
                                </div>
                                <div className="flex items-center justify-between pt-1">
                                    <span className="text-sm font-bold">Total Dibayar</span>
                                    <span className="text-lg font-bold text-primary tabular-nums">
                                        {formatRupiah(invoice.amount)}
                                    </span>
                                </div>
                            </div>

                            <Separator className="border-dashed bg-transparent border-t border-border" />

                            <div className="space-y-2">
                                <Button
                                    asChild
                                    className="h-10 w-full gap-2 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                >
                                    <a
                                        href={`/supplier/subscription/invoices/${invoice.id}/receipt`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Printer className="size-4" />
                                        Cetak Invoice (PDF)
                                    </a>
                                </Button>
                                <div className="grid grid-cols-2 gap-2">
                                    <Button asChild variant="outline" className="h-9.5 gap-1.5 rounded-xl text-xs font-medium">
                                        <Link href="/supplier/stock-in">
                                            <Camera className="size-3.5 text-primary" />
                                            Mulai Scan AI
                                        </Link>
                                    </Button>
                                    <Button asChild variant="outline" className="h-9.5 rounded-xl text-xs font-medium">
                                        <Link href="/supplier/subscription">Langganan</Link>
                                    </Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ) : isClosed ? (
                    <Card className="mx-auto max-w-lg gap-0 overflow-hidden rounded-2xl border-destructive/35 py-0 shadow-none">
                        <div className="h-1.5 bg-destructive" />
                        <CardContent className="flex flex-col items-center space-y-4 p-6 text-center">
                            <div className="flex size-14 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
                                <XCircle className="size-8" />
                            </div>
                            <div className="space-y-1">
                                <h2 className="text-lg font-bold">
                                    Tagihan {status === 'expired' ? 'Kedaluwarsa' : 'Dibatalkan'}
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Silakan pilih ulang paket langganan untuk membuat kode pembayaran baru.
                                </p>
                            </div>
                            <Button asChild className="h-10 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground">
                                <Link href="/supplier/subscription">Pilih Paket Lagi</Link>
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    /* PENDING PAYMENT 2-COLUMN CHECKOUT */
                    <div className="grid gap-3.5 lg:grid-cols-12 lg:items-start">
                        {/* Left Column */}
                        <div className="space-y-3.5 lg:col-span-7">
                            {/* Payment Code Hero Card */}
                            <Card className="gap-0 overflow-hidden rounded-2xl border-primary/25 py-0 shadow-none">
                                <div className="h-1 bg-primary" />
                                <div className="flex items-center justify-between gap-2.5 border-b bg-muted/20 px-3.5 py-3 sm:px-4">
                                    <div className="flex min-w-0 items-center gap-2.5">
                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/20">
                                            {invoice.qr_url ? (
                                                <QrCode className="size-4.5" />
                                            ) : invoice.bill_key ? (
                                                <Building2 className="size-4.5" />
                                            ) : (
                                                <CreditCard className="size-4.5" />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold">
                                                {invoice.payment_method_name}
                                            </p>
                                            <p className="text-[11px] text-muted-foreground">
                                                {methodGroupLabel(invoice.payment_type)} · Verifikasi Otomatis
                                            </p>
                                        </div>
                                    </div>

                                    {paymentMethods.length > 1 && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setMethodDrawerOpen(true)}
                                            className="h-8 shrink-0 gap-1.5 rounded-lg px-2.5 text-xs font-semibold"
                                        >
                                            <ArrowLeftRight className="size-3.5 text-primary" />
                                            <span className="hidden sm:inline">Ganti Metode</span>
                                            <span className="sm:hidden">Ganti</span>
                                        </Button>
                                    )}
                                </div>

                                <CardContent className="space-y-3.5 p-3.5 sm:p-4">
                                    {invoice.qr_url ? (
                                        <div className="flex flex-col items-center space-y-4 text-center">
                                            <div className="rounded-2xl border-2 border-primary/20 bg-white p-4 shadow-sm">
                                                <img
                                                    src={invoice.qr_url}
                                                    alt="QRIS Code"
                                                    className="size-56 object-contain sm:size-60"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <p className="text-sm font-semibold">
                                                    Scan QR Code dengan Aplikasi Pembayaran Anda
                                                </p>
                                                <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                                                    Mendukung GoPay, OVO, DANA, ShopeePay, BCA Mobile, BRImo, Livin’, dan seluruh aplikasi berlogo QRIS.
                                                </p>
                                            </div>
                                            <Button
                                                asChild
                                                variant="outline"
                                                className="h-9 gap-1.5 rounded-xl px-4 text-xs font-semibold"
                                            >
                                                <a
                                                    href={invoice.qr_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    download={`QRIS-${invoice.invoice_number}.png`}
                                                >
                                                    <Download className="size-3.5" />
                                                    Unduh Gambar QRIS
                                                </a>
                                            </Button>
                                        </div>
                                    ) : invoice.bill_key && invoice.biller_code ? (
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div className="flex items-center justify-between gap-2 rounded-2xl border bg-muted/25 p-4">
                                                <div className="min-w-0">
                                                    <p className="text-[11px] font-medium text-muted-foreground">
                                                        Kode Perusahaan
                                                    </p>
                                                    <p className="mt-1 font-mono text-lg font-bold tracking-wider">
                                                        {invoice.biller_code}
                                                    </p>
                                                </div>
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    className="h-9 shrink-0 gap-1.5 rounded-xl px-3 text-xs font-semibold"
                                                    onClick={() => void copyText(invoice.biller_code ?? '', 'biller', 'Kode perusahaan')}
                                                >
                                                    {copiedKey === 'biller' ? (
                                                        <Check className="size-3.5 text-primary" />
                                                    ) : (
                                                        <Copy className="size-3.5" />
                                                    )}
                                                    Salin
                                                </Button>
                                            </div>
                                            <div className="flex items-center justify-between gap-2 rounded-2xl border bg-muted/25 p-4">
                                                <div className="min-w-0">
                                                    <p className="text-[11px] font-medium text-muted-foreground">
                                                        Bill Key / Kode Bayar
                                                    </p>
                                                    <p className="mt-1 break-all font-mono text-lg font-bold tracking-wider">
                                                        {invoice.bill_key}
                                                    </p>
                                                </div>
                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    className="h-9 shrink-0 gap-1.5 rounded-xl px-3 text-xs font-semibold"
                                                    onClick={() => void copyText(invoice.bill_key ?? '', 'bill', 'Bill key')}
                                                >
                                                    {copiedKey === 'bill' ? (
                                                        <Check className="size-3.5 text-primary" />
                                                    ) : (
                                                        <Copy className="size-3.5" />
                                                    )}
                                                    Salin
                                                </Button>
                                            </div>
                                        </div>
                                    ) : invoice.va_number ? (
                                        <div className="space-y-2.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-xs font-medium text-muted-foreground">
                                                    Nomor Virtual Account
                                                </p>
                                                <Badge variant="outline" className="rounded-full text-[10px] font-normal">
                                                    Sekali pakai
                                                </Badge>
                                            </div>

                                            <div className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
                                                <span className="overflow-x-auto font-mono text-[15px] font-bold tracking-tight whitespace-nowrap text-foreground tabular-nums sm:text-lg sm:tracking-normal">
                                                    {invoice.va_number}
                                                </span>
                                                <Button
                                                    size="sm"
                                                    onClick={() => void copyText(invoice.va_number ?? '', 'va', 'Nomor Virtual Account')}
                                                    className={cn(
                                                        'h-9 w-full shrink-0 gap-1.5 rounded-lg px-3.5 text-xs font-semibold sm:w-auto',
                                                        copiedKey === 'va'
                                                            ? 'bg-primary/15 text-primary hover:bg-primary/20'
                                                            : 'bg-primary text-primary-foreground hover:bg-primary/90',
                                                    )}
                                                >
                                                    {copiedKey === 'va' ? (
                                                        <>
                                                            <Check className="size-3.5" />
                                                            Tersalin
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="size-3.5" />
                                                            Salin Nomor
                                                        </>
                                                    )}
                                                </Button>
                                            </div>

                                            <p className="text-xs text-muted-foreground">
                                                Transfer tepat sebesar{' '}
                                                <Button
                                                    type="button"
                                                    variant="link"
                                                    onClick={() => void copyText(String(invoice.amount), 'amount', 'Nominal')}
                                                    className="h-auto p-0 text-xs font-bold text-foreground underline decoration-primary/50 underline-offset-2 hover:text-primary"
                                                >
                                                    {formatRupiah(invoice.amount)}
                                                </Button>{' '}
                                                ke nomor Virtual Account di atas.
                                            </p>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            Kode pembayaran belum tersedia. Silakan coba ganti metode pembayaran.
                                        </p>
                                    )}

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border bg-background/60 px-3.5 py-2.5 text-[11px] text-muted-foreground">
                                        <span className="flex items-center gap-1.5">
                                            <Zap className="size-3.5 text-primary" />
                                            Aktivasi instan
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <RefreshCw className="size-3.5 text-primary" />
                                            Auto-cek tiap 5 detik
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <ShieldCheck className="size-3.5 text-primary" />
                                            Pembayaran terenkripsi
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Step-by-Step Instructions */}
                            <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-none">
                                <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                                    <CardTitle className="text-sm font-semibold">
                                        Cara Pembayaran
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="px-4 py-0.5">
                                    <Accordion type="single" collapsible defaultValue="step-0">
                                        {instructions.map((ins, idx) => (
                                            <AccordionItem key={ins.title} value={`step-${idx}`} className="last:border-b-0">
                                                <AccordionTrigger className="py-3.5 text-xs font-semibold hover:no-underline">
                                                    {ins.title}
                                                </AccordionTrigger>
                                                <AccordionContent className="pb-4">
                                                    <div className="space-y-2.5">
                                                        {ins.steps.map((step, sIdx) => (
                                                            <div key={sIdx} className="flex items-start gap-2.5 text-xs">
                                                                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
                                                                    {sIdx + 1}
                                                                </span>
                                                                <span className="leading-relaxed text-muted-foreground">
                                                                    {step}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </AccordionContent>
                                            </AccordionItem>
                                        ))}
                                    </Accordion>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Right Column: Sticky Order Summary */}
                        <div className="space-y-3.5 lg:sticky lg:top-20 lg:col-span-5">
                            <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-none">
                                <div className="h-1 bg-primary" />
                                <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                                    <CardTitle className="text-sm font-semibold">
                                        Ringkasan Tagihan
                                    </CardTitle>
                                </CardHeader>

                                <CardContent className="space-y-3.5 p-3.5 sm:p-4">
                                    {/* Plan card */}
                                    <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-3.5">
                                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                            <Crown className="size-5" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-bold">{invoice.plan.name}</p>
                                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                                                <span>{invoice.plan.duration_days} hari</span>
                                                <span>·</span>
                                                <span className="inline-flex items-center gap-1 font-medium text-primary">
                                                    {invoice.plan.ai_quota === -1 ? (
                                                        <>
                                                            <InfinityIcon className="size-3" />
                                                            Unlimited AI
                                                        </>
                                                    ) : (
                                                        `${formatNumber(invoice.plan.ai_quota)} scan AI`
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Fee Breakdown */}
                                    <div className="space-y-2.5 text-xs">
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>Harga Paket</span>
                                            <span className="font-medium text-foreground tabular-nums">
                                                {formatRupiah(invoice.subtotal_amount)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>Biaya Admin ({invoice.payment_method_name})</span>
                                            <span className="font-medium text-foreground tabular-nums">
                                                {formatRupiah(invoice.admin_fee)}
                                            </span>
                                        </div>
                                        <Separator />
                                        <div className="flex items-center justify-between gap-2 pt-0.5">
                                            <div>
                                                <p className="text-xs font-bold">Total Bayar</p>
                                                <p className="text-[10px] text-muted-foreground">
                                                    Termasuk biaya layanan
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <span className="text-xl font-bold tracking-tight text-primary tabular-nums">
                                                    {formatRupiah(invoice.amount)}
                                                </span>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="size-8 rounded-lg"
                                                    title="Salin nominal"
                                                    onClick={() => void copyText(String(invoice.amount), 'amount', 'Nominal')}
                                                >
                                                    {copiedKey === 'amount' ? (
                                                        <Check className="size-3.5 text-primary" />
                                                    ) : (
                                                        <Copy className="size-3.5" />
                                                    )}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>

                                    {invoice.payment_expires_at && (
                                        <div className="flex items-center gap-2 rounded-xl border bg-muted/30 px-3.5 py-2.5 text-[11px] text-muted-foreground">
                                            <Clock className="size-3.5 shrink-0 text-primary" />
                                            <span>
                                                Bayar sebelum{' '}
                                                <strong className="text-foreground">
                                                    {formatDateTime(invoice.payment_expires_at)}
                                                </strong>
                                            </span>
                                        </div>
                                    )}

                                    <div className="space-y-2.5 pt-1">
                                        <Button
                                            type="button"
                                            disabled={checking}
                                            onClick={() => void checkPaymentStatus(false)}
                                            className="h-11 w-full gap-2 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                        >
                                            <RefreshCw className={cn('size-4', checking && 'animate-spin')} />
                                            {checking ? 'Memeriksa Status...' : 'Saya Sudah Bayar · Cek Status'}
                                        </Button>

                                        <div className="grid grid-cols-2 gap-2">
                                            {paymentMethods.length > 1 && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() => setMethodDrawerOpen(true)}
                                                    className="h-9.5 gap-1.5 rounded-xl text-xs font-medium"
                                                >
                                                    <ArrowLeftRight className="size-3.5" />
                                                    Ganti Metode
                                                </Button>
                                            )}

                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        className={cn(
                                                            'h-9.5 rounded-xl text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive',
                                                            paymentMethods.length <= 1 && 'col-span-2',
                                                        )}
                                                    >
                                                        Batalkan
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Batalkan tagihan ini?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            Tagihan {invoice.invoice_number} akan dibatalkan dan Anda dapat memilih ulang paket atau metode pembayaran lain.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Tidak</AlertDialogCancel>
                                                        <AlertDialogAction
                                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                            onClick={() =>
                                                                router.post(`/supplier/subscription/invoices/${invoice.id}/cancel`)
                                                            }
                                                        >
                                                            Ya, Batalkan
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}
            </div>

            {/* Switch Payment Method Drawer */}
            <Drawer open={methodDrawerOpen} onOpenChange={setMethodDrawerOpen}>
                <DrawerContent className="max-h-[92vh] md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-md md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>Ganti Metode Pembayaran</DrawerTitle>
                        <DrawerDescription>
                            Pilih metode lain untuk tagihan <strong>{invoice.plan.name}</strong>. Kode pembayaran baru akan langsung diterbitkan.
                        </DrawerDescription>
                    </DrawerHeader>

                    <div className="space-y-3 overflow-y-auto px-4 pb-4">
                        <div className="space-y-2">
                            {paymentMethods.map((m) => {
                                const isCurrent = m.code === invoice.payment_method_code;
                                const isSelected = m.code === selectedMethodCode;
                                const fee = calcFee(invoice.subtotal_amount, m);
                                return (
                                    <Button
                                        key={m.code}
                                        type="button"
                                        variant="outline"
                                        onClick={() => setSelectedMethodCode(m.code)}
                                        className={cn(
                                            'flex h-auto w-full items-center justify-between rounded-xl px-3.5 py-3 text-left transition-colors',
                                            isSelected && 'border-primary bg-primary/10 text-foreground',
                                        )}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span
                                                className={cn(
                                                    'flex size-9 shrink-0 items-center justify-center rounded-lg',
                                                    isSelected
                                                        ? 'bg-primary text-primary-foreground'
                                                        : 'bg-muted text-primary',
                                                )}
                                            >
                                                {m.group === 'qris' ? (
                                                    <QrCode className="size-4" />
                                                ) : (
                                                    <CreditCard className="size-4" />
                                                )}
                                            </span>
                                            <div>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-xs font-semibold">{m.name}</span>
                                                    {isCurrent && (
                                                        <Badge variant="secondary" className="h-4 px-1.5 text-[9px] font-semibold">
                                                            Saat ini
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-[10px] font-normal text-muted-foreground">
                                                    Admin:{' '}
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

                        <div className="space-y-1.5 rounded-xl border bg-muted/25 p-3.5 text-xs">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span>Harga Paket</span>
                                <span className="tabular-nums">{formatRupiah(invoice.subtotal_amount)}</span>
                            </div>
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span>Biaya Admin ({previewMethod?.name ?? '-'})</span>
                                <span className="tabular-nums">{formatRupiah(previewFee)}</span>
                            </div>
                            <Separator className="my-1.5" />
                            <div className="flex items-center justify-between text-sm font-bold">
                                <span>Total Bayar Baru</span>
                                <span className="text-primary tabular-nums">{formatRupiah(previewTotal)}</span>
                            </div>
                        </div>

                        <DrawerFooter className="px-0 pt-0">
                            <Button
                                type="button"
                                disabled={changingMethod || selectedMethodCode === invoice.payment_method_code}
                                onClick={submitChangeMethod}
                                className="h-11 w-full gap-2 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                {changingMethod ? (
                                    <>
                                        <Loader2 className="size-4 animate-spin" />
                                        Membuat Kode Pembayaran Baru...
                                    </>
                                ) : selectedMethodCode === invoice.payment_method_code ? (
                                    'Sudah Digunakan'
                                ) : (
                                    <>
                                        <ArrowLeftRight className="size-4" />
                                        Gunakan {previewMethod?.name} · {formatRupiah(previewTotal)}
                                    </>
                                )}
                            </Button>
                        </DrawerFooter>
                    </div>
                </DrawerContent>
            </Drawer>
        </>
    );
}
