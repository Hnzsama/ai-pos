import { Link } from '@inertiajs/react';
import { PublicSeo } from '@/components/public-seo';
import {
    AlertTriangle,
    ArrowRight,
    BarChart3,
    Camera,
    CheckCircle2,
    ClipboardCheck,
    CreditCard,
    MapPin,
    MessageCircle,
    Package,
    ReceiptText,
    ShieldCheck,
    ShoppingCart,
    Sparkles,
    Store,
    Truck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PublicLayout from '@/layouts/public-layout';
import { register } from '@/routes';

const coreFeatures = [
    {
        icon: Camera,
        title: 'AI Camera Stock Recognition',
        tag: 'Unggulan',
        outcome: 'Restok hingga 5× lebih cepat',
        description:
            'Foto tumpukan barang masuk atau keluar sekaligus. AI otomatis mengenali produk terhadap katalog dan mengisi keranjang restok secara instan.',
    },
    {
        icon: ShoppingCart,
        title: 'Kasir POS Mobile-First',
        tag: 'Kasir',
        outcome: 'Rata-rata checkout 18 detik',
        description:
            'Nyaman dipakai satu tangan di HP maupun tablet. Mendukung multi-satuan jual, diskon nominal/persen, pajak, kembalian otomatis, dan struk PDF 80mm.',
    },
    {
        icon: Package,
        title: 'Multi-Satuan & Pecahan',
        tag: 'Inventori',
        outcome: '1 SKU untuk ecer & grosir',
        description:
            'Jual 1 sachet, 1 renceng (×10), 1 dus (×120), atau ½ kg (×0.5) dari satu produk yang sama. Stok dasar terpotong akurat sesuai konversi.',
    },
    {
        icon: AlertTriangle,
        title: 'Alert Stok Kritikal Otomatis',
        tag: 'Otomasi',
        outcome: 'Cegah kehabisan stok laris',
        description:
            'Notifikasi real-time saat stok menyentuh batas minimum, lengkap dengan tombol Restock cepat dan pesan ulang langsung ke WhatsApp supplier.',
    },
    {
        icon: ClipboardCheck,
        title: 'Stok Opname & Kartu Stok',
        tag: 'Akurat',
        outcome: 'Audit transparan permanen',
        description:
            'Audit stok fisik vs sistem lewat alur Draft & Finalize. Setiap mutasi tercatat permanen dengan referensi dan tidak pernah tertimpa diam-diam.',
    },
    {
        icon: BarChart3,
        title: 'Laba Rugi & Margin Historis',
        tag: 'Keuangan',
        outcome: 'Snapshot HPP presisi',
        description:
            'Snapshot HPP & harga jual di setiap transaksi memastikan laporan margin per item, biaya operasional (termasuk PO), dan laba bersih selalu akurat.',
    },
];

const ecosystemSteps = [
    {
        step: '01',
        title: 'Pesan PO dari Katalog',
        desc: 'Toko memilih produk grosir supplier terdaftar beserta satuan kemasan.',
        icon: ShoppingCart,
    },
    {
        step: '02',
        title: 'Ongkir Otomatis (OSRM)',
        desc: 'Jarak gudang ke toko dihitung otomatis dari titik koordinat peta.',
        icon: MapPin,
    },
    {
        step: '03',
        title: 'Cocokkan & Terima Stok',
        desc: 'Saat barang tiba, toko mencocokkan isi per kemasan ke stok toko atau produk baru.',
        icon: Package,
    },
    {
        step: '04',
        title: 'Invoice QR & Pengeluaran',
        desc: 'Invoice PDF terverifikasi QR terbit & pengeluaran PO tercatat otomatis.',
        icon: ReceiptText,
    },
];

const tenantHighlights = [
    'Kasir POS cepat + cetak struk thermal PDF 80mm langsung dari server',
    'Scan AI barang masuk & cocokkan otomatis ke produk toko atau buat produk baru',
    'Kategori & satuan custom toko di luar 36 satuan bawaan',
    'Pesan Purchase Order (PO) ke supplier terdaftar + hitung ongkir jarak otomatis',
    'Supplier manual & template pesan WhatsApp siap kirim untuk supplier belum terdaftar',
    'Pengeluaran otomatis tercatat pada kategori tetap "Pesanan PO"',
    'Laporan laba rugi, margin per produk, metode pembayaran, dan export CSV',
    'Langganan AI langsung via QRIS / Virtual Account tanpa redirect keluar situs',
];

const supplierHighlights = [
    'Katalog grosir lengkap dengan harga grosir, minimal order (MOQ), dan stok gudang',
    'Multi-satuan kemasan dengan info isi per dus/pack agar toko mudah konversi stok',
    'Manajemen pesanan PO masuk dari status Menunggu, Diproses, Dikirim, hingga Selesai',
    'Tarif ongkir fleksibel berdasarkan jarak kilometer di peta (OSRM)',
    'Invoice resmi PDF dengan kode QR verifikasi keaslian publik',
    'Tagihan & pelacakan tempo piutang per toko langganan',
    'Dukungan toko manual via WhatsApp untuk pelanggan yang belum terdaftar',
    'Konfigurasi Midtrans mandiri (VA, QRIS) lengkap dengan panduan URL webhook',
];

const adminHighlights = [
    'Dashboard eksekutif SaaS dengan filter linimasa & metrik MRR real-time',
    'Kelola Tenant Toko, Supplier Grosir, dan daftar Pengguna terpadu',
    'Aktivasi langganan otomatis Midtrans + opsi Assign Manual & Struk PDF',
    'Manajemen Invoice Platform, Laporan SaaS, dan export CSV UTF-8',
    'Atur Paket AI terpisah untuk Tenant maupun Supplier',
    'Konfigurasi Metode Pembayaran Core API & simulasi biaya admin langsung',
    'Broadcast pengumuman ke semua, khusus Tenant, atau khusus Supplier',
    'Monitoring Log Scan AI, Log Aktivitas, dan Status Kesehatan Sistem',
];

const comparisons = [
    {
        aspect: 'Pencatatan Stok Masuk',
        before: 'Catat manual di buku & rawan salah hitung qty',
        after: 'Foto dengan AI Camera, daftar barang terisi otomatis',
    },
    {
        aspect: 'Jual Ecer & Grosir',
        before: 'Harus buat banyak SKU terpisah untuk dus/renceng/sachet',
        after: '1 produk dengan multi-satuan & konversi stok otomatis',
    },
    {
        aspect: 'Kontrol Stok Menipis',
        before: 'Baru sadar habis saat pelanggan sudah mau membeli',
        after: 'Alert stok kritikal otomatis + pesan WA supplier 1 klik',
    },
    {
        aspect: 'Akurasi HPP & Margin',
        before: 'Harga modal berubah membuat laporan lama ikut meleset',
        after: 'Snapshot HPP & harga jual permanen di setiap transaksi',
    },
];

export default function FeaturesPage({ canonicalUrl }: { canonicalUrl?: string }) {
    return (
        <PublicLayout>
            <PublicSeo
                title="Fitur Lengkap — Inventrack"
                description="Jelajahi fitur lengkap Inventrack: AI Camera Stock Recognition, Kasir POS mobile-first, multi-satuan jual, manajemen PO supplier grosir, ongkir otomatis, dan laporan laba rugi akurat."
                canonicalUrl={canonicalUrl}
                keywords="fitur kasir pos, ai stock recognition, multi satuan pos, aplikasi supplier grosir, inventrack"
                jsonLd={canonicalUrl ? {
                    '@context': 'https://schema.org',
                    '@type': 'BreadcrumbList',
                    itemListElement: [
                        { '@type': 'ListItem', position: 1, name: 'Beranda', item: canonicalUrl.replace('/fitur', '/') },
                        { '@type': 'ListItem', position: 2, name: 'Fitur', item: canonicalUrl },
                    ],
                } : undefined}
            />

            {/* Hero */}
            <section className="relative overflow-hidden border-b bg-background">
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.4] dark:opacity-[0.18]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
                        backgroundSize: '44px 44px',
                        maskImage:
                            'radial-gradient(ellipse 75% 70% at 50% 25%, black 30%, transparent 100%)',
                    }}
                />
                <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-64 max-w-3xl rounded-full bg-primary/10 blur-3xl" />

                <div className="relative mx-auto max-w-6xl space-y-6 px-4 py-12 text-center sm:px-6 sm:py-16">
                    <Badge
                        variant="secondary"
                        className="gap-1.5 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                    >
                        <Sparkles className="size-3.5" />
                        Fitur Ekosistem Inventrack
                    </Badge>
                    <h1 className="mx-auto max-w-4xl text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                        Satu Platform untuk Operasional{' '}
                        <span className="text-primary">Toko &amp; Supplier Grosir</span>
                    </h1>
                    <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Dari kasir POS cepat, pencatatan stok masuk berbasis AI Camera, multi-satuan pecahan, hingga pemesanan PO ke supplier dengan ongkir otomatis dan invoice terverifikasi QR.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                        <Button asChild size="sm" className="h-10 rounded-xl px-5">
                            <Link href={register()}>
                                Mulai Gratis Sekarang
                                <ArrowRight className="ml-1.5 size-4" />
                            </Link>
                        </Button>
                        <Button asChild variant="outline" size="sm" className="h-10 rounded-xl px-5">
                            <Link href="/panduan">Lihat Panduan Per Menu</Link>
                        </Button>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:space-y-16 sm:px-6 sm:py-16">
                {/* Core Features Grid */}
                <section className="space-y-6">
                    <div className="space-y-1 text-center">
                        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            Fitur Unggulan
                        </h2>
                        <p className="mx-auto max-w-xl text-sm text-muted-foreground">
                            Dirancang agar pemilik toko dan supplier menghemat waktu setiap hari dengan akurasi stok &amp; keuangan terjaga.
                        </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {coreFeatures.map((feature, idx) => {
                            const Icon = feature.icon;
                            const isFeatured = idx === 0;
                            return (
                                <Card
                                    key={feature.title}
                                    className={`relative flex flex-col gap-0 overflow-hidden py-0 shadow-none transition-colors ${
                                        isFeatured
                                            ? 'border-primary/35 bg-primary/5 hover:border-primary/60'
                                            : 'bg-card hover:border-primary/40'
                                    }`}
                                >
                                    <CardHeader className="space-y-3 p-5 pb-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <div
                                                className={`flex size-11 items-center justify-center rounded-xl ${
                                                    isFeatured
                                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                                        : 'bg-primary/12 text-primary'
                                                }`}
                                            >
                                                <Icon className="size-5" />
                                            </div>
                                            <Badge
                                                variant="secondary"
                                                className={
                                                    isFeatured
                                                        ? 'rounded-md bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary'
                                                        : 'rounded-md px-2 py-0.5 text-[10px]'
                                                }
                                            >
                                                {feature.tag}
                                            </Badge>
                                        </div>
                                        <CardTitle className="text-base font-bold">{feature.title}</CardTitle>
                                    </CardHeader>
                                    <CardContent className="flex flex-1 flex-col justify-between gap-4 px-5 pb-5">
                                        <CardDescription className="text-sm leading-relaxed">
                                            {feature.description}
                                        </CardDescription>
                                        <div className="border-t pt-3.5">
                                            <Badge
                                                variant="secondary"
                                                className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                                            >
                                                {feature.outcome}
                                            </Badge>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </section>

                {/* Ecosystem Flow */}
                <section className="space-y-5">
                    <div className="space-y-1 text-center">
                        <h2 className="text-2xl font-bold tracking-tight">
                            Alur Terhubung Toko ↔ Supplier
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Pesan stok grosir langsung dari Inventrack hingga otomatis masuk ke pembukuan toko.
                        </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {ecosystemSteps.map((s) => {
                            const Icon = s.icon;
                            return (
                                <Card
                                    key={s.step}
                                    className="gap-0 bg-card py-0 shadow-none transition-colors hover:border-primary/40"
                                >
                                    <CardContent className="space-y-3 p-5">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                                                <Icon className="size-4.5" />
                                            </div>
                                            <span className="font-mono text-xs font-semibold text-muted-foreground/70">
                                                {s.step}
                                            </span>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-sm font-semibold">{s.title}</p>
                                            <p className="text-xs leading-relaxed text-muted-foreground">
                                                {s.desc}
                                            </p>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </section>

                <Separator />

                {/* Role-based Features Tabs */}
                <section className="space-y-5">
                    <div className="space-y-1 text-center">
                        <h2 className="text-2xl font-bold tracking-tight">Fitur Berdasarkan Peran</h2>
                        <p className="text-sm text-muted-foreground">
                            Setiap peran mendapatkan alur kerja khusus yang terisolasi rapi dan saling terhubung.
                        </p>
                    </div>
                    <Tabs defaultValue="tenant" className="space-y-5">
                        <div className="flex justify-center">
                            <TabsList className="grid h-11 w-full max-w-lg grid-cols-3 rounded-xl p-1">
                                <TabsTrigger value="tenant" className="h-full gap-1.5 rounded-lg text-xs font-medium sm:text-sm">
                                    <Store className="size-4 shrink-0" />
                                    <span className="truncate">Tenant Toko</span>
                                </TabsTrigger>
                                <TabsTrigger value="supplier" className="h-full gap-1.5 rounded-lg text-xs font-medium sm:text-sm">
                                    <Truck className="size-4 shrink-0" />
                                    <span className="truncate">Supplier</span>
                                </TabsTrigger>
                                <TabsTrigger value="admin" className="h-full gap-1.5 rounded-lg text-xs font-medium sm:text-sm">
                                    <ShieldCheck className="size-4 shrink-0" />
                                    <span className="truncate">Admin SaaS</span>
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        <TabsContent value="tenant">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                        <Store className="size-5 text-primary" />
                                        Untuk Toko Retail, Warung &amp; Minimarket
                                    </CardTitle>
                                    <CardDescription>
                                        Kontrol penuh stok, kasir, biaya operasional, dan pembelian grosir dari satu tempat.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="grid gap-3 sm:grid-cols-2">
                                    {tenantHighlights.map((item) => (
                                        <div key={item} className="flex items-start gap-2.5 text-sm">
                                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                                            <span>{item}</span>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="supplier">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                        <Truck className="size-5 text-primary" />
                                        Untuk Distributor, Agen &amp; Supplier Grosir
                                    </CardTitle>
                                    <CardDescription>
                                        Digitalisasi katalog grosir, pesanan PO, pengiriman, dan penagihan tempo.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="grid gap-3 sm:grid-cols-2">
                                    {supplierHighlights.map((item) => (
                                        <div key={item} className="flex items-start gap-2.5 text-sm">
                                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                                            <span>{item}</span>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="admin">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                        <ShieldCheck className="size-5 text-primary" />
                                        Untuk Pengelola Platform (Super Admin)
                                    </CardTitle>
                                    <CardDescription>
                                        Monitoring menyeluruh ekosistem, langganan SaaS, kuota AI, dan kesehatan sistem.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="grid gap-3 sm:grid-cols-2">
                                    {adminHighlights.map((item) => (
                                        <div key={item} className="flex items-start gap-2.5 text-sm">
                                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                                            <span>{item}</span>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </section>

                {/* Before vs After */}
                <section className="space-y-5">
                    <div className="space-y-1 text-center">
                        <h2 className="text-2xl font-bold tracking-tight">
                            Sebelum vs Sesudah Inventrack
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Perbedaan nyata langsung terasa di operasional harian toko Anda.
                        </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {comparisons.map((row) => (
                            <Card key={row.aspect}>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-semibold">{row.aspect}</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2 text-xs leading-relaxed sm:text-sm">
                                    <div className="rounded-lg border bg-muted/40 p-2.5 text-muted-foreground">
                                        <span className="font-semibold text-foreground/70">Sebelum: </span>
                                        {row.before}
                                    </div>
                                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-2.5 text-foreground">
                                        <span className="font-semibold text-primary">Sesudah: </span>
                                        {row.after}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                {/* Bottom Trust Strip */}
                <Card className="gap-0 border-primary/30 bg-primary/5 py-0 shadow-none">
                    <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-primary">
                                <span className="inline-flex items-center gap-1"><ShieldCheck className="size-3.5" /> Isolasi Multi-Tenant</span>
                                <span className="inline-flex items-center gap-1"><CreditCard className="size-3.5" /> Midtrans Core API</span>
                                <span className="inline-flex items-center gap-1"><ReceiptText className="size-3.5" /> QR Verify Invoice</span>
                                <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> Ongkir OSRM</span>
                                <span className="inline-flex items-center gap-1"><MessageCircle className="size-3.5" /> Integrasi WA</span>
                            </div>
                            <h3 className="text-lg font-bold sm:text-xl">Siap Mencoba Semua Fiturnya?</h3>
                            <p className="text-sm text-muted-foreground">
                                Lihat paket yang sesuai atau langsung coba menggunakan akun demo di halaman panduan.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild size="sm" className="h-10 rounded-xl px-5">
                                <Link href="/paket">Lihat Paket &amp; Harga</Link>
                            </Button>
                            <Button asChild variant="outline" size="sm" className="h-10 rounded-xl px-5">
                                <Link href="/panduan#akun-demo">Coba Akun Demo</Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </PublicLayout>
    );
}
