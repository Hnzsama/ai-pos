import { Head, router } from '@inertiajs/react';
import {
    ImagePlus,
    Loader2,
    MapPin,
    ReceiptText,
    Settings,
    Store,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MapPicker } from '@/components/map-picker';
import { TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';

type Props = {
    store: {
        name: string;
        owner_name: string | null;
        phone: string | null;
        email: string | null;
        address: string | null;
        latitude: number | null;
        longitude: number | null;
        receipt_footer: string | null;
        default_tax_rate: number;
        logo_url: string | null;
    } | null;
};

export default function TenantStoreSettings({ store }: Props) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [saving, setSaving] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(store?.logo_url ?? null);

    const [form, setForm] = useState({
        name: store?.name ?? '',
        owner_name: store?.owner_name ?? '',
        phone: store?.phone ?? '',
        email: store?.email ?? '',
        address: store?.address ?? '',
        latitude: store?.latitude ?? null,
        longitude: store?.longitude ?? null,
        receipt_footer: store?.receipt_footer ?? '',
        default_tax_rate: String(store?.default_tax_rate ?? 0),
        logo: null as File | null,
    });

    useEffect(() => {
        if (!form.logo) {
            setPreviewUrl(store?.logo_url ?? null);
            return;
        }
        const objectUrl = URL.createObjectURL(form.logo);
        setPreviewUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [form.logo, store?.logo_url]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const fd = new FormData();
        fd.append('name', form.name);
        fd.append('owner_name', form.owner_name);
        fd.append('phone', form.phone);
        fd.append('email', form.email);
        fd.append('address', form.address);
        if (form.latitude !== null) fd.append('latitude', String(form.latitude));
        if (form.longitude !== null) fd.append('longitude', String(form.longitude));
        fd.append('receipt_footer', form.receipt_footer);
        fd.append('default_tax_rate', form.default_tax_rate);
        if (form.logo) fd.append('logo', form.logo);

        setSaving(true);
        router.post('/tenant/settings/store', fd, {
            onFinish: () => setSaving(false),
        });
    };

    const hasPin = form.latitude !== null && form.longitude !== null;

    return (
        <>
            <Head title="Pengaturan Toko" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Settings}
                    title="Pengaturan Toko"
                    description="Atur identitas toko, titik lokasi peta, pajak default, dan teks kaki struk."
                    action={
                        <Button
                            type="submit"
                            form="store-settings-form"
                            disabled={saving}
                            className="h-9 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            {saving && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
                            Simpan Perubahan
                        </Button>
                    }
                />

                <form
                    id="store-settings-form"
                    onSubmit={submit}
                    className="grid gap-3.5 lg:grid-cols-12"
                >
                    {/* Left Column: Identity + Receipt */}
                    <div className="space-y-3.5 lg:col-span-7">
                        <Card className="gap-0 py-0 shadow-none">
                            <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                                    <Store className="size-4 text-primary" />
                                    Identitas Toko
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3.5 p-4">
                                {/* Logo Picker */}
                                <div className="flex items-center gap-3.5 rounded-xl border bg-muted/20 p-3">
                                    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-background">
                                        {previewUrl ? (
                                            <img
                                                src={previewUrl}
                                                alt="Logo toko"
                                                className="size-full object-cover"
                                            />
                                        ) : (
                                            <Store className="size-6 text-muted-foreground" />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <div>
                                            <p className="text-xs font-semibold">Logo Toko</p>
                                            <p className="text-[11px] text-muted-foreground">
                                                Tampil di struk & profil toko (JPG/PNG, maks 2 MB).
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) =>
                                                    setForm({
                                                        ...form,
                                                        logo: e.target.files?.[0] ?? null,
                                                    })
                                                }
                                            />
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="h-8 gap-1.5 rounded-lg text-xs"
                                                onClick={() => fileInputRef.current?.click()}
                                            >
                                                <ImagePlus className="size-3.5" />
                                                {previewUrl ? 'Ganti Logo' : 'Pilih Logo'}
                                            </Button>
                                            {form.logo && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 gap-1 rounded-lg px-2 text-xs text-muted-foreground"
                                                    onClick={() => {
                                                        setForm({ ...form, logo: null });
                                                        if (fileInputRef.current) {
                                                            fileInputRef.current.value = '';
                                                        }
                                                    }}
                                                >
                                                    <X className="size-3.5" />
                                                    Batal
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Nama Toko</Label>
                                        <Input
                                            value={form.name}
                                            onChange={(e) =>
                                                setForm({ ...form, name: e.target.value })
                                            }
                                            className="h-10 rounded-xl"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Nama Pemilik</Label>
                                        <Input
                                            value={form.owner_name}
                                            onChange={(e) =>
                                                setForm({ ...form, owner_name: e.target.value })
                                            }
                                            className="h-10 rounded-xl"
                                        />
                                    </div>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">No. WhatsApp Toko</Label>
                                        <Input
                                            value={form.phone}
                                            onChange={(e) =>
                                                setForm({ ...form, phone: e.target.value })
                                            }
                                            placeholder="0812xxxxxxxx"
                                            className="h-10 rounded-xl"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Email Toko (Opsional)</Label>
                                        <Input
                                            type="email"
                                            value={form.email}
                                            onChange={(e) =>
                                                setForm({ ...form, email: e.target.value })
                                            }
                                            placeholder="toko@contoh.com"
                                            className="h-10 rounded-xl"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs">Alamat Lengkap Toko</Label>
                                    <Textarea
                                        value={form.address}
                                        onChange={(e) =>
                                            setForm({ ...form, address: e.target.value })
                                        }
                                        rows={2}
                                        placeholder="Jalan, nomor, kecamatan, kota"
                                        className="rounded-xl"
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="gap-0 py-0 shadow-none">
                            <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                                    <ReceiptText className="size-4 text-primary" />
                                    Kasir & Struk Digital
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3.5 p-4">
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <div className="space-y-1.5 sm:col-span-1">
                                        <Label className="text-xs">Pajak Default (%)</Label>
                                        <Input
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="0.1"
                                            value={form.default_tax_rate}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    default_tax_rate: e.target.value,
                                                })
                                            }
                                            className="h-10 rounded-xl tabular-nums"
                                        />
                                        <p className="text-[10px] text-muted-foreground">
                                            Isi 0 jika tanpa pajak.
                                        </p>
                                    </div>
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <Label className="text-xs">Catatan Kaki Struk</Label>
                                        <Textarea
                                            value={form.receipt_footer}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    receipt_footer: e.target.value,
                                                })
                                            }
                                            rows={2}
                                            placeholder="Terima kasih sudah berbelanja!"
                                            className="rounded-xl"
                                        />
                                    </div>
                                </div>

                                <Separator />

                                <div className="rounded-xl border border-dashed bg-muted/20 p-3 text-center">
                                    <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                                        Pratinjau Kaki Struk
                                    </p>
                                    <p className="mt-1 text-xs font-medium">
                                        {form.name || 'Nama Toko'}
                                    </p>
                                    {form.phone && (
                                        <p className="text-[11px] text-muted-foreground">
                                            WA: {form.phone}
                                        </p>
                                    )}
                                    <p className="mt-1.5 text-[11px] text-muted-foreground italic">
                                        {form.receipt_footer || 'Terima kasih sudah berbelanja!'}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Column: Map Pin */}
                    <Card className="flex flex-col gap-0 py-0 shadow-none lg:col-span-5">
                        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b px-4 py-3 [.border-b]:pb-3">
                            <div className="flex items-center gap-2">
                                <MapPin className="size-4 text-primary" />
                                <CardTitle className="text-sm font-semibold">
                                    Titik Lokasi Toko
                                </CardTitle>
                            </div>
                            <Badge
                                variant="secondary"
                                className={
                                    hasPin
                                        ? 'h-5 rounded-md bg-primary/15 px-2 text-[10px] text-primary '
                                        : 'h-5 rounded-md px-2 text-[10px] text-muted-foreground'
                                }
                            >
                                {hasPin ? 'Terpasang' : 'Belum Dipilih'}
                            </Badge>
                        </CardHeader>
                        <CardContent className="flex flex-1 flex-col justify-between gap-4 p-4">
                            <div className="space-y-2.5">
                                <p className="text-xs text-muted-foreground">
                                    Dipakai untuk menghitung jarak otomatis ke alamat supplier.
                                </p>
                                <MapPicker
                                    value={{
                                        latitude: form.latitude,
                                        longitude: form.longitude,
                                    }}
                                    onChange={(coords) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            latitude: coords.latitude,
                                            longitude: coords.longitude,
                                        }))
                                    }
                                    heightClass="h-72 lg:h-[340px]"
                                />
                            </div>

                            <Button
                                type="submit"
                                disabled={saving}
                                className="h-10 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                {saving && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                                Simpan Pengaturan Toko
                            </Button>
                        </CardContent>
                    </Card>
                </form>
            </div>
        </>
    );
}
