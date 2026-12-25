import { Head, Link, router } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    ArrowUpRight,
    CheckCircle2,
    Clock,
    CreditCard,
    Database,
    HardDrive,
    ReceiptText,
    RefreshCw,
    ScanLine,
    Server,
    ShieldCheck,
    Store,
    Truck,
    Users,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { formatDateTime, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type CheckItem = {
    key: string;
    name: string;
    status: 'ok' | 'warn' | 'error';
    summary: string;
    detail: string;
};

type Props = {
    system: {
        app_name: string;
        app_env: string;
        app_debug: boolean;
        timezone: string;
        php_version: string;
        laravel_version: string;
        midtrans_configured: boolean;
        midtrans_client_configured: boolean;
        midtrans_mode: string;
        midtrans_merchant_id: string;
        ai_provider: string;
        mail_mailer: string;
        cache_driver: string;
        queue_driver: string;
        session_driver: string;
        scheduler_command: string;
        disk_used_pct: number | null;
        disk_free_gb: number | null;
        checked_at: string;
        all_healthy: boolean;
    };
    checks: CheckItem[];
    counts: {
        tenants: number;
        suppliers: number;
        users: number;
        invoices: number;
        payment_methods_active: number;
        ai_scans: number;
        active_subscriptions: number;
        pending_invoices: number;
        notifications: number;
    };
};

const checkIcons: Record<string, typeof Server> = {
    database: Database,
    midtrans: CreditCard,
    ai: ScanLine,
    storage: HardDrive,
    cache: Activity,
    queue: Clock,
};

export default function AdminSystemIndex({ system, checks, counts }: Props) {
    const [refreshing, setRefreshing] = useState(false);

    const handleRefresh = () => {
        setRefreshing(true);
        router.reload({
            onFinish: () => setRefreshing(false),
        });
    };

    const capacityCards = [
        { label: 'Tenant Toko', value: counts.tenants, icon: Store, href: '/admin/tenants' },
        { label: 'Supplier Grosir', value: counts.suppliers, icon: Truck, href: '/admin/suppliers' },
        { label: 'Total Pengguna', value: counts.users, icon: Users, href: '/admin/users' },
        {
            label: 'Langganan Aktif',
            value: counts.active_subscriptions,
            icon: CreditCard,
            href: '/admin/subscriptions',
        },
        { label: 'Invoice Platform', value: counts.invoices, icon: ReceiptText, href: '/admin/invoices' },
        { label: 'Total Scan AI', value: counts.ai_scans, icon: ScanLine, href: '/admin/ai-logs' },
    ];

    return (
        <>
            <Head title="Status Sistem" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={Server}
                    title="Status Sistem & Konfigurasi"
                    description="Pantau kesehatan layanan utama, integrasi Midtrans & AI Vision, kapasitas data, dan runtime aplikasi."
                    action={
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={refreshing}
                            onClick={handleRefresh}
                            className="h-9 gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                        >
                            <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} />
                            {refreshing ? 'Mengecek...' : 'Cek Ulang Status'}
                        </Button>
                    }
                />

                {/* Overall Health Banner */}
                <div
                    className={cn(
                        'flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between',
                        system.all_healthy
                            ? 'border-primary/30 bg-primary/5'
                            : 'border-destructive/30 bg-destructive/5',
                    )}
                >
                    <div className="flex items-center gap-3">
                        <div
                            className={cn(
                                'flex size-9 shrink-0 items-center justify-center rounded-xl',
                                system.all_healthy
                                    ? 'bg-primary/15 text-primary'
                                    : 'bg-destructive/15 text-destructive',
                            )}
                        >
                            {system.all_healthy ? (
                                <ShieldCheck className="size-5" />
                            ) : (
                                <AlertTriangle className="size-5" />
                            )}
                        </div>
                        <div>
                            <p className="text-sm font-bold">
                                {system.all_healthy
                                    ? 'Semua Layanan Berjalan Normal'
                                    : 'Ada Layanan yang Perlu Diperiksa'}
                            </p>
                            <p className="text-[11px] text-muted-foreground tabular-nums">
                                Pemeriksaan terakhir: {formatDateTime(system.checked_at)} ·{' '}
                                {counts.payment_methods_active} channel bayar aktif ·{' '}
                                {counts.pending_invoices} invoice menunggu
                            </p>
                        </div>
                    </div>
                    <Badge
                        variant="outline"
                        className={cn(
                            'h-7 w-fit gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold uppercase',
                            system.app_env === 'production'
                                ? 'border-primary/30 bg-primary/10 text-primary'
                                : 'border-border bg-background text-foreground',
                        )}
                    >
                        {system.app_env}
                    </Badge>
                </div>

                {/* 6-Column Capacity Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
                    {capacityCards.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.label}
                                href={item.href}
                                className="group px-4 py-3 transition-colors hover:bg-muted/40"
                            >
                                <p className="flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5 truncate">
                                        <Icon className="size-3.5 text-primary" />
                                        {item.label}
                                    </span>
                                    <ArrowUpRight className="size-3 opacity-0 transition-opacity group-hover:opacity-60" />
                                </p>
                                <p className="mt-1 text-xl font-bold tabular-nums">
                                    {formatNumber(item.value)}
                                </p>
                            </Link>
                        );
                    })}
                </div>

                {/* Live Service Checks Grid */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {checks.map((check) => {
                        const Icon = checkIcons[check.key] ?? Server;
                        const isOk = check.status === 'ok';
                        const isWarn = check.status === 'warn';
                        return (
                            <div
                                key={check.key}
                                className="space-y-2.5 rounded-xl border bg-card p-4"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted/40">
                                            <Icon className="size-4 text-primary" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold">{check.name}</p>
                                            <p className="text-[11px] text-muted-foreground">
                                                {check.summary}
                                            </p>
                                        </div>
                                    </div>
                                    <Badge
                                        variant="outline"
                                        className={cn(
                                            'h-5 gap-1 rounded-md px-2 text-[10px] font-semibold',
                                            isOk
                                                ? 'border-primary/30 bg-primary/10 text-primary'
                                                : isWarn
                                                  ? 'border-primary/25 bg-primary/5 text-primary'
                                                  : 'border-destructive/30 bg-destructive/10 text-destructive',
                                        )}
                                    >
                                        {isOk ? (
                                            <CheckCircle2 className="size-2.5" />
                                        ) : isWarn ? (
                                            <AlertTriangle className="size-2.5" />
                                        ) : (
                                            <XCircle className="size-2.5" />
                                        )}
                                        {isOk ? 'Normal' : isWarn ? 'Perlu Cek' : 'Error'}
                                    </Badge>
                                </div>
                                <p className="border-t pt-2 text-[11px] text-muted-foreground tabular-nums">
                                    {check.detail}
                                </p>
                            </div>
                        );
                    })}
                </div>

                {/* Detailed Config Cards */}
                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-3 rounded-xl border bg-card p-4 text-xs">
                        <h2 className="flex items-center gap-1.5 border-b pb-2.5 text-sm font-bold">
                            <CreditCard className="size-4 text-primary" />
                            Integrasi Pembayaran & AI
                        </h2>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Server Key Midtrans</span>
                            <Badge
                                variant="outline"
                                className={cn(
                                    'h-5 gap-1 rounded-md px-2 text-[10px] font-semibold',
                                    system.midtrans_configured
                                        ? 'border-primary/30 bg-primary/10 text-primary'
                                        : 'border-destructive/30 bg-destructive/10 text-destructive',
                                )}
                            >
                                {system.midtrans_configured ? 'Terkonfigurasi' : 'Belum Diatur'}
                            </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Client Key Midtrans</span>
                            <Badge
                                variant="outline"
                                className={cn(
                                    'h-5 gap-1 rounded-md px-2 text-[10px] font-semibold',
                                    system.midtrans_client_configured
                                        ? 'border-primary/30 bg-primary/10 text-primary'
                                        : 'border-destructive/30 bg-destructive/10 text-destructive',
                                )}
                            >
                                {system.midtrans_client_configured
                                    ? 'Terkonfigurasi'
                                    : 'Belum Diatur'}
                            </Badge>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Mode Midtrans</span>
                            <span className="font-semibold">{system.midtrans_mode}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Merchant ID</span>
                            <span className="font-mono font-semibold">
                                {system.midtrans_merchant_id}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">AI Vision Provider</span>
                            <span className="font-semibold uppercase">{system.ai_provider}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Notifikasi Tersimpan</span>
                            <span className="font-semibold tabular-nums">
                                {formatNumber(counts.notifications)}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-3 rounded-xl border bg-card p-4 text-xs">
                        <h2 className="flex items-center gap-1.5 border-b pb-2.5 text-sm font-bold">
                            <Server className="size-4 text-primary" />
                            Lingkungan & Runtime Aplikasi
                        </h2>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Nama Aplikasi</span>
                            <span className="font-semibold">{system.app_name}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">PHP / Laravel</span>
                            <span className="font-mono font-semibold">
                                {system.php_version} / {system.laravel_version}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Zona Waktu / Debug</span>
                            <span className="font-mono font-medium">
                                {system.timezone} · {system.app_debug ? 'ON' : 'OFF'}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Cache / Session / Queue</span>
                            <span className="font-mono font-medium uppercase">
                                {system.cache_driver} / {system.session_driver} /{' '}
                                {system.queue_driver}
                            </span>
                        </div>
                        <div className="flex justify-between gap-2">
                            <span className="shrink-0 text-muted-foreground">Mail Driver</span>
                            <span className="font-mono font-medium uppercase">
                                {system.mail_mailer}
                            </span>
                        </div>
                        <div className="flex justify-between gap-2">
                            <span className="shrink-0 text-muted-foreground">Cron Tagihan</span>
                            <span className="truncate text-right font-mono text-[11px]">
                                {system.scheduler_command}
                            </span>
                        </div>
                        {system.disk_used_pct !== null && (
                            <div className="space-y-1 border-t pt-2.5">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="text-muted-foreground">Pemakaian Disk</span>
                                    <span className="font-semibold tabular-nums">
                                        {system.disk_used_pct}% terpakai (sisa{' '}
                                        {system.disk_free_gb} GB)
                                    </span>
                                </div>
                                <Progress value={system.disk_used_pct} className="h-1.5" />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
