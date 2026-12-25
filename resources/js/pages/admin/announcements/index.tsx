import { Head, router } from '@inertiajs/react';
import {
    Bell,
    CheckCircle2,
    Clock,
    Megaphone,
    Search,
    Send,
    Store,
    Truck,
    Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { formatDateTime, formatNumber } from '@/lib/format';

type AnnouncementRow = {
    title: string;
    message: string;
    recipients: number;
    tenant_recipients: number;
    supplier_recipients: number;
    read_count: number;
    read_rate: number;
    sent_at: string;
};

type Props = {
    announcements: AnnouncementRow[];
    activeTenantCount: number;
    activeSupplierCount: number;
    summary: {
        total_broadcasts: number;
        total_recipients: number;
        total_read: number;
        read_rate: number;
    };
};

const quickTemplates = [
    {
        label: 'Maintenance',
        title: 'Jadwal Pemeliharaan Sistem',
        message:
            'Akan dilakukan pemeliharaan sistem untuk peningkatan performa. Mohon simpan transaksi penting sebelumnya.',
    },
    {
        label: 'Fitur Baru',
        title: 'Pembaruan Fitur Inventrack',
        message:
            'Kami telah merilis peningkatan fitur terbaru untuk mempercepat transaksi dan pencatatan stok Anda.',
    },
    {
        label: 'Info Tagihan',
        title: 'Pengingat Perpanjangan Paket AI',
        message:
            'Pastikan paket AI Camera Anda tetap aktif agar proses barang masuk otomatis tidak terganggu.',
    },
];

export default function AdminAnnouncementsIndex({
    announcements,
    activeTenantCount,
    activeSupplierCount,
    summary,
}: Props) {
    const [target, setTarget] = useState<'all' | 'tenant' | 'supplier'>('all');
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [search, setSearch] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [sending, setSending] = useState(false);

    const totalActiveCount = activeTenantCount + activeSupplierCount;
    const targetCount =
        target === 'tenant'
            ? activeTenantCount
            : target === 'supplier'
              ? activeSupplierCount
              : totalActiveCount;

    const targetLabel =
        target === 'tenant'
            ? `${formatNumber(activeTenantCount)} tenant`
            : target === 'supplier'
              ? `${formatNumber(activeSupplierCount)} supplier`
              : `${formatNumber(activeTenantCount)} tenant · ${formatNumber(activeSupplierCount)} supplier`;

    const filteredAnnouncements = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return announcements;
        return announcements.filter(
            (a) => a.title.toLowerCase().includes(q) || a.message.toLowerCase().includes(q),
        );
    }, [announcements, search]);

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !message.trim() || targetCount === 0) return;
        setConfirmOpen(true);
    };

    const sendBroadcast = () => {
        setSending(true);
        router.post(
            '/admin/announcements',
            { target, title: title.trim(), message: message.trim() },
            {
                onSuccess: () => {
                    setTitle('');
                    setMessage('');
                    setConfirmOpen(false);
                },
                onFinish: () => setSending(false),
            },
        );
    };

    return (
        <>
            <Head title="Pengumuman & Broadcast" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={Megaphone}
                    title="Pengumuman & Broadcast"
                    description="Kirim informasi maintenance, pembaruan fitur, atau promo ke tenant toko dan supplier grosir."
                />

                {/* 4-Column KPI Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card lg:grid-cols-4 lg:divide-y-0">
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Megaphone className="size-3.5 text-primary" />
                            Total Broadcast
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.total_broadcasts)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Riwayat terkirim</p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Users className="size-3.5 text-primary" />
                            Total Notifikasi
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.total_recipients)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Akumulasi penerima</p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <CheckCircle2 className="size-3.5 text-primary" />
                            Rasio Dibaca
                        </p>
                        <p className="mt-1 text-xl font-bold text-primary tabular-nums">
                            {summary.read_rate}%
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            {formatNumber(summary.total_read)} sudah dibuka
                        </p>
                    </div>
                    <div className="bg-primary/5 px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Users className="size-3.5 text-primary" />
                            Target Aktif
                        </p>
                        <p className="mt-1 text-xl font-bold text-primary tabular-nums">
                            {formatNumber(totalActiveCount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground tabular-nums">
                            {formatNumber(activeTenantCount)} tenant ·{' '}
                            {formatNumber(activeSupplierCount)} supplier
                        </p>
                    </div>
                </div>

                {/* Main Content Grid */}
                <div className="grid gap-4 lg:grid-cols-12">
                    {/* Composer */}
                    <div className="space-y-4 lg:col-span-5">
                        <form
                            onSubmit={handleFormSubmit}
                            className="space-y-3.5 rounded-xl border bg-card p-4"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                                <h2 className="flex items-center gap-1.5 text-sm font-bold">
                                    <Send className="size-4 text-primary" />
                                    Kirim Broadcast Baru
                                </h2>
                                <Badge
                                    variant="outline"
                                    className="h-6 gap-1 rounded-lg border-primary/25 bg-primary/10 px-2 text-[10px] font-semibold text-primary tabular-nums"
                                >
                                    <Users className="size-3" />
                                    {targetLabel}
                                </Badge>
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs">Target Penerima</Label>
                                <Select
                                    value={target}
                                    onValueChange={(v) =>
                                        setTarget(v as 'all' | 'tenant' | 'supplier')
                                    }
                                >
                                    <SelectTrigger className="h-9 rounded-lg text-xs">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">
                                            Semua Akun ({formatNumber(totalActiveCount)})
                                        </SelectItem>
                                        <SelectItem value="tenant">
                                            Tenant Toko saja ({formatNumber(activeTenantCount)})
                                        </SelectItem>
                                        <SelectItem value="supplier">
                                            Supplier Grosir saja ({formatNumber(activeSupplierCount)})
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1.5">
                                <p className="text-[11px] font-medium text-muted-foreground">
                                    Template Cepat
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {quickTemplates.map((tpl) => (
                                        <Button
                                            key={tpl.label}
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="h-7 rounded-lg px-2.5 text-[11px]"
                                            onClick={() => {
                                                setTitle(tpl.title);
                                                setMessage(tpl.message);
                                            }}
                                        >
                                            {tpl.label}
                                        </Button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="ann-title" className="text-xs">
                                        Judul Pengumuman
                                    </Label>
                                    <span className="text-[10px] text-muted-foreground tabular-nums">
                                        {title.length}/120
                                    </span>
                                </div>
                                <Input
                                    id="ann-title"
                                    required
                                    maxLength={120}
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Contoh: Pembaruan Fitur Multi-Satuan POS"
                                    className="rounded-lg text-xs"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="ann-msg" className="text-xs">
                                        Isi Pesan
                                    </Label>
                                    <span className="text-[10px] text-muted-foreground tabular-nums">
                                        {message.length}/1000
                                    </span>
                                </div>
                                <Textarea
                                    id="ann-msg"
                                    required
                                    maxLength={1000}
                                    rows={4}
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    placeholder="Tulis pesan pengumuman yang jelas dan ringkas..."
                                    className="rounded-lg text-xs"
                                />
                            </div>

                            <Button
                                type="submit"
                                disabled={sending || targetCount === 0}
                                className="h-10 w-full gap-1.5 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                <Send className="size-3.5" />
                                {sending
                                    ? 'Mengirim...'
                                    : `Kirim ke ${formatNumber(targetCount)} Penerima Aktif`}
                            </Button>
                        </form>

                        {/* Live Notification Preview */}
                        <div className="space-y-2.5 rounded-xl border border-dashed bg-muted/20 p-4">
                            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                                <Bell className="size-3.5 text-primary" />
                                Pratinjau di Notifikasi Penerima
                            </p>
                            <div className="rounded-xl border bg-card p-3 shadow-xs">
                                <div className="flex items-start gap-2.5">
                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Megaphone className="size-4" />
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-0.5">
                                        <p className="truncate text-xs font-bold">
                                            {title.trim() || 'Judul pengumuman akan tampil di sini'}
                                        </p>
                                        <p className="line-clamp-3 text-[11px] leading-relaxed text-muted-foreground">
                                            {message.trim() ||
                                                'Isi pesan pengumuman yang diterima di ikon lonceng aplikasi.'}
                                        </p>
                                        <p className="pt-1 text-[10px] text-muted-foreground">
                                            Baru saja · Sistem
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* History */}
                    <div className="flex flex-col overflow-hidden rounded-xl border bg-card lg:col-span-7">
                        <div className="flex flex-col gap-2 border-b bg-muted/20 p-3 sm:flex-row sm:items-center sm:justify-between">
                            <h2 className="text-sm font-bold">
                                Riwayat Pengumuman ({filteredAnnouncements.length})
                            </h2>
                            <div className="relative w-full sm:w-60">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari riwayat..."
                                    className="h-8 rounded-lg pl-8 text-xs"
                                />
                            </div>
                        </div>

                        {filteredAnnouncements.length === 0 ? (
                            <div className="p-6">
                                <TenantEmptyState
                                    icon={Megaphone}
                                    title="Belum ada pengumuman"
                                    description="Broadcast yang Anda kirim akan tercatat di sini beserta rasio bacanya."
                                />
                            </div>
                        ) : (
                            <div className="divide-y">
                                {filteredAnnouncements.map((a, idx) => (
                                    <div
                                        key={`${a.title}-${a.sent_at}-${idx}`}
                                        className="space-y-2 p-4 transition-colors hover:bg-muted/20"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                <p className="text-sm font-bold">{a.title}</p>
                                                <p className="flex items-center gap-1 text-[10px] text-muted-foreground tabular-nums">
                                                    <Clock className="size-3" />
                                                    {formatDateTime(a.sent_at)}
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                {a.tenant_recipients > 0 && (
                                                    <Badge
                                                        variant="outline"
                                                        className="h-5 gap-1 rounded-md border-primary/25 bg-primary/10 px-2 text-[10px] font-semibold text-primary tabular-nums"
                                                    >
                                                        <Store className="size-2.5" />
                                                        {formatNumber(a.tenant_recipients)} tenant
                                                    </Badge>
                                                )}
                                                {a.supplier_recipients > 0 && (
                                                    <Badge
                                                        variant="outline"
                                                        className="h-5 gap-1 rounded-md border-border bg-muted/50 px-2 text-[10px] font-semibold text-foreground tabular-nums"
                                                    >
                                                        <Truck className="size-2.5" />
                                                        {formatNumber(a.supplier_recipients)} supplier
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>

                                        <p className="text-xs leading-relaxed text-muted-foreground">
                                            {a.message}
                                        </p>

                                        <div className="flex items-center gap-2.5 pt-1">
                                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className="h-full rounded-full bg-primary transition-all"
                                                    style={{ width: `${Math.min(100, a.read_rate)}%` }}
                                                />
                                            </div>
                                            <span className="shrink-0 text-[10px] font-medium text-muted-foreground tabular-nums">
                                                {formatNumber(a.read_count)}/{formatNumber(a.recipients)}{' '}
                                                dibaca ({a.read_rate}%)
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Confirm Broadcast */}
            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Kirim Pengumuman Sekarang?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Pesan <strong>"{title}"</strong> akan langsung dikirim ke{' '}
                            <strong>{targetLabel}</strong> aktif dan muncul di ikon notifikasi
                            mereka.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-xl">Batal</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={sending}
                            className="rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                            onClick={sendBroadcast}
                        >
                            {sending ? 'Mengirim...' : 'Ya, Kirim Broadcast'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
