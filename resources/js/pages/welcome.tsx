import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    BarChart3,
    Camera,
    Check,
    CheckCircle2,
    ClipboardCheck,
    CreditCard,
    Crown,
    Layers,
    Lock,
    MapPin,
    Menu,
    MessageCircle,
    Package,
    Quote,
    ReceiptText,
    ShieldCheck,
    ShoppingCart,
    Smartphone,
    Star,
    Store,
    TrendingUp,
    Truck,
    XCircle,
    Zap,
} from 'lucide-react';
import { Bar, BarChart, XAxis } from 'recharts';
import { ThemeToggle } from '@/components/theme-toggle';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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
    type ChartConfig,
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatRupiah } from '@/lib/format';
import { dashboard, login, register } from '@/routes';
import type { User } from '@/types/auth';

type PlanItem = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    price: number;
    duration_days: number;
    ai_quota: number;
    features: string[] | null;
};

type Props = {
    plans: PlanItem[];
    tenantPlans?: PlanItem[];
    supplierPlans?: PlanItem[];
    canonicalUrl?: string;
};

const heroChartData = [
    { day: 'Sen', omzet: 1120 },
    { day: 'Sel', omzet: 1450 },
    { day: 'Rab', omzet: 1280 },
    { day: 'Kam', omzet: 1620 },
    { day: 'Jum', omzet: 1510 },
    { day: 'Sab', omzet: 1980 },
    { day: 'Min', omzet: 1850 },
];

const heroChartConfig = {
    omzet: {
        label: 'Omzet (rb)',
        color: 'var(--primary)',
    },
} satisfies ChartConfig;

const metrics = [
    { value: '1.200+', label: 'Toko & Supplier Aktif' },
    { value: '45.000+', label: 'Scan Barang AI / Bulan' },
    { value: '4.9 / 5', label: 'Rating Pengguna' },
    { value: '99.9%', label: 'Stabilitas Sistem' },
];

const ecosystemRoles = [
    {
        id: 'tenant',
        badge: 'Tenant Toko',
        icon: Store,
        title: 'Untuk Toko Retail, Warung & Minimarket',
        description:
            'Jalankan kasir POS mobile-first, kelola multi-satuan jual, stok opname, dan pesan stok grosir langsung ke supplier terdaftar maupun manual via WhatsApp.',
        highlights: [
            'Kasir POS cepat + multi-satuan jual (sachet, ½ kg, dus)',
            'Scan AI barang masuk & cocokkan otomatis ke katalog toko',
            'Kirim pesanan PO ke supplier & lacak ongkir jarak otomatis',
            'Laba rugi akurat, biaya operasional & laporan CSV',
        ],
        cta: 'Daftar sebagai Tenant Toko',
        href: '/register',
    },
    {
        id: 'supplier',
        badge: 'Supplier Grosir',
        icon: Truck,
        title: 'Untuk Distributor, Agen & Supplier Grosir',
        description:
            'Terima pesanan PO langsung dari toko langganan, kelola katalog multi-satuan isi kemasan, atur tarif ongkir per km, dan terima pembayaran non-tunai Midtrans.',
        highlights: [
            'Katalog grosir multi-satuan & info isi per kemasan (dus/pack)',
            'Tarif ongkir fleksibel berdasarkan jarak km di peta',
            'Invoice PDF resmi dengan QR verifikasi keaslian publik',
            'Integrasi Midtrans mandiri (VA, QRIS, E-Wallet) opsional',
        ],
        cta: 'Daftar sebagai Supplier',
        href: '/register',
    },
];

const features = [
    {
        icon: Camera,
        title: 'AI Camera Stock Recognition',
        description:
            'Foto beberapa barang sekaligus saat barang masuk atau keluar. AI otomatis mengenali produk terhadap katalog dan memasukkannya ke keranjang stok.',
        tag: 'Unggulan',
    },
    {
        icon: ShoppingCart,
        title: 'Kasir POS Mobile-First',
        description:
            'Dirancang nyaman untuk satu tangan di HP. Mendukung diskon nominal/persen, pajak, kembalian otomatis, void transaksi, dan struk WhatsApp.',
        tag: 'Kasir',
    },
    {
        icon: AlertTriangle,
        title: 'Alert Stok Kritikal Otomatis',
        description:
            'Peringatan real-time saat stok menyentuh batas minimum, lengkap dengan tombol Restock cepat dan pesan ulang langsung ke supplier via WA.',
        tag: 'Otomasi',
    },
    {
        icon: ClipboardCheck,
        title: 'Stok Opname & Kartu Stok',
        description:
            'Audit stok fisik vs sistem lewat mode Draft & Finalize. Seluruh mutasi keluar-masuk tercatat permanen dan tidak pernah tertimpa diam-diam.',
        tag: 'Akurat',
    },
    {
        icon: BarChart3,
        title: 'Laba Rugi & Margin Historis',
        description:
            'Snapshot HPP & harga jual di setiap transaksi memastikan laporan margin per item, laba kotor, pengeluaran, dan laba bersih tetap presisi.',
        tag: 'Keuangan',
    },
    {
        icon: MessageCircle,
        title: 'Supplier & WhatsApp Terintegrasi',
        description:
            'Kelompokkan supplier berdasarkan kategori barang dan kirim template pesan pemesanan otomatis langsung ke WhatsApp PIC supplier.',
        tag: 'Praktis',
    },
];

const comparisons = [
    {
        aspect: 'Pencatatan Stok Masuk',
        before: 'Catat barang masuk di buku & sering salah hitung qty',
        after: 'Foto dengan AI Camera, daftar barang masuk terisi otomatis',
    },
    {
        aspect: 'Kontrol Stok Menipis',
        before: 'Baru sadar stok habis saat pelanggan sudah mau beli',
        after: 'Alert stok kritikal muncul otomatis + tombol WA supplier',
    },
    {
        aspect: 'Akurasi HPP & Margin',
        before: 'HPP berubah membuat laporan laba bulan lalu ikut meleset',
        after: 'Snapshot HPP & harga jual permanen di setiap transaksi',
    },
    {
        aspect: 'Laporan Keuangan',
        before: 'Bingung membedakan omzet kotor vs laba bersih sebenarnya',
        after: 'Laba rugi, pengeluaran operasional & margin per item real-time',
    },
];

const testimonials = [
    {
        name: 'Budi Santoso',
        initials: 'BS',
        role: 'Pemilik Toko Berkah Jaya',
        city: 'Bandung',
        plan: 'Pro AI',
        rating: 5,
        quote: 'Dulu setiap kulakan sembako butuh hampir 1 jam untuk input satu per satu. Sekarang tinggal foto tumpukan barang, AI langsung mengenali dan saya tinggal cek qty.',
    },
    {
        name: 'Siti Aminah',
        initials: 'SA',
        role: 'Owner Warung Maju Mandiri',
        city: 'Surabaya',
        plan: 'Basic → Pro AI',
        rating: 5,
        quote: 'Tampilannya di HP enak banget dipakai satu tangan. Notifikasi stok kritikal yang langsung nyambung ke WA supplier bikin barang terlaris nggak pernah kosong lagi.',
    },
    {
        name: 'Hendra Wijaya',
        initials: 'HW',
        role: 'Owner Wijaya Mart',
        city: 'Semarang',
        plan: 'Unlimited AI',
        rating: 5,
        quote: 'Fitur snapshot HPP dan laporan margin per barang sangat membantu. Sekarang saya tahu produk mana yang laku keras tapi untungnya tipis.',
    },
    {
        name: 'Dewi Lestari',
        initials: 'DL',
        role: 'Pemilik Toko Kemasan Lestari',
        city: 'Yogyakarta',
        plan: 'Pro AI',
        rating: 5,
        quote: 'Stok opname bulanan jauh lebih tenang karena setiap selisih langsung tercatat di kartu stok. Langganannya juga praktis lewat QRIS Midtrans.',
    },
    {
        name: 'Rizky Pratama',
        initials: 'RP',
        role: 'Owner Pratama Elektronik',
        city: 'Jakarta',
        plan: 'Unlimited AI',
        rating: 5,
        quote: 'Bisa jual barang fisik sekaligus jasa servis dalam satu kasir tanpa jasa ikut memotong stok. Ini fitur sederhana yang jarang ada di aplikasi kasir lain.',
    },
    {
        name: 'Nadia Kusuma',
        initials: 'NK',
        role: 'Owner Kedai & Toko Nadia',
        city: 'Malang',
        plan: 'Pro AI',
        rating: 5,
        quote: 'Kirim struk langsung ke WhatsApp pelanggan bikin toko terlihat lebih profesional. Laporan laba rugi harian selalu saya cek setiap tutup toko.',
    },
];

const steps = [
    {
        number: '01',
        icon: Store,
        meta: 'Setup ± 2 menit',
        title: 'Daftar & Isi Katalog Toko',
        description:
            'Buat akun gratis, tambahkan produk barang atau layanan jasa, atur HPP, harga jual, batas stok kritikal, dan foto referensi produk.',
        highlights: ['Barang fisik & jasa', 'Margin otomatis (Rp & %)'],
    },
    {
        number: '02',
        icon: Camera,
        meta: 'AI / Mode Manual',
        title: 'Transaksi & Scan Stok via AI',
        description:
            'Gunakan kasir POS untuk penjualan harian. Saat barang datang atau keluar, cukup arahkan kamera AI atau catat manual.',
        highlights: ['Deteksi batch kamera', 'Struk digital WhatsApp'],
    },
    {
        number: '03',
        icon: TrendingUp,
        meta: 'Update Real-Time',
        title: 'Pantau Laba & Restock Tepat Waktu',
        description:
            'Lihat laporan laba rugi, margin terbaik, dan kartu stok kapan saja. Dapatkan alert stok menipis sebelum barang benar-benar habis.',
        highlights: ['Alert stok kritikal', 'Export laporan CSV'],
    },
];

const faqs = [
    {
        q: 'Apakah input stok manual tetap gratis jika tidak berlangganan AI?',
        a: 'Ya. Paket Free / Basic mencakup kasir POS, manajemen produk & jasa, stok masuk/keluar manual, notifikasi kritikal, dan laporan lengkap tanpa batas waktu.',
    },
    {
        q: 'Bagaimana cara kerja AI Camera Batch Scan?',
        a: 'Arahkan kamera ke barang masuk atau keluar. AI membaca merek pada kemasan, mencocokkannya ke katalog toko Anda, lalu memasukkan hasilnya ke antrean untuk ditinjau dan disimpan sekaligus.',
    },
    {
        q: 'Apakah bisa dipakai langsung dari HP tanpa install aplikasi?',
        a: 'Bisa. Inventrack berjalan di browser HP, tablet, maupun desktop dengan tampilan mobile-first yang nyaman dipakai satu tangan.',
    },
    {
        q: 'Bagaimana metode pembayaran langganan paket AI?',
        a: 'Setiap pengajuan paket membuat tagihan resmi (invoice) yang terintegrasi dengan Midtrans — mendukung QRIS, Virtual Account bank, dan E-Wallet dengan aktivasi otomatis.',
    },
    {
        q: 'Apakah data toko saya aman dari toko lain?',
        a: 'Sangat aman. Sistem menggunakan arsitektur multi-tenant dengan isolasi data ketat per toko di level backend, query database, dan middleware.',
    },
    {
        q: 'Apakah jasa (non-fisik) ikut memotong stok?',
        a: 'Tidak. Item bertipe Jasa tidak memiliki stok, tidak terpotong saat checkout kasir, dan tidak memicu notifikasi stok kritikal.',
    },
];

export default function Welcome({
    plans,
    tenantPlans,
    supplierPlans,
    canonicalUrl,
}: Props) {
    const resolvedTenantPlans = tenantPlans ?? plans;
    const resolvedSupplierPlans = supplierPlans ?? [];
    const { auth } = usePage<{ auth: { user: User | null } }>().props;
    const siteUrl =
        canonicalUrl || (typeof window !== 'undefined' ? window.location.origin : '');
    const pageTitle = 'Inventrack — Kasir POS Toko & Supplier Grosir dengan AI Vision';
    const pageDescription =
        'Satu platform untuk toko retail dan supplier grosir di Indonesia. Kasir POS mobile-first, multi-satuan, scan stok kamera AI, pesanan PO dengan ongkir berbasis jarak, invoice QR, dan pembayaran Midtrans.';

    const allPlansForSchema = [...resolvedTenantPlans, ...resolvedSupplierPlans];

    const softwareSchema = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Inventrack',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web, Android, iOS',
        inLanguage: 'id',
        description: pageDescription,
        url: siteUrl || undefined,
        aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: '4.9',
            reviewCount: '1200',
        },
        offers: allPlansForSchema.map((plan) => ({
            '@type': 'Offer',
            name: plan.name,
            price: String(plan.price),
            priceCurrency: 'IDR',
            description: plan.description ?? undefined,
        })),
    };

    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.a,
            },
        })),
    };

    return (
        <>
            <Head title={pageTitle}>
                <meta name="description" content={pageDescription} />
                <meta
                    name="keywords"
                    content="kasir pos, aplikasi kasir umkm, pos ai camera, supplier grosir, aplikasi distributor, pesanan po b2b, stok barang otomatis, multi satuan, ongkir jarak, stok opname, laporan laba rugi, saas pos indonesia"
                />
                <meta name="robots" content="index, follow" />
                {siteUrl && <link rel="canonical" href={siteUrl} />}
                <meta property="og:type" content="website" />
                <meta property="og:locale" content="id_ID" />
                <meta property="og:site_name" content="Inventrack" />
                <meta property="og:title" content={pageTitle} />
                <meta property="og:description" content={pageDescription} />
                {siteUrl && <meta property="og:url" content={siteUrl} />}
                {siteUrl && (
                    <>
                        <meta
                            property="og:image"
                            content={`${siteUrl}/web-app-manifest-512x512.png`}
                        />
                        <meta property="og:image:width" content="512" />
                        <meta property="og:image:height" content="512" />
                        <meta property="og:image:alt" content="Logo Inventrack" />
                        <meta
                            name="twitter:image"
                            content={`${siteUrl}/web-app-manifest-512x512.png`}
                        />
                    </>
                )}
                <meta name="twitter:card" content="summary" />
                <meta name="twitter:title" content={pageTitle} />
                <meta name="twitter:description" content={pageDescription} />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'Organization',
                            name: 'Inventrack',
                            url: siteUrl || undefined,
                            logo: siteUrl
                                ? `${siteUrl}/web-app-manifest-512x512.png`
                                : undefined,
                        }),
                    }}
                />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
                />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
                />
            </Head>
            <div className="min-h-screen bg-background text-foreground">
                {/* Navbar */}
                <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
                    <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
                        <Link href="/" className="flex shrink-0 items-center gap-2.5">
                            <img
                                src="/favicon.svg"
                                alt="Inventrack"
                                className="size-8 rounded-xl object-cover shadow-sm sm:size-9"
                            />
                            <div className="flex flex-col leading-none">
                                <span className="whitespace-nowrap text-sm font-bold tracking-tight sm:text-base">
                                    Inventrack
                                </span>
                                <span className="hidden text-[10px] text-muted-foreground sm:block">
                                    Toko &amp; Supplier Platform
                                </span>
                            </div>
                        </Link>

                        <nav className="hidden items-center gap-0.5 lg:flex">
                            <Button asChild variant="ghost" size="sm">
                                <Link href="/fitur">Fitur</Link>
                            </Button>
                            <Button asChild variant="ghost" size="sm">
                                <Link href="/ulasan">Ulasan</Link>
                            </Button>
                            <Button asChild variant="ghost" size="sm">
                                <Link href="/paket">Paket &amp; Harga</Link>
                            </Button>
                            <Button asChild variant="ghost" size="sm">
                                <Link href="/faq">FAQ</Link>
                            </Button>
                            <Button asChild variant="ghost" size="sm">
                                <Link href="/panduan">Panduan</Link>
                            </Button>
                            <Button asChild variant="ghost" size="sm">
                                <Link href="/kontak">Kontak</Link>
                            </Button>
                        </nav>

                        <div className="flex items-center gap-1.5 sm:gap-2">
                            <ThemeToggle />

                            {auth.user ? (
                                <Button asChild size="sm" className="h-9 rounded-lg px-3 sm:h-10 sm:px-4">
                                    <Link href={dashboard()}>
                                        Dashboard
                                        <ArrowRight className="ml-1 size-3.5" />
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="sm"
                                        className="hidden h-10 md:inline-flex"
                                    >
                                        <Link href={login()}>Masuk</Link>
                                    </Button>
                                    <Button
                                        asChild
                                        size="sm"
                                        className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:h-10 sm:px-4 sm:text-sm"
                                    >
                                        <Link href={register()}>Daftar Gratis</Link>
                                    </Button>
                                </>
                            )}

                            {/* Mobile Hamburger Menu */}
                            <Sheet>
                                <SheetTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-9 rounded-lg md:hidden"
                                        aria-label="Buka menu navigasi"
                                    >
                                        <Menu className="size-5" />
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side="right" className="w-72">
                                    <SheetHeader className="text-left">
                                        <SheetTitle className="flex items-center gap-2">
                                            <img
                                                src="/favicon.svg"
                                                alt="Inventrack"
                                                className="size-7 rounded-lg object-cover"
                                            />
                                            Inventrack
                                        </SheetTitle>
                                    </SheetHeader>
                                    <div className="mt-6 flex flex-col gap-1 px-4">
                                        {[
                                            { label: 'Fitur Utama', href: '/fitur' },
                                            { label: 'Ulasan Pelanggan', href: '/ulasan' },
                                            { label: 'Paket & Harga', href: '/paket' },
                                            { label: 'FAQ', href: '/faq' },
                                            { label: 'Panduan Pengguna', href: '/panduan' },
                                            { label: 'Kontak', href: '/kontak' },
                                        ].map((link) => (
                                            <Button
                                                key={link.href}
                                                asChild
                                                variant="ghost"
                                                className="h-11 justify-start rounded-lg text-sm"
                                            >
                                                <Link href={link.href}>{link.label}</Link>
                                            </Button>
                                        ))}
                                        <Separator className="my-3" />
                                        {auth.user ? (
                                            <Button asChild className="h-11 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90">
                                                <Link href={dashboard()}>Buka Dashboard</Link>
                                            </Button>
                                        ) : (
                                            <div className="flex flex-col gap-2">
                                                <Button asChild variant="outline" className="h-11 rounded-lg">
                                                    <Link href={login()}>Masuk</Link>
                                                </Button>
                                                <Button asChild className="h-11 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90">
                                                    <Link href={register()}>Daftar Toko / Supplier</Link>
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </SheetContent>
                            </Sheet>
                        </div>
                    </div>
                </header>

                {/* Hero Section */}
                <section className="relative overflow-hidden border-b bg-background">
                    {/* Subtle Grid + Radial Spotlight Backdrop */}
                    <div
                        className="pointer-events-none absolute inset-0 opacity-[0.45] dark:opacity-[0.2]"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
                            backgroundSize: '44px 44px',
                            maskImage:
                                'radial-gradient(ellipse 80% 70% at 50% 25%, black 35%, transparent 100%)',
                        }}
                    />
                    <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-72 max-w-4xl rounded-full bg-primary/10 blur-3xl" />

                    <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-24">
                        {/* Left Column */}
                        <div className="space-y-6 lg:col-span-6">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                    variant="secondary"
                                    className="gap-1.5 rounded-full border border-primary/15 px-3 py-1 text-xs font-medium shadow-xs"
                                >
                                    <Layers className="size-3.5 text-primary" />
                                    Ekosistem Toko & Supplier Grosir
                                </Badge>
                                <Badge
                                    variant="outline"
                                    className="gap-1 rounded-full bg-background/80 px-2.5 py-1 text-xs backdrop-blur"
                                >
                                    <Star className="size-3 fill-amber-400 text-amber-400" />
                                    4.9/5 · 320+ Ulasan
                                </Badge>
                            </div>

                            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.4rem] lg:leading-[1.06]">
                                Satu Platform untuk{' '}
                                <span className="bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent">
                                    Toko & Supplier Grosir
                                </span>{' '}
                                dengan AI Vision
                            </h1>

                            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-[17px]">
                                Hubungkan kasir POS toko retail dan distributor grosir dalam satu
                                ekosistem. Scan barang masuk otomatis lewat kamera AI, atur
                                multi-satuan, pesan PO dengan ongkir berbasis jarak, dan terima
                                pembayaran non-tunai Midtrans.
                            </p>

                            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                                <Button
                                    asChild
                                    size="lg"
                                    className="h-12 px-7 text-base font-semibold shadow-md"
                                >
                                    <Link href={auth.user ? dashboard() : register()}>
                                        {auth.user ? 'Buka Dashboard' : 'Daftar Gratis Sekarang'}
                                        <ArrowRight className="ml-2 size-4" />
                                    </Link>
                                </Button>
                                <Button
                                    asChild
                                    variant="outline"
                                    size="lg"
                                    className="h-12 bg-background/80 px-6 text-base backdrop-blur"
                                >
                                    <a href="#ekosistem">Pilih Peran Anda</a>
                                </Button>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-muted-foreground sm:text-sm">
                                <span className="flex items-center gap-1.5">
                                    <Store className="size-4 text-primary" />
                                    Tenant Toko & Kasir POS
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <Truck className="size-4 text-primary" />
                                    Supplier & Katalog B2B
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <CreditCard className="size-4 text-primary" />
                                    QRIS & VA Midtrans
                                </span>
                            </div>

                            {/* Mini Avatar Social Proof */}
                            <div className="flex items-center gap-3 pt-2">
                                <div className="flex -space-x-2">
                                    {['BS', 'SA', 'HW', 'DL', 'RP'].map((init) => (
                                        <Avatar
                                            key={init}
                                            className="size-8 border-2 border-background"
                                        >
                                            <AvatarFallback className="text-[10px] font-semibold">
                                                {init}
                                            </AvatarFallback>
                                        </Avatar>
                                    ))}
                                </div>
                                <div className="text-xs leading-tight text-muted-foreground">
                                    <span className="font-semibold text-foreground">1.200+ pemilik toko</span>{' '}
                                    sudah merapikan stok & laporan bersama Inventrack.
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Interactive Tabbed Product Preview */}
                        <div className="relative lg:col-span-6">
                            {/* Ambient Glow Behind Card */}
                            <div className="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-tr from-primary/15 via-primary/10 to-sky-500/10 blur-2xl" />

                            {/* Floating Top Badge */}
                            <div className="absolute -top-4 -right-2 z-10 hidden items-center gap-2 rounded-full border border-primary/20 bg-background/95 px-3.5 py-1.5 text-xs font-medium shadow-lg backdrop-blur sm:flex">
                                <span className="relative flex size-2">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                                    <span className="relative inline-flex size-2 rounded-full bg-primary" />
                                </span>
                                Midtrans Webhook Aktif
                            </div>

                            {/* Floating Bottom Pill */}
                            <div className="absolute -bottom-5 -left-3 z-10 hidden items-center gap-2.5 rounded-xl border bg-background/95 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur sm:flex">
                                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                                    <TrendingUp className="size-4" />
                                </div>
                                <div className="leading-tight">
                                    <p className="font-semibold">Margin Historis Akurat</p>
                                    <p className="text-[10px] text-muted-foreground">Snapshot HPP per transaksi</p>
                                </div>
                            </div>

                            <Card className="relative gap-0 overflow-hidden rounded-2xl border-border/80 bg-card/95 py-0 shadow-2xl ring-1 ring-white/10 backdrop-blur">
                                {/* Window Chrome Header */}
                                <div className="flex items-center justify-between border-b bg-muted/50 px-4 py-2.5">
                                    <div className="flex items-center gap-1.5">
                                        <span className="size-2.5 rounded-full bg-red-500/80" />
                                        <span className="size-2.5 rounded-full bg-amber-400/80" />
                                        <span className="size-2.5 rounded-full bg-primary/80" />
                                    </div>
                                    <div className="rounded-md border bg-background/70 px-3 py-0.5 font-mono text-[10px] text-muted-foreground">
                                        app.aipos.id/tenant
                                    </div>
                                    <Badge className="gap-1.5 rounded-full px-2 py-0.5 text-[10px]">
                                        <span className="size-1.5 animate-pulse rounded-full bg-primary" />
                                        Live
                                    </Badge>
                                </div>

                                <CardHeader className="border-b px-4 py-3.5 [.border-b]:pb-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-3">
                                            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/75 text-primary-foreground shadow-sm">
                                                <Store className="size-5" />
                                            </div>
                                            <div>
                                                <CardTitle className="text-sm font-bold">Toko Berkah Jaya</CardTitle>
                                                <CardDescription className="text-[11px]">
                                                    Budi Santoso · Paket Pro AI
                                                </CardDescription>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] text-muted-foreground">Omzet Hari Ini</p>
                                            <p className="text-sm font-bold text-primary">Rp 1.850.000</p>
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardContent className="p-4 sm:p-5">
                                    <Tabs defaultValue="ai" className="w-full">
                                        <TabsList className="grid h-10 w-full grid-cols-3 bg-muted/60">
                                            <TabsTrigger value="ai" className="text-xs font-medium">
                                                <Camera className="mr-1.5 size-3.5" />
                                                Scan AI
                                            </TabsTrigger>
                                            <TabsTrigger value="pos" className="text-xs font-medium">
                                                <ShoppingCart className="mr-1.5 size-3.5" />
                                                Kasir
                                            </TabsTrigger>
                                            <TabsTrigger value="report" className="text-xs font-medium">
                                                <BarChart3 className="mr-1.5 size-3.5" />
                                                Laba Rugi
                                            </TabsTrigger>
                                        </TabsList>

                                        <TabsContent value="ai" className="mt-4 space-y-3">
                                            {/* Simulated AI Camera Viewfinder */}
                                            <div className="relative overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 p-3.5 text-white">
                                                <div className="flex items-center justify-between text-[10px] text-zinc-300">
                                                    <span className="flex items-center gap-1.5 font-medium">
                                                        <Camera className="size-3 text-primary" />
                                                        AI Camera · Barang Masuk
                                                    </span>
                                                    <span className="rounded bg-primary/20 px-1.5 py-0.5 font-mono text-primary">
                                                        3 terdeteksi · 0.9s
                                                    </span>
                                                </div>
                                                <div className="mt-3 grid grid-cols-3 gap-2">
                                                    {[
                                                        { name: 'Teh Botol', qty: '+12', conf: '94%' },
                                                        { name: 'Air Mineral', qty: '+24', conf: '91%' },
                                                        { name: 'Beras 5kg', qty: '+5', conf: '89%' },
                                                    ].map((box) => (
                                                        <div
                                                            key={box.name}
                                                            className="relative rounded-lg border border-primary/50 bg-primary/10 p-2 text-center"
                                                        >
                                                            <p className="truncate text-[10px] font-semibold text-white">
                                                                {box.name}
                                                            </p>
                                                            <p className="text-[11px] font-bold text-primary">
                                                                {box.qty}
                                                            </p>
                                                            <p className="text-[9px] text-zinc-300">
                                                                Akurasi {box.conf}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="space-y-1.5 rounded-xl border bg-muted/25 p-3">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="text-muted-foreground">Kuota AI Scan Bulan Ini</span>
                                                    <span className="font-semibold">132 / 150 sisa</span>
                                                </div>
                                                <Progress value={88} className="h-2" />
                                            </div>
                                        </TabsContent>

                                        <TabsContent value="pos" className="mt-4 space-y-3">
                                            <div className="space-y-2 text-xs">
                                                {[
                                                    { name: 'Minyak Goreng 1L', detail: '2 pcs × Rp 18.000', total: 'Rp 36.000', badge: 'Barang' },
                                                    { name: 'Gula Pasir 1kg', detail: '1 kg × Rp 18.500', total: 'Rp 18.500', badge: 'Barang' },
                                                    { name: 'Jasa Antar Dalam Kota', detail: '1 layanan · tanpa stok', total: 'Rp 10.000', badge: 'Jasa' },
                                                ].map((row) => (
                                                    <div
                                                        key={row.name}
                                                        className="flex items-center justify-between rounded-xl border bg-muted/20 px-3 py-2.5"
                                                    >
                                                        <div className="space-y-0.5">
                                                            <div className="flex items-center gap-1.5">
                                                                <p className="font-semibold">{row.name}</p>
                                                                <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                                                                    {row.badge}
                                                                </Badge>
                                                            </div>
                                                            <p className="text-[11px] text-muted-foreground">{row.detail}</p>
                                                        </div>
                                                        <span className="font-bold">{row.total}</span>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-primary-foreground">
                                                <span className="text-xs font-medium">Total · QRIS Instan</span>
                                                <span className="text-base font-extrabold">Rp 64.500</span>
                                            </div>
                                        </TabsContent>

                                        <TabsContent value="report" className="mt-4 space-y-3">
                                            <div className="grid grid-cols-2 gap-2.5">
                                                <div className="rounded-xl border bg-muted/20 p-3">
                                                    <p className="text-[11px] text-muted-foreground">Omzet 7 Hari</p>
                                                    <p className="mt-0.5 text-lg font-extrabold">Rp 10,8 jt</p>
                                                    <p className="flex items-center gap-1 text-[11px] font-medium text-primary">
                                                        <TrendingUp className="size-3" /> +18% minggu ini
                                                    </p>
                                                </div>
                                                <div className="rounded-xl border bg-muted/20 p-3">
                                                    <p className="text-[11px] text-muted-foreground">Laba Bersih</p>
                                                    <p className="mt-0.5 text-lg font-extrabold text-primary">
                                                        Rp 2,8 jt
                                                    </p>
                                                    <p className="text-[11px] text-muted-foreground">Margin 26.2%</p>
                                                </div>
                                            </div>

                                            <div className="rounded-xl border bg-muted/20 p-3">
                                                <ChartContainer config={heroChartConfig} className="h-[115px] w-full">
                                                    <BarChart data={heroChartData}>
                                                        <XAxis
                                                            dataKey="day"
                                                            tickLine={false}
                                                            axisLine={false}
                                                            fontSize={10}
                                                        />
                                                        <ChartTooltip content={<ChartTooltipContent />} />
                                                        <Bar
                                                            dataKey="omzet"
                                                            fill="var(--color-omzet)"
                                                            radius={[5, 5, 0, 0]}
                                                        />
                                                    </BarChart>
                                                </ChartContainer>
                                            </div>

                                            <div className="flex items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs">
                                                <span className="flex items-center gap-1.5 font-medium text-red-600 dark:text-red-400">
                                                    <AlertTriangle className="size-3.5 shrink-0" />
                                                    Minyak Goreng 1L menipis (sisa 4 pcs)
                                                </span>
                                                <Badge variant="destructive" className="shrink-0 text-[10px]">
                                                    Restock
                                                </Badge>
                                            </div>
                                        </TabsContent>
                                    </Tabs>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </section>

                {/* Metrics Strip */}
                <section className="border-b bg-muted/20">
                    <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 md:grid-cols-4">
                        {metrics.map((metric) => (
                            <div key={metric.label} className="text-center md:text-left">
                                <p className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                                    {metric.value}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                                    {metric.label}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Features Section */}
                {/* Dual-Role Ecosystem Section */}
                <section id="ekosistem" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
                    <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
                        <Badge
                            variant="secondary"
                            className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                        >
                            2 Peran, 1 Ekosistem
                        </Badge>
                        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            Dirancang untuk Toko Retail maupun Supplier Grosir
                        </h2>
                        <p className="text-sm text-muted-foreground sm:text-base">
                            Pilih peran sesuai bisnis Anda saat mendaftar. Alur belanja stok dari supplier ke toko berjalan mulus tanpa input ulang.
                        </p>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                        {ecosystemRoles.map((role) => {
                            const RoleIcon = role.icon;
                            return (
                                <Card
                                    key={role.id}
                                    className="flex flex-col gap-0 overflow-hidden bg-card py-0 shadow-none transition-colors hover:border-primary/40"
                                >
                                    <CardHeader className="space-y-3 border-b bg-muted/20 p-5">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                                <RoleIcon className="size-5" />
                                            </div>
                                            <Badge
                                                variant="outline"
                                                className="border-primary/25 bg-primary/10 text-xs font-semibold text-primary"
                                            >
                                                {role.badge}
                                            </Badge>
                                        </div>
                                        <div className="space-y-1">
                                            <CardTitle className="text-lg font-bold">
                                                {role.title}
                                            </CardTitle>
                                            <CardDescription className="text-xs leading-relaxed sm:text-sm">
                                                {role.description}
                                            </CardDescription>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="flex flex-1 flex-col gap-5 p-5">
                                        <ul className="space-y-2.5 text-xs sm:text-sm">
                                            {role.highlights.map((item) => (
                                                <li key={item} className="flex items-start gap-2.5">
                                                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                                                    <span className="text-muted-foreground">{item}</span>
                                                </li>
                                            ))}
                                        </ul>
                                        <div className="mt-auto pt-2">
                                            <Button
                                                asChild
                                                className="h-10 w-full gap-1.5 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                            >
                                                <Link href={auth.user ? dashboard() : register()}>
                                                    {auth.user ? 'Buka Dashboard' : role.cta}
                                                    <ArrowRight className="size-3.5" />
                                                </Link>
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border bg-muted/20 p-4 text-xs sm:grid-cols-3">
                        <div className="flex items-center gap-2.5">
                            <Package className="size-4 shrink-0 text-primary" />
                            <span>
                                <strong>Multi-Satuan:</strong> dus, pack, pcs, ½ kg otomatis terkonversi
                            </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <MapPin className="size-4 shrink-0 text-primary" />
                            <span>
                                <strong>Ongkir Jarak:</strong> hitung tarif otomatis dari peta gudang
                            </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <ReceiptText className="size-4 shrink-0 text-primary" />
                            <span>
                                <strong>Invoice QR:</strong> cetak PDF & verifikasi keaslian publik
                            </span>
                        </div>
                    </div>
                </section>

                <Separator />

                <section id="fitur" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
                    <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
                        <Badge
                            variant="secondary"
                            className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                        >
                            Fitur Lengkap
                        </Badge>
                        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            Dirancang untuk Operasional Toko yang Rapi & Menguntungkan
                        </h2>
                        <p className="text-sm text-muted-foreground sm:text-base">
                            Dari kasir harian sampai audit stok opname dan laporan keuangan, semuanya terhubung dalam satu platform.
                        </p>
                    </div>

                    {/* Top 2 Spotlight Features */}
                    <div className="grid gap-4 lg:grid-cols-2">
                        {features.slice(0, 2).map((feature, idx) => {
                            const isAi = idx === 0;
                            const bullets = isAi
                                ? [
                                      'Scan batch banyak barang dalam satu sesi',
                                      'Auto-scan dengan deteksi jeda & anti-duplikat',
                                      'Toleran barang baru di luar katalog toko',
                                  ]
                                : [
                                      'Nyaman satu tangan di HP & split-screen di desktop',
                                      'Diskon nominal/%, pajak, kembalian & void transaksi',
                                      'Struk digital siap cetak atau kirim ke WhatsApp',
                                  ];

                            return (
                                <Card
                                    key={feature.title}
                                    className={`relative flex flex-col gap-0 overflow-hidden py-0 shadow-none transition-colors ${
                                        isAi
                                            ? 'border-primary/35 bg-primary/5 hover:border-primary/60'
                                            : 'bg-card hover:border-primary/40'
                                    }`}
                                >
                                    <CardHeader className="space-y-3 p-5 pb-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <div
                                                className={`flex size-11 items-center justify-center rounded-xl ${
                                                    isAi
                                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                                        : 'bg-primary/12 text-primary '
                                                }`}
                                            >
                                                <feature.icon className="size-5" />
                                            </div>
                                            <Badge
                                                variant="secondary"
                                                className={
                                                    isAi
                                                        ? 'rounded-md bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary '
                                                        : 'rounded-md px-2 py-0.5 text-[10px]'
                                                }
                                            >
                                                {feature.tag}
                                            </Badge>
                                        </div>
                                        <CardTitle className="text-lg font-bold">
                                            {feature.title}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="flex flex-1 flex-col justify-between gap-4 px-5 pb-5">
                                        <p className="text-sm leading-relaxed text-muted-foreground">
                                            {feature.description}
                                        </p>
                                        <ul className="space-y-1.5 border-t pt-3.5 text-xs">
                                            {bullets.map((b) => (
                                                <li
                                                    key={b}
                                                    className="flex items-center gap-2 font-medium text-foreground/90"
                                                >
                                                    <Check className="size-3.5 shrink-0 text-primary" />
                                                    <span>{b}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>

                    {/* Bottom 4 Core Features */}
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {features.slice(2).map((feature) => (
                            <Card
                                key={feature.title}
                                className="flex flex-col gap-0 bg-card py-0 shadow-none transition-colors hover:border-primary/40"
                            >
                                <CardHeader className="space-y-3 p-4 pb-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/12 text-primary">
                                            <feature.icon className="size-4.5" />
                                        </div>
                                        <Badge variant="outline" className="h-5 rounded-md px-2 text-[10px]">
                                            {feature.tag}
                                        </Badge>
                                    </div>
                                    <CardTitle className="text-sm font-bold leading-snug">
                                        {feature.title}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="px-4 pb-4">
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        {feature.description}
                                    </p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                <Separator />

                {/* Before vs After Comparison */}
                <section className="bg-muted/20">
                    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
                        <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
                            <Badge
                                variant="secondary"
                                className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                            >
                                Mengapa Inventrack?
                            </Badge>
                            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                Cara Lama vs Cara Modern Mengelola Toko
                            </h2>
                            <p className="text-sm text-muted-foreground sm:text-base">
                                Bandingkan operasional harian toko Anda sebelum dan sesudah beralih ke Inventrack.
                            </p>
                        </div>

                        <div className="overflow-hidden rounded-2xl border bg-card">
                            {/* Desktop Table Header */}
                            <div className="hidden grid-cols-12 border-b bg-muted/30 text-xs font-semibold md:grid">
                                <div className="col-span-3 px-5 py-3.5 text-muted-foreground">
                                    Aspek Operasional
                                </div>
                                <div className="col-span-4 flex items-center gap-2 border-l px-5 py-3.5 text-destructive">
                                    <XCircle className="size-4" />
                                    Tanpa Inventrack (Manual)
                                </div>
                                <div className="col-span-5 flex items-center justify-between gap-2 border-l border-primary/20 bg-primary/5 px-5 py-3.5 text-primary">
                                    <span className="flex items-center gap-2">
                                        <CheckCircle2 className="size-4" />
                                        Dengan Inventrack
                                    </span>
                                    <Badge className="h-5 rounded-md bg-primary px-2 text-[10px] font-semibold text-primary-foreground hover:bg-primary/90">
                                        Direkomendasikan
                                    </Badge>
                                </div>
                            </div>

                            {/* Comparison Rows */}
                            <div className="divide-y">
                                {comparisons.map((row) => (
                                    <div
                                        key={row.aspect}
                                        className="grid grid-cols-1 md:grid-cols-12"
                                    >
                                        <div className="px-4 pt-3.5 pb-1.5 text-xs font-bold tracking-wide text-muted-foreground uppercase md:col-span-3 md:flex md:items-center md:px-5 md:py-4 md:text-foreground">
                                            {row.aspect}
                                        </div>
                                        <div className="flex items-start gap-2.5 px-4 py-2 text-sm text-muted-foreground md:col-span-4 md:items-center md:border-l md:px-5 md:py-4">
                                            <XCircle className="mt-0.5 size-4 shrink-0 text-destructive/80 md:mt-0" />
                                            <span>{row.before}</span>
                                        </div>
                                        <div className="flex items-start gap-2.5 bg-primary/5 px-4 pt-2 pb-3.5 text-sm font-medium text-foreground md:col-span-5 md:items-center md:border-l md:border-primary/20 md:px-5 md:py-4">
                                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary md:mt-0" />
                                            <span>{row.after}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Bottom Summary Bar */}
                            <div className="grid grid-cols-1 border-t bg-muted/20 text-xs md:grid-cols-12">
                                <div className="hidden px-5 py-3 text-muted-foreground md:col-span-3 md:block">
                                    Dampak Harian
                                </div>
                                <div className="border-b px-4 py-2.5 text-muted-foreground md:col-span-4 md:border-b-0 md:border-l md:px-5 md:py-3">
                                    Rata-rata menyita{' '}
                                    <span className="font-semibold text-foreground">60+ menit/hari</span>{' '}
                                    untuk rekap manual
                                </div>
                                <div className="flex items-center gap-1.5 bg-primary/5 px-4 py-2.5 font-medium text-primary md:col-span-5 md:border-l md:border-primary/20 md:px-5 md:py-3">
                                    <Zap className="size-3.5 shrink-0" />
                                    Hemat hingga <span className="font-bold">80% waktu</span> pencatatan & audit stok
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <Separator />

                {/* Testimonials / Ulasan Section */}
                <section id="ulasan" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
                    <div className="mx-auto mb-12 flex max-w-2xl flex-col items-center space-y-3 text-center">
                        <Badge
                            variant="secondary"
                            className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                        >
                            Ulasan Pelanggan
                        </Badge>
                        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            Dipercaya Pemilik Toko di Berbagai Kota
                        </h2>
                        <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border bg-card px-4 py-1.5 text-xs sm:text-sm">
                            <span className="flex items-center gap-0.5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <Star
                                        key={i}
                                        className="size-3.5 fill-amber-400 text-amber-400"
                                    />
                                ))}
                            </span>
                            <span className="font-bold tabular-nums">4.9 / 5.0</span>
                            <span className="text-muted-foreground">dari 320+ ulasan terverifikasi</span>
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {testimonials.map((item, idx) => (
                            <Card
                                key={item.name}
                                className={`flex flex-col gap-0 py-0 shadow-none transition-colors hover:border-primary/40 ${
                                    idx === 0
                                        ? 'border-primary/30 bg-primary/5'
                                        : 'bg-card'
                                }`}
                            >
                                <CardHeader className="p-5 pb-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-0.5">
                                            {Array.from({ length: item.rating }).map((_, i) => (
                                                <Star
                                                    key={i}
                                                    className="size-3.5 fill-amber-400 text-amber-400"
                                                />
                                            ))}
                                        </div>
                                        <Badge
                                            variant="secondary"
                                            className="h-5 rounded-md bg-primary/10 px-2 text-[10px] font-medium text-primary"
                                        >
                                            {item.plan}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="flex-1 px-5 pb-4">
                                    <Quote className="mb-2 size-4 text-primary/40" />
                                    <p className="text-sm leading-relaxed text-muted-foreground">
                                        “{item.quote}”
                                    </p>
                                </CardContent>
                                <CardFooter className="border-t bg-muted/15 px-5 py-3.5">
                                    <div className="flex w-full items-center gap-3">
                                        <Avatar className="size-9 border border-primary/20">
                                            <AvatarFallback className="bg-primary/12 text-xs font-bold text-primary">
                                                {item.initials}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0 flex-1 leading-tight">
                                            <div className="flex items-center gap-1.5">
                                                <p className="truncate text-sm font-semibold">
                                                    {item.name}
                                                </p>
                                                <CheckCircle2 className="size-3.5 shrink-0 text-primary" />
                                            </div>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {item.role} · {item.city}
                                            </p>
                                        </div>
                                    </div>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                </section>

                <Separator />

                {/* How It Works */}
                <section id="cara-kerja" className="bg-muted/20">
                    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
                        <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
                            <Badge
                                variant="secondary"
                                className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                            >
                                Cara Kerja
                            </Badge>
                            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                Mulai dalam 3 Langkah Sederhana
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Dari pendaftaran hingga laporan laba rugi otomatis, semua dirancang agar langsung siap dipakai tanpa pelatihan rumit.
                            </p>
                        </div>

                        <div className="relative grid gap-5 md:grid-cols-3 md:gap-6">
                            {/* Connector line on desktop */}
                            <div className="pointer-events-none absolute top-11 right-[16%] left-[16%] hidden border-t border-dashed border-primary/35 md:block" />

                            {steps.map((step) => {
                                const StepIcon = step.icon;
                                return (
                                    <Card
                                        key={step.number}
                                        className="relative flex flex-col gap-0 overflow-hidden bg-card py-0 shadow-none transition-colors hover:border-primary/40"
                                    >
                                        <CardHeader className="space-y-4 p-5 pb-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                                                    <StepIcon className="size-5" />
                                                </div>
                                                <span className="font-mono text-xs font-bold tracking-wider text-primary">
                                                    LANGKAH {step.number}
                                                </span>
                                            </div>
                                            <div className="space-y-1">
                                                <CardTitle className="text-base font-bold sm:text-lg">
                                                    {step.title}
                                                </CardTitle>
                                                <p className="text-[11px] font-medium text-muted-foreground">
                                                    {step.meta}
                                                </p>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="flex flex-1 flex-col justify-between gap-4 px-5 pb-5">
                                            <p className="text-sm leading-relaxed text-muted-foreground">
                                                {step.description}
                                            </p>
                                            <div className="space-y-1.5 border-t pt-3.5">
                                                {step.highlights.map((item) => (
                                                    <div
                                                        key={item}
                                                        className="flex items-center gap-2 text-xs font-medium text-foreground/90"
                                                    >
                                                        <Check className="size-3.5 shrink-0 text-primary" />
                                                        <span>{item}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <Separator />

                {/* Pricing / Plans Section */}
                <section id="paket" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
                    <div className="mx-auto mb-8 max-w-2xl space-y-3 text-center">
                        <Badge
                            variant="secondary"
                            className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                        >
                            Paket & Harga
                        </Badge>
                        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            Transparan untuk Tenant Toko & Supplier Grosir
                        </h2>
                        <p className="text-sm text-muted-foreground sm:text-base">
                            Mulai gratis tanpa kartu kredit. Upgrade ke paket AI kapan saja dengan pembayaran otomatis via Midtrans.
                        </p>
                    </div>

                    <Tabs defaultValue="tenant" className="space-y-6">
                        <div className="flex justify-center">
                            <TabsList className="h-auto gap-1 rounded-xl bg-muted/60 p-1">
                                <TabsTrigger
                                    value="tenant"
                                    className="gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold data-[state=active]:bg-background"
                                >
                                    <Store className="size-3.5" />
                                    Paket Tenant Toko
                                </TabsTrigger>
                                <TabsTrigger
                                    value="supplier"
                                    className="gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold data-[state=active]:bg-background"
                                >
                                    <Truck className="size-3.5" />
                                    Paket Supplier Grosir
                                </TabsTrigger>
                            </TabsList>
                        </div>

                        {[
                            {
                                key: 'tenant',
                                list: resolvedTenantPlans,
                                authHref: '/tenant/subscription',
                            },
                            {
                                key: 'supplier',
                                list: resolvedSupplierPlans,
                                authHref: '/supplier/subscription',
                            },
                        ].map((group) => (
                            <TabsContent key={group.key} value={group.key} className="mt-0">
                                <div className="grid gap-5 md:grid-cols-3 md:items-stretch">
                                    {group.list.map((plan) => {
                                        const isHighlighted =
                                            plan.slug.includes('pro-ai') ||
                                            (plan.ai_quota > 0 && plan.ai_quota !== -1);
                                        const isUnlimited = plan.ai_quota === -1;
                                        const quotaLabel = isUnlimited
                                            ? 'Scan AI Tanpa Batas'
                                            : plan.ai_quota === 0
                                              ? 'Input Manual (Tanpa AI)'
                                              : `${plan.ai_quota} Scan AI / ${plan.duration_days} hari`;

                                        return (
                                            <Card
                                                key={plan.id}
                                                className={`flex flex-col gap-0 overflow-hidden py-0 shadow-none transition-colors ${
                                                    isHighlighted
                                                        ? 'border-primary/70 bg-primary/5 ring-1 ring-primary/20'
                                                        : 'bg-card hover:border-primary/40'
                                                }`}
                                            >
                                                <CardHeader className="space-y-2 p-5 pb-4">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <CardTitle className="text-lg font-bold">
                                                            {plan.name}
                                                        </CardTitle>
                                                        {isHighlighted && (
                                                            <Badge className="h-5 gap-1 rounded-md bg-primary px-2 text-[10px] font-semibold text-primary-foreground hover:bg-primary/90">
                                                                <Crown className="size-3" />
                                                                Populer
                                                            </Badge>
                                                        )}
                                                        {isUnlimited && !isHighlighted && (
                                                            <Badge
                                                                variant="secondary"
                                                                className="h-5 gap-1 rounded-md bg-primary/12 px-2 text-[10px] font-medium text-primary"
                                                            >
                                                                <Crown className="size-3" />
                                                                Penuh
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <CardDescription className="text-xs leading-relaxed">
                                                        {plan.description ?? 'Paket langganan Inventrack.'}
                                                    </CardDescription>
                                                </CardHeader>
                                                <CardContent className="flex flex-1 flex-col gap-4 px-5 pb-5">
                                                    <div className="rounded-xl border bg-background/70 p-3.5">
                                                        <p className="text-3xl font-extrabold tracking-tight tabular-nums">
                                                            {plan.price === 0
                                                                ? 'Gratis'
                                                                : formatRupiah(plan.price)}
                                                        </p>
                                                        <p className="mt-1 text-[11px] text-muted-foreground">
                                                            {plan.price === 0
                                                                ? 'Selamanya untuk operasional manual'
                                                                : `per ${plan.duration_days} hari · bayar via Midtrans`}
                                                        </p>
                                                    </div>

                                                    <Badge
                                                        variant={plan.ai_quota === 0 ? 'outline' : 'secondary'}
                                                        className={`h-6 w-fit gap-1.5 rounded-md px-2.5 text-[11px] ${
                                                            plan.ai_quota !== 0
                                                                ? 'bg-primary/10 font-medium text-primary'
                                                                : ''
                                                        }`}
                                                    >
                                                        <Crown className="size-3" />
                                                        {quotaLabel}
                                                    </Badge>

                                                    <Separator />

                                                    <ul className="space-y-2.5 text-xs sm:text-[13px]">
                                                        {(plan.features ?? []).map((feat, idx) => (
                                                            <li key={idx} className="flex items-start gap-2.5">
                                                                <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                                                                <span className="text-muted-foreground">
                                                                    {feat}
                                                                </span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </CardContent>
                                                <CardFooter className="p-5 pt-0">
                                                    <Button
                                                        asChild
                                                        className={`h-10 w-full rounded-xl text-xs font-semibold ${
                                                            isHighlighted
                                                                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                                                : ''
                                                        }`}
                                                        variant={isHighlighted ? 'default' : 'outline'}
                                                    >
                                                        <Link
                                                            href={
                                                                auth.user
                                                                    ? group.authHref
                                                                    : register()
                                                            }
                                                        >
                                                            {plan.price === 0
                                                                ? 'Mulai Gratis'
                                                                : auth.user
                                                                  ? `Pilih ${plan.name}`
                                                                  : `Daftar & Pilih ${plan.name}`}
                                                            <ArrowRight className="ml-1.5 size-3.5" />
                                                        </Link>
                                                    </Button>
                                                </CardFooter>
                                            </Card>
                                        );
                                    })}
                                </div>
                            </TabsContent>
                        ))}
                    </Tabs>

                    <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3.5 py-1.5">
                            <Layers className="size-3.5 text-primary" /> Multi-tenant aman
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3.5 py-1.5">
                            <Lock className="size-3.5 text-primary" /> Transaksi DB atomic
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3.5 py-1.5">
                            <Zap className="size-3.5 text-primary" /> Midtrans: QRIS · VA · E-Wallet
                        </span>
                    </div>
                </section>

                <Separator />

                {/* FAQ Section */}
                <section id="faq" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
                    <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
                        <div className="space-y-4 lg:sticky lg:top-24 lg:col-span-5">
                            <Badge
                                variant="secondary"
                                className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                            >
                                FAQ
                            </Badge>
                            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                Pertanyaan yang Sering Diajukan
                            </h2>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                Jawaban singkat seputar paket gratis, fitur AI Camera, keamanan data multi-tenant, dan pembayaran langganan.
                            </p>

                            <div className="rounded-2xl border bg-muted/25 p-5">
                                <p className="text-sm font-semibold">
                                    Ingin coba langsung di toko Anda?
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    Daftar gratis tanpa kartu kredit dan mulai rapikan kasir & stok toko dalam hitungan menit.
                                </p>
                                <Button
                                    asChild
                                    size="sm"
                                    className="mt-4 h-9 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                >
                                    <Link href={auth.user ? dashboard() : register()}>
                                        {auth.user ? 'Buka Dashboard' : 'Daftar Toko Gratis'}
                                        <ArrowRight className="ml-1.5 size-3.5" />
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        <div className="lg:col-span-7">
                            <Accordion
                                type="single"
                                collapsible
                                defaultValue="faq-0"
                                className="overflow-hidden rounded-2xl border bg-card"
                            >
                                {faqs.map((item, idx) => (
                                    <AccordionItem
                                        key={item.q}
                                        value={`faq-${idx}`}
                                        className="border-b px-5 last:border-b-0"
                                    >
                                        <AccordionTrigger className="py-4 text-left text-sm font-semibold hover:no-underline sm:text-[15px]">
                                            {item.q}
                                        </AccordionTrigger>
                                        <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                                            {item.a}
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        </div>
                    </div>
                </section>

                {/* Final CTA Banner */}
                <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
                    <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-zinc-950 via-zinc-900 to-primary/80 p-8 text-white shadow-2xl md:p-14">
                        {/* Subtle radial glow & grid */}
                        <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-primary/20 blur-3xl" />
                        <div className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-primary/15 blur-3xl" />
                        <div
                            className="pointer-events-none absolute inset-0 opacity-[0.12]"
                            style={{
                                backgroundImage:
                                    'linear-gradient(to right, rgba(255,255,255,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.25) 1px, transparent 1px)',
                                backgroundSize: '36px 36px',
                            }}
                        />

                        <div className="relative flex flex-col items-center justify-between gap-8 text-center lg:flex-row lg:text-left">
                            <div className="max-w-xl space-y-4">
                                <Badge
                                    variant="outline"
                                    className="gap-1.5 rounded-full border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary"
                                >
                                    <Zap className="size-3.5" />
                                    Mulai dalam 1 Menit
                                </Badge>
                                <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl lg:leading-tight">
                                    Siap Merapikan Stok & Laba Toko Anda?
                                </h2>
                                <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
                                    Bergabung dengan ribuan pemilik toko lainnya dan rasakan kemudahan
                                    Kasir POS mobile-first & AI Camera Stock Recognition.
                                </p>
                                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-xs text-zinc-400 lg:justify-start">
                                    <span className="flex items-center gap-1.5">
                                        <Check className="size-3.5 text-primary" />
                                        Tanpa kartu kredit
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Check className="size-3.5 text-primary" />
                                        Mode manual gratis selamanya
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Check className="size-3.5 text-primary" />
                                        Upgrade Midtrans kapan saja
                                    </span>
                                </div>
                            </div>

                            <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col">
                                <Button
                                    asChild
                                    size="lg"
                                    className="h-12 bg-primary px-8 text-base font-semibold text-primary-foreground shadow-lg hover:bg-primary/90"
                                >
                                    <Link href={auth.user ? dashboard() : register()}>
                                        {auth.user ? 'Buka Dashboard' : 'Buat Akun Toko Gratis'}
                                        <ArrowRight className="ml-2 size-4" />
                                    </Link>
                                </Button>
                                <Button
                                    asChild
                                    size="lg"
                                    variant="outline"
                                    className="h-12 border-white/20 bg-white/5 px-8 text-base text-white hover:bg-white/10 hover:text-white"
                                >
                                    <a href="#paket">Bandingkan Paket</a>
                                </Button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="border-t bg-muted/20">
                    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                        <div className="grid grid-cols-2 gap-8 md:grid-cols-12 md:gap-10">
                            <div className="col-span-2 space-y-4 md:col-span-5">
                                <Link href="/" className="inline-flex items-center gap-2.5">
                                    <img
                                        src="/favicon.svg"
                                        alt="Inventrack"
                                        className="size-9 rounded-xl object-cover shadow-sm"
                                    />
                                    <div className="flex flex-col leading-none">
                                        <span className="text-base font-bold tracking-tight">
                                            Inventrack
                                        </span>
                                        <span className="text-[11px] text-muted-foreground">
                                            Toko &amp; Supplier Platform
                                        </span>
                                    </div>
                                </Link>
                                <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                                    Aplikasi kasir POS multi-tenant untuk UMKM Indonesia dengan pencatatan barang masuk & keluar otomatis berbasis AI Camera Recognition.
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Badge
                                        variant="secondary"
                                        className="h-6 gap-1.5 rounded-md bg-primary/10 px-2.5 text-[11px] font-medium text-primary"
                                    >
                                        <ShieldCheck className="size-3.5" />
                                        Isolasi Multi-Tenant
                                    </Badge>
                                    <Badge
                                        variant="secondary"
                                        className="h-6 gap-1.5 rounded-md px-2.5 text-[11px] font-medium text-muted-foreground"
                                    >
                                        <CreditCard className="size-3.5" />
                                        Midtrans Ready
                                    </Badge>
                                </div>
                            </div>

                            <div className="space-y-3 text-xs md:col-span-2">
                                <p className="font-semibold text-foreground">Navigasi</p>
                                <ul className="space-y-2 text-muted-foreground">
                                    <li>
                                        <Link href="/fitur" className="transition-colors hover:text-foreground">
                                            Fitur Utama
                                        </Link>
                                    </li>
                                    <li>
                                        <Link href="/ulasan" className="transition-colors hover:text-foreground">
                                            Ulasan Pelanggan
                                        </Link>
                                    </li>
                                    <li>
                                        <Link href="/paket" className="transition-colors hover:text-foreground">
                                            Paket &amp; Harga
                                        </Link>
                                    </li>
                                    <li>
                                        <Link href="/faq" className="transition-colors hover:text-foreground">
                                            FAQ
                                        </Link>
                                    </li>
                                    <li>
                                        <Link href="/panduan" className="transition-colors hover:text-foreground">
                                            Panduan Pengguna
                                        </Link>
                                    </li>
                                    <li>
                                        <Link href="/kontak" className="transition-colors hover:text-foreground">
                                            Kontak
                                        </Link>
                                    </li>
                                </ul>
                            </div>

                            <div className="space-y-3 text-xs md:col-span-3">
                                <p className="font-semibold text-foreground">Solusi Toko</p>
                                <ul className="space-y-2 text-muted-foreground">
                                    <li>
                                        <a href="#fitur" className="transition-colors hover:text-foreground">
                                            Kasir POS Mobile-First
                                        </a>
                                    </li>
                                    <li>
                                        <a href="#fitur" className="transition-colors hover:text-foreground">
                                            AI Camera Batch Scan
                                        </a>
                                    </li>
                                    <li>
                                        <a href="#fitur" className="transition-colors hover:text-foreground">
                                            Alert Stok & WA Supplier
                                        </a>
                                    </li>
                                    <li>
                                        <a href="#fitur" className="transition-colors hover:text-foreground">
                                            Stok Opname & Laba Rugi
                                        </a>
                                    </li>
                                </ul>
                            </div>

                            <div className="col-span-2 space-y-3 text-xs md:col-span-2">
                                <p className="font-semibold text-foreground">Akun</p>
                                <ul className="space-y-2 text-muted-foreground">
                                    {auth.user ? (
                                        <li>
                                            <Link
                                                href={dashboard()}
                                                className="font-medium text-primary transition-colors hover:text-primary/80"
                                            >
                                                Buka Dashboard
                                            </Link>
                                        </li>
                                    ) : (
                                        <>
                                            <li>
                                                <Link href={login()} className="transition-colors hover:text-foreground">
                                                    Masuk
                                                </Link>
                                            </li>
                                            <li>
                                                <Link
                                                    href={register()}
                                                    className="font-medium text-primary transition-colors hover:text-primary/80"
                                                >
                                                    Daftar Toko Gratis
                                                </Link>
                                            </li>
                                        </>
                                    )}
                                    <li>
                                        <a href="/sitemap.xml" className="transition-colors hover:text-foreground">
                                            Sitemap
                                        </a>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        <Separator className="my-8" />

                        <div className="flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground sm:flex-row">
                            <p>© {new Date().getFullYear()} Inventrack. Semua hak dilindungi.</p>
                            <p>Platform Kasir & Inventori UMKM Indonesia</p>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
