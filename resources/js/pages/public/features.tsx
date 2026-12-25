import { Head, Link } from '@inertiajs/react';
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
import PublicLayout from '@/layouts/public-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { register } from '@/routes';

const coreFeatures = [
    {
        icon: Camera,
        title: 'AI Camera Stock Recognition',
        tag: 'Unggulan',
        description:
            'Foto tumpukan barang masuk atau keluar sekaligus. AI otomatis mengenali produk terhadap katalog dan mengisi keranjang restok secara instan.',
    },
    {
        icon: ShoppingCart,
        title: 'Kasir POS Mobile-First',
        tag: 'Kasir',
        description:
            'Nyaman dipakai satu tangan di HP maupun tablet. Mendukung multi-satuan jual, diskon nominal/persen, pajak, kembalian otomatis, dan struk PDF 80mm.',
    },
    {
        icon: Package,
        title: 'Multi-Satuan & Pecahan',
        tag: 'Inventori',
        description:
            'Jual 1 sachet, 1 renceng (×10), 1 dus (×120), atau ½ kg (×0.5) dari satu produk yang sama. Stok dasar terpotong akurat sesuai konversi.',
    },
    {
        icon: AlertTriangle,
        title: 'Alert Stok Kritikal Otomatis',
        tag: 'Otomasi',
        description:
            'Notifikasi real-time saat stok menyentuh batas minimum, lengkap dengan tombol Restock cepat dan pesan ulang langsung ke WhatsApp supplier.',
    },
    {
        icon: ClipboardCheck,
        title: 'Stok Opname & Kartu Stok',
        tag: 'Akurat',
        description:
            'Audit stok fisik vs sistem lewat alur Draft & Finalize. Setiap mutasi tercatat permanen dengan referensi dan tidak pernah tertimpa diam-diam.',
    },
    {
        icon: BarChart3,
        title: 'Laba Rugi & Margin Historis',
        tag: 'Keuangan',
        description:
            'Snapshot HPP & harga jual di setiap transaksi memastikan laporan margin per item, biaya operasional (termasuk PO), dan laba bersih selalu presisi.',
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
            <Head title="Fitur Lengkap — Inventrack">
                <meta
                    name="description"
                    content="Jelajahi fitur lengkap Inventrack: AI Camera Stock Recognition, Kasir POS mobile-first, multi-satuan jual, manajemen PO supplier grosir, ongkir otomatis, dan laporan laba rugi akurat."
                />
                {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
            </Head>

            <div className="mx-auto max-w-6xl space-y-14 px-4 py-10 sm:space-y-16 sm:px-6 sm:py-14">
                {/* Hero */}
                <section className="max-w-3xl space-y-4">
                    <Badge variant="secondary" className="gap-1.5 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                        <Sparkles className="size-3.5" />
                        Fitur Ekosistem Inventrack
                    </Badge>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                        Satu Platform untuk Operasional Toko &amp; Supplier Grosir
                    </h1>
                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Dari kasir POS cepat, pencatatan stok masuk berbasis AI Camera, multi-satuan pecahan, hingga pemesanan PO ke supplier dengan ongkir otomatis dan invoice terverifikasi.
                    </p>
                    <div className="flex flex-wrap gap-2.5 pt-1">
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
                </section>

                {/* Core Features Grid */}
                <section className="space-y-6">
                    <div className="space-y-1">
                        <h2 className="text-2xl font-bold tracking-tight">Fitur Unggulan</h2>
                        <p className="text-sm text-muted-foreground">
                            Dirancang agar pemilik toko dan supplier menghemat waktu setiap hari.
                        </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {coreFeatures.map((feature) => {
                            const Icon = feature.icon;
                            return (
                                <Card key={feature.title} className="transition-colors hover:border-primary/40">
                                    <CardHeader className="space-y-3 pb-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                <Icon className="size-5" />
                                            </div>
                                            <Badge variant="outline" className="text-[11px]">
                                                {feature.tag}
                                            </Badge>
                                        </div>
                                        <CardTitle className="text-base">{feature.title}</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <CardDescription className="text-sm leading-relaxed">
                                            {feature.description}
                                        </CardDescription>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </section>

                {/* Role-based Features Tabs */}
                <section className="space-y-5">
                    <div className="space-y-1">
                        <h2 className="text-2xl font-bold tracking-tight">Fitur Berdasarkan Peran</h2>
                        <p className="text-sm text-muted-foreground">
                            Setiap peran mendapatkan alur kerja khusus yang saling terhubung.
                        </p>
                    </div>
                    <Tabs defaultValue="tenant" className="space-y-4">
                        <TabsList className="grid h-auto w-full grid-cols-2 rounded-xl p-1 sm:inline-flex sm:w-auto">
                            <TabsTrigger value="tenant" className="min-h-10 gap-2 rounded-lg px-4">
                                <Store className="size-4" />
                                Tenant / Toko
                            </TabsTrigger>
                            <TabsTrigger value="supplier" className="min-h-10 gap-2 rounded-lg px-4">
                                <Truck className="size-4" />
                                Supplier Grosir
                            </TabsTrigger>
                        </TabsList>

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
                    </Tabs>
                </section>

                {/* Before vs After */}
                <section className="space-y-5">
                    <div className="space-y-1">
                        <h2 className="text-2xl font-bold tracking-tight">Sebelum vs Sesudah Inventrack</h2>
                        <p className="text-sm text-muted-foreground">
                            Dampak nyata langsung terasa di operasional harian.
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
                <Card className="border-primary/20 bg-primary/5">
                    <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
                        <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-primary">
                                <span className="inline-flex items-center gap-1"><ShieldCheck className="size-3.5" /> Isolasi Multi-Tenant</span>
                                <span className="inline-flex items-center gap-1"><CreditCard className="size-3.5" /> Midtrans Core API</span>
                                <span className="inline-flex items-center gap-1"><ReceiptText className="size-3.5" /> QR Verify Invoice</span>
                                <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> Ongkir Jarak OSRM</span>
                                <span className="inline-flex items-center gap-1"><MessageCircle className="size-3.5" /> Integrasi WA</span>
                            </div>
                            <h3 className="text-lg font-bold">Siap Mencoba Semua Fiturnya?</h3>
                            <p className="text-sm text-muted-foreground">
                                Lihat paket yang sesuai atau langsung coba menggunakan akun demo di halaman panduan.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild size="sm" className="h-10 rounded-xl px-4">
                                <Link href="/paket">Lihat Paket &amp; Harga</Link>
                            </Button>
                            <Button asChild variant="outline" size="sm" className="h-10 rounded-xl px-4">
                                <Link href="/panduan#akun-demo">Coba Akun Demo</Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </PublicLayout>
    );
}
