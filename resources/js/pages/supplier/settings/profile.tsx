import { Head, router } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    Copy,
    CreditCard,
    Info,
    Loader2,
    MapPin,
    Plus,
    Settings,
    ShieldCheck,
    Trash2,
    Truck,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { CurrencyInput } from '@/components/currency-input';
import { MapPicker } from '@/components/map-picker';
import { TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type ShippingRateForm = {
    min_km: string;
    max_km: string;
    price: string;
    label: string;
};

type Props = {
    profile: {
        name: string;
        pic_name: string | null;
        whatsapp: string | null;
        email: string | null;
        supplier_type: string | null;
        address: string | null;
        latitude: number | null;
        longitude: number | null;
        bank_name: string | null;
        bank_account: string | null;
        bank_holder: string | null;
        midtrans_enabled: boolean;
        midtrans_is_production: boolean;
        midtrans_client_key: string | null;
        has_midtrans_server_key: boolean;
        notes: string | null;
    };
    shippingRates: Array<{
        id: number;
        min_km: number;
        max_km: number | null;
        price: number;
        label: string | null;
    }>;
    webhookUrl: string;
};

const defaultRatePresets: ShippingRateForm[] = [
    { min_km: '0', max_km: '1', price: '0', label: 'Dekat (Gratis)' },
    { min_km: '1', max_km: '10', price: '15000', label: 'Dalam Kota' },
    { min_km: '10', max_km: '30', price: '50000', label: 'Menengah' },
    { min_km: '30', max_km: '100', price: '100000', label: 'Luar Kota' },
    { min_km: '100', max_km: '', price: '175000', label: 'Di atas 100 km' },
];

type ProfileTab = 'identity' | 'location' | 'payment' | 'shipping';

export default function SupplierProfileSettings({ profile, shippingRates, webhookUrl }: Props) {
    const [tab, setTab] = useState<ProfileTab>('identity');
    const [saving, setSaving] = useState(false);
    const [copiedWebhook, setCopiedWebhook] = useState(false);

    const copyWebhookUrl = async () => {
        try {
            await navigator.clipboard.writeText(webhookUrl);
            setCopiedWebhook(true);
            toast.success('URL Webhook Midtrans berhasil disalin.');
            setTimeout(() => setCopiedWebhook(false), 2000);
        } catch {
            toast.error('Gagal menyalin URL webhook.');
        }
    };
    const [rates, setRates] = useState<ShippingRateForm[]>(() =>
        shippingRates.map((r) => ({
            min_km: String(r.min_km),
            max_km: r.max_km !== null ? String(r.max_km) : '',
            price: String(r.price),
            label: r.label ?? '',
        })),
    );
    const [form, setForm] = useState({
        name: profile.name ?? '',
        pic_name: profile.pic_name ?? '',
        whatsapp: profile.whatsapp ?? '',
        email: profile.email ?? '',
        supplier_type: profile.supplier_type ?? '',
        address: profile.address ?? '',
        latitude: profile.latitude,
        longitude: profile.longitude,
        bank_name: profile.bank_name ?? '',
        bank_account: profile.bank_account ?? '',
        bank_holder: profile.bank_holder ?? '',
        midtrans_enabled: Boolean(profile.midtrans_enabled),
        midtrans_is_production: Boolean(profile.midtrans_is_production),
        midtrans_client_key: profile.midtrans_client_key ?? '',
        midtrans_server_key: '',
        notes: profile.notes ?? '',
    });

    const hasPin = form.latitude !== null && form.longitude !== null;
    const hasBank = Boolean(form.bank_name && form.bank_account);
    const hasMidtransReady =
        form.midtrans_enabled && (profile.has_midtrans_server_key || form.midtrans_server_key !== '');

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        router.put(
            '/supplier/settings/profile',
            {
                ...form,
                shipping_rates: rates.map((r) => ({
                    min_km: Number(r.min_km || 0),
                    max_km: r.max_km.trim() === '' ? null : Number(r.max_km),
                    price: Number(r.price || 0),
                    label: r.label.trim() === '' ? null : r.label.trim(),
                })),
            },
            {
                preserveScroll: true,
                onFinish: () => setSaving(false),
            },
        );
    };

    return (
        <>
            <Head title="Profil Supplier" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Settings}
                    title="Profil & Pengaturan Supplier"
                    description="Kelola identitas usaha, titik lokasi gudang, metode pembayaran, dan tarif ongkir."
                    action={
                        <Button
                            type="submit"
                            form="supplier-profile-form"
                            disabled={saving}
                            className="h-9 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            {saving && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
                            Simpan Perubahan
                        </Button>
                    }
                />

                {/* Clickable Readiness Status Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setTab('location')}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Lokasi Gudang</p>
                        <p
                            className={cn(
                                'flex items-center gap-1 text-xs font-bold sm:text-sm',
                                hasPin ? 'text-primary' : 'text-amber-600 dark:text-amber-400',
                            )}
                        >
                            {hasPin && <CheckCircle2 className="size-3.5" />}
                            {hasPin ? 'Terpasang' : 'Belum di-pin'}
                        </p>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setTab('payment')}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Rekening Bank</p>
                        <p
                            className={cn(
                                'flex items-center gap-1 text-xs font-bold sm:text-sm',
                                hasBank ? 'text-primary' : 'text-muted-foreground',
                            )}
                        >
                            {hasBank && <CheckCircle2 className="size-3.5" />}
                            {hasBank ? form.bank_name : 'Belum diisi'}
                        </p>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setTab('payment')}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Midtrans Online</p>
                        <p
                            className={cn(
                                'flex items-center gap-1 text-xs font-bold sm:text-sm',
                                hasMidtransReady ? 'text-primary' : 'text-muted-foreground',
                            )}
                        >
                            {hasMidtransReady && <CheckCircle2 className="size-3.5" />}
                            {hasMidtransReady
                                ? form.midtrans_is_production
                                    ? 'Aktif (Live)'
                                    : 'Aktif (Sandbox)'
                                : 'Nonaktif'}
                        </p>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setTab('shipping')}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Tarif Ongkir</p>
                        <p className="text-xs font-bold tabular-nums sm:text-sm">
                            {rates.length > 0 ? `${rates.length} rentang` : 'Otomatis'}
                        </p>
                    </Button>
                </div>

                <form id="supplier-profile-form" onSubmit={submit}>
                    <Tabs
                        value={tab}
                        onValueChange={(v) => setTab(v as ProfileTab)}
                        className="space-y-3.5"
                    >
                        <div className="overflow-x-auto pb-0.5">
                            <TabsList className="inline-flex h-10 w-max min-w-full rounded-xl sm:min-w-0">
                                <TabsTrigger value="identity" className="gap-1.5 rounded-lg px-3.5 text-xs">
                                    <Truck className="size-3.5" />
                                    Identitas Usaha
                                </TabsTrigger>
                                <TabsTrigger value="location" className="gap-1.5 rounded-lg px-3.5 text-xs">
                                    <MapPin className="size-3.5" />
                                    Lokasi &amp; Peta
                                </TabsTrigger>
                                <TabsTrigger value="payment" className="gap-1.5 rounded-lg px-3.5 text-xs">
                                    <CreditCard className="size-3.5" />
                                    Pembayaran
                                </TabsTrigger>
                                <TabsTrigger value="shipping" className="gap-1.5 rounded-lg px-3.5 text-xs">
                                    <Truck className="size-3.5" />
                                    Tarif Ongkir ({rates.length})
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        {/* TAB 1: IDENTITAS */}
                        <TabsContent value="identity" className="mt-0">
                            <Card className="gap-0 rounded-2xl py-0 shadow-none">
                                <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                                        <Truck className="size-4 text-primary" />
                                        Identitas Usaha Supplier
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3.5 p-4">
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Nama Usaha Supplier</Label>
                                            <Input
                                                value={form.name}
                                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                                className="h-10 rounded-xl"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Kategori Supplier</Label>
                                            <Input
                                                value={form.supplier_type}
                                                onChange={(e) => setForm({ ...form, supplier_type: e.target.value })}
                                                placeholder="Sembako, Minuman, Kemasan..."
                                                className="h-10 rounded-xl"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid gap-3 sm:grid-cols-3">
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Nama PIC</Label>
                                            <Input
                                                value={form.pic_name}
                                                onChange={(e) => setForm({ ...form, pic_name: e.target.value })}
                                                className="h-10 rounded-xl"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">No. WhatsApp</Label>
                                            <Input
                                                value={form.whatsapp}
                                                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                                                placeholder="0812xxxxxxxx"
                                                className="h-10 rounded-xl"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Email</Label>
                                            <Input
                                                type="email"
                                                value={form.email}
                                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                                                className="h-10 rounded-xl"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Alamat Gudang / Usaha</Label>
                                        <Textarea
                                            value={form.address}
                                            onChange={(e) => setForm({ ...form, address: e.target.value })}
                                            rows={2}
                                            className="rounded-xl"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Catatan Pengiriman / Operasional</Label>
                                        <Textarea
                                            value={form.notes}
                                            onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                            placeholder="Mis. Jadwal kirim Senin–Sabtu, minimal order..."
                                            rows={2}
                                            className="rounded-xl"
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* TAB 2: LOKASI & PETA */}
                        <TabsContent value="location" className="mt-0">
                            <Card className="gap-0 rounded-2xl py-0 shadow-none">
                                <CardHeader className="flex flex-row items-center justify-between gap-2 border-b px-4 py-3 [.border-b]:pb-3">
                                    <div className="flex items-center gap-2">
                                        <MapPin className="size-4 text-primary" />
                                        <CardTitle className="text-sm font-semibold">
                                            Titik Lokasi Gudang
                                        </CardTitle>
                                    </div>
                                    <Badge
                                        variant="secondary"
                                        className={
                                            hasPin
                                                ? 'h-5 rounded-md bg-primary/15 px-2 text-[10px] text-primary'
                                                : 'h-5 rounded-md px-2 text-[10px] text-muted-foreground'
                                        }
                                    >
                                        {hasPin ? 'Terpasang' : 'Belum Dipilih'}
                                    </Badge>
                                </CardHeader>
                                <CardContent className="space-y-3 p-4">
                                    <p className="text-xs text-muted-foreground">
                                        Digunakan untuk menghitung jarak pengiriman dan ongkir otomatis ke setiap toko langganan.
                                    </p>
                                    <MapPicker
                                        value={{ latitude: form.latitude, longitude: form.longitude }}
                                        onChange={(coords) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                latitude: coords.latitude,
                                                longitude: coords.longitude,
                                            }))
                                        }
                                        heightClass="h-80 lg:h-[420px]"
                                    />
                                    {hasPin && (
                                        <p className="font-mono text-[11px] text-muted-foreground">
                                            Koordinat: {form.latitude?.toFixed(6)}, {form.longitude?.toFixed(6)}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* TAB 3: PEMBAYARAN */}
                        <TabsContent value="payment" className="mt-0 space-y-3.5">
                            <Card className="gap-0 rounded-2xl py-0 shadow-none">
                                <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                                        <CreditCard className="size-4 text-primary" />
                                        Rekening Bank (Transfer Manual)
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="grid gap-3 p-4 sm:grid-cols-3">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Nama Bank</Label>
                                        <Input
                                            value={form.bank_name}
                                            onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                                            placeholder="BCA, Mandiri, BRI..."
                                            className="h-10 rounded-xl"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">No. Rekening</Label>
                                        <Input
                                            value={form.bank_account}
                                            onChange={(e) => setForm({ ...form, bank_account: e.target.value })}
                                            className="h-10 rounded-xl font-mono"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Atas Nama</Label>
                                        <Input
                                            value={form.bank_holder}
                                            onChange={(e) => setForm({ ...form, bank_holder: e.target.value })}
                                            className="h-10 rounded-xl"
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="gap-0 rounded-2xl py-0 shadow-none">
                                <CardHeader className="flex flex-row items-center justify-between gap-2 border-b px-4 py-3 [.border-b]:pb-3">
                                    <div className="flex items-center gap-2">
                                        <ShieldCheck className="size-4 text-primary" />
                                        <CardTitle className="text-sm font-semibold">
                                            Midtrans Payment Gateway (Opsional)
                                        </CardTitle>
                                    </div>
                                    <Switch
                                        checked={form.midtrans_enabled}
                                        onCheckedChange={(checked) =>
                                            setForm({ ...form, midtrans_enabled: checked })
                                        }
                                    />
                                </CardHeader>
                                <CardContent className="space-y-3 p-4">
                                    <p className="text-xs text-muted-foreground">
                                        Aktifkan agar toko langganan bisa membayar PO secara non-tunai (QRIS, Virtual Account, E-Wallet) langsung ke akun Midtrans Anda. Server Key dienkripsi dan tidak pernah ditampilkan kembali.
                                    </p>
                                    {form.midtrans_enabled && (
                                        <div className="space-y-3 pt-1">
                                            <div className="flex items-center justify-between rounded-xl border bg-muted/20 px-3 py-2.5">
                                                <div>
                                                    <p className="text-xs font-semibold">Mode Production</p>
                                                    <p className="text-[11px] text-muted-foreground">
                                                        Nonaktif = Sandbox (uji coba).
                                                    </p>
                                                </div>
                                                <Switch
                                                    checked={form.midtrans_is_production}
                                                    onCheckedChange={(checked) =>
                                                        setForm({ ...form, midtrans_is_production: checked })
                                                    }
                                                />
                                            </div>
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <div className="space-y-1.5">
                                                    <Label className="text-xs">Client Key</Label>
                                                    <Input
                                                        value={form.midtrans_client_key}
                                                        onChange={(e) =>
                                                            setForm({ ...form, midtrans_client_key: e.target.value })
                                                        }
                                                        placeholder="SB-Mid-client-..."
                                                        className="h-10 rounded-xl font-mono text-xs"
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <Label className="text-xs">
                                                        Server Key{' '}
                                                        {profile.has_midtrans_server_key && (
                                                            <span className="font-normal text-primary">(Tersimpan)</span>
                                                        )}
                                                    </Label>
                                                    <Input
                                                        type="password"
                                                        value={form.midtrans_server_key}
                                                        onChange={(e) =>
                                                            setForm({ ...form, midtrans_server_key: e.target.value })
                                                        }
                                                        placeholder={
                                                            profile.has_midtrans_server_key
                                                                ? 'Kosongkan jika tidak ingin mengganti'
                                                                : 'SB-Mid-server-...'
                                                        }
                                                        className="h-10 rounded-xl font-mono text-xs"
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-2 rounded-xl border border-primary/25 bg-primary/5 p-3">
                                                <div className="flex items-start gap-2">
                                                    <Info className="mt-0.5 size-4 shrink-0 text-primary" />
                                                    <div className="space-y-0.5 text-xs">
                                                        <p className="font-semibold text-foreground">
                                                            Wajib: Tambahkan Payment Notification URL (Webhook)
                                                        </p>
                                                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                                                            Salin URL di bawah ini lalu tempelkan ke{' '}
                                                            <strong className="text-foreground">
                                                                Dashboard Midtrans → Settings → Configuration → Payment Notification URL
                                                            </strong>{' '}
                                                            agar status pembayaran pesanan otomatis berubah menjadi{' '}
                                                            <strong className="text-foreground">Lunas</strong>.
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Input
                                                        readOnly
                                                        value={webhookUrl}
                                                        className="h-9 flex-1 rounded-lg bg-background font-mono text-[11px]"
                                                    />
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={copyWebhookUrl}
                                                        className="h-9 shrink-0 gap-1.5 rounded-lg bg-background px-3 text-xs font-medium"
                                                    >
                                                        {copiedWebhook ? (
                                                            <>
                                                                <Check className="size-3.5 text-primary" />
                                                                Disalin
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy className="size-3.5" />
                                                                Salin URL
                                                            </>
                                                        )}
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* TAB 4: TARIF ONGKIR */}
                        <TabsContent value="shipping" className="mt-0">
                            <Card className="gap-0 rounded-2xl py-0 shadow-none">
                                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b px-4 py-3 [.border-b]:pb-3">
                                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                                        <Truck className="size-4 text-primary" />
                                        Tarif Ongkir Berdasarkan Jarak
                                    </CardTitle>
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-8 rounded-lg text-xs"
                                            onClick={() => setRates(defaultRatePresets)}
                                        >
                                            Isi Contoh
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="h-8 gap-1 rounded-lg bg-primary text-xs font-semibold text-primary-foreground"
                                            onClick={() =>
                                                setRates((prev) => {
                                                    const lastMax = prev[prev.length - 1]?.max_km ?? '0';
                                                    return [
                                                        ...prev,
                                                        { min_km: lastMax || '0', max_km: '', price: '0', label: '' },
                                                    ];
                                                })
                                            }
                                        >
                                            <Plus className="size-3.5" />
                                            Tambah Rentang
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-3 p-4">
                                    <p className="text-xs text-muted-foreground">
                                        Isi ongkir <strong>0</strong> untuk <strong>Gratis Ongkir</strong>, dan kosongkan <strong>Max km</strong> untuk tarif &ldquo;di atas X km&rdquo;. Jika dikosongkan semua, sistem memakai tarif dasar otomatis.
                                    </p>

                                    {rates.length === 0 ? (
                                        <div className="rounded-xl border border-dashed py-8 text-center text-xs text-muted-foreground">
                                            Belum ada tarif khusus — memakai tarif dasar otomatis (Rp 10.000 ≤ 2 km + Rp 2.500/km).
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {rates.map((rate, idx) => (
                                                <div
                                                    key={idx}
                                                    className="grid grid-cols-12 items-end gap-2 rounded-xl border bg-muted/20 p-2.5"
                                                >
                                                    <div className="col-span-3 space-y-1 sm:col-span-2">
                                                        <Label className="text-[10px]">Min (km)</Label>
                                                        <Input
                                                            type="number"
                                                            step="0.1"
                                                            min={0}
                                                            value={rate.min_km}
                                                            onChange={(e) =>
                                                                setRates((prev) =>
                                                                    prev.map((r, i) =>
                                                                        i === idx ? { ...r, min_km: e.target.value } : r,
                                                                    ),
                                                                )
                                                            }
                                                            className="h-9 rounded-lg bg-background text-xs tabular-nums"
                                                            required
                                                        />
                                                    </div>
                                                    <div className="col-span-3 space-y-1 sm:col-span-2">
                                                        <Label className="text-[10px]">Max (km)</Label>
                                                        <Input
                                                            type="number"
                                                            step="0.1"
                                                            min={0}
                                                            value={rate.max_km}
                                                            placeholder="∞"
                                                            onChange={(e) =>
                                                                setRates((prev) =>
                                                                    prev.map((r, i) =>
                                                                        i === idx ? { ...r, max_km: e.target.value } : r,
                                                                    ),
                                                                )
                                                            }
                                                            className="h-9 rounded-lg bg-background text-xs tabular-nums"
                                                        />
                                                    </div>
                                                    <div className="col-span-5 space-y-1 sm:col-span-3">
                                                        <Label className="text-[10px]">
                                                            Ongkir (Rp) {Number(rate.price || 0) === 0 ? '· Gratis' : ''}
                                                        </Label>
                                                        <CurrencyInput
                                                            value={rate.price}
                                                            onValueChange={(raw) =>
                                                                setRates((prev) =>
                                                                    prev.map((r, i) =>
                                                                        i === idx ? { ...r, price: raw } : r,
                                                                    ),
                                                                )
                                                            }
                                                            className="h-9 rounded-lg bg-background text-xs"
                                                        />
                                                    </div>
                                                    <div className="col-span-10 space-y-1 sm:col-span-4">
                                                        <Label className="text-[10px]">Label (Opsional)</Label>
                                                        <Input
                                                            value={rate.label}
                                                            placeholder="Mis. Gratis Area Dekat"
                                                            onChange={(e) =>
                                                                setRates((prev) =>
                                                                    prev.map((r, i) =>
                                                                        i === idx ? { ...r, label: e.target.value } : r,
                                                                    ),
                                                                )
                                                            }
                                                            className="h-9 rounded-lg bg-background text-xs"
                                                        />
                                                    </div>
                                                    <div className="col-span-2 flex justify-end sm:col-span-1">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-9 rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                            onClick={() =>
                                                                setRates((prev) => prev.filter((_, i) => i !== idx))
                                                            }
                                                        >
                                                            <Trash2 className="size-3.5" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            ))}

                                            <div className="flex flex-wrap gap-1.5 pt-2">
                                                {rates.map((r, idx) => (
                                                    <Badge key={idx} variant="secondary" className="h-6 rounded-md px-2 text-[10px] font-medium tabular-nums">
                                                        {r.max_km ? `${r.min_km}–${r.max_km} km` : `> ${r.min_km} km`}
                                                        {' · '}
                                                        {Number(r.price || 0) === 0
                                                            ? 'Gratis'
                                                            : formatRupiah(Number(r.price))}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>

                    <div className="mt-4 flex justify-end">
                        <Button
                            type="submit"
                            disabled={saving}
                            className="h-10 w-full rounded-xl bg-primary px-6 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:w-auto"
                        >
                            {saving && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                            Simpan Semua Pengaturan
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}
