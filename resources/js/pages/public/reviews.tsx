import { Link } from '@inertiajs/react';
import { PublicSeo } from '@/components/public-seo';
import {
    ArrowRight,
    BadgeCheck,
    Camera,
    Clock,
    MessageSquareQuote,
    Quote,
    Star,
    Store,
    ThumbsUp,
    TrendingUp,
    Truck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PublicLayout from '@/layouts/public-layout';
import { register } from '@/routes';

type ReviewCategory = 'all' | 'tenant' | 'supplier' | 'ai';

type ReviewItem = {
    name: string;
    initials: string;
    role: string;
    business: string;
    city: string;
    type: 'tenant' | 'supplier';
    usesAi: boolean;
    plan: string;
    rating: number;
    date: string;
    highlight: string;
    quote: string;
};

const stats = [
    { value: '1.200+', label: 'Toko & Supplier Aktif', icon: Store },
    { value: '45.000+', label: 'Scan Barang AI / Bulan', icon: Camera },
    { value: '18 dtk', label: 'Rata-rata Proses Kasir', icon: Clock },
    { value: '99.9%', label: 'Stabilitas Operasional', icon: TrendingUp },
];

const ratingBreakdown = [
    { star: 5, percent: 89, count: 285 },
    { star: 4, percent: 8, count: 26 },
    { star: 3, percent: 2, count: 6 },
    { star: 2, percent: 1, count: 2 },
    { star: 1, percent: 0, count: 1 },
];

const featuredReview = {
    name: 'Budi Santoso',
    initials: 'BS',
    role: 'Pemilik',
    business: 'Toko Berkah Jaya',
    city: 'Bandung',
    plan: 'Pro AI',
    quote: 'Dulu setiap kulakan sembako saya butuh hampir 1 jam untuk mencatat barang masuk satu per satu di buku. Sekarang tinggal foto tumpukan barang pakai kamera HP — AI langsung mengenali produk ke katalog dan saya tinggal cek jumlahnya. Laporan laba rugi dan margin juga jauh lebih akurat karena HPP terekam otomatis.',
    impacts: [
        { label: 'Waktu Restok', value: '5× Lebih Cepat' },
        { label: 'Akurasi Stok', value: '99%' },
        { label: 'Selisih Opname', value: 'Turun 80%' },
    ],
};

const reviews: ReviewItem[] = [
    {
        name: 'Siti Aminah',
        initials: 'SA',
        role: 'Owner',
        business: 'Warung Maju Mandiri',
        city: 'Surabaya',
        type: 'tenant',
        usesAi: true,
        plan: 'Basic → Pro AI',
        rating: 5,
        date: 'Des 2026',
        highlight: 'Nyaman satu tangan di HP',
        quote: 'Tampilannya di HP enak banget dipakai satu tangan. Notifikasi stok kritikal yang langsung nyambung ke WA supplier bikin barang terlaris nggak pernah kosong lagi.',
    },
    {
        name: 'Hendra Wijaya',
        initials: 'HW',
        role: 'Direktur',
        business: 'CV Sumber Pangan Nusantara',
        city: 'Surabaya',
        type: 'supplier',
        usesAi: true,
        plan: 'Supplier Pro AI',
        rating: 5,
        date: 'Des 2026',
        highlight: 'Ongkir otomatis akurat',
        quote: 'Katalog multi-satuan kemasan dan kalkulasi ongkir otomatis dari peta sangat membantu tim kami memproses puluhan PO toko setiap minggu tanpa salah hitung.',
    },
    {
        name: 'Dewi Lestari',
        initials: 'DL',
        role: 'Pemilik',
        business: 'Toko Kemasan Lestari',
        city: 'Yogyakarta',
        type: 'tenant',
        usesAi: true,
        plan: 'Pro AI',
        rating: 5,
        date: 'Nov 2026',
        highlight: 'Opname jauh lebih tenang',
        quote: 'Stok opname bulanan jauh lebih tenang karena setiap selisih langsung tercatat di kartu stok. Langganannya juga praktis lewat QRIS langsung di halaman tanpa pindah situs.',
    },
    {
        name: 'Rizky Pratama',
        initials: 'RP',
        role: 'Owner',
        business: 'Pratama Elektronik',
        city: 'Jakarta',
        type: 'tenant',
        usesAi: true,
        plan: 'Unlimited AI',
        rating: 5,
        date: 'Nov 2026',
        highlight: 'Barang & jasa 1 kasir',
        quote: 'Bisa jual barang fisik sekaligus jasa servis dalam satu kasir tanpa jasa ikut memotong stok. Fitur sederhana yang sangat jarang ada di aplikasi kasir lain.',
    },
    {
        name: 'Rina Kartika',
        initials: 'RK',
        role: 'Manajer',
        business: 'PT Bersih Kinclong Sejahtera',
        city: 'Semarang',
        type: 'supplier',
        usesAi: false,
        plan: 'Supplier Gratis',
        rating: 5,
        date: 'Nov 2026',
        highlight: 'Invoice QR terpercaya',
        quote: 'Invoice PDF dengan QR verifikasi membuat toko langganan lebih percaya. Piutang tempo juga terpantau rapi dalam satu halaman.',
    },
    {
        name: 'Agus Salim',
        initials: 'AS',
        role: 'Pemilik',
        business: 'Toko Sembako Makmur',
        city: 'Malang',
        type: 'tenant',
        usesAi: false,
        plan: 'Free / Basic',
        rating: 5,
        date: 'Okt 2026',
        highlight: 'Multi-satuan ½ kg praktis',
        quote: 'Jual telur dan gula pasir sekarang gampang banget. Ada pilihan 1 kg, ½ kg, sampai ¼ kg di kasir dan stok dasar langsung berkurang sesuai pecahan.',
    },
    {
        name: 'Dedi Kurniawan',
        initials: 'DK',
        role: 'Owner',
        business: 'Toko Plastik & Kemasan Murni',
        city: 'Surabaya',
        type: 'supplier',
        usesAi: true,
        plan: 'Supplier Pro AI',
        rating: 4,
        date: 'Okt 2026',
        highlight: 'Restok gudang cepat',
        quote: 'Fitur scan AI barang masuk untuk stok gudang sangat memotong waktu input saat barang dari pabrik datang. Tinggal cek hasil deteksi dan simpan.',
    },
    {
        name: 'Maya Puspita',
        initials: 'MP',
        role: 'Owner',
        business: 'Minimarket Cahaya Pagi',
        city: 'Bekasi',
        type: 'tenant',
        usesAi: true,
        plan: 'Pro AI',
        rating: 5,
        date: 'Okt 2026',
        highlight: 'Pengeluaran PO rapi',
        quote: 'Pesanan PO ke supplier otomatis tercatat di pengeluaran dengan kategori khusus. Di akhir bulan tinggal lihat laporan laba bersih tanpa hitung ulang manual.',
    },
    {
        name: 'Anton Prasetyo',
        initials: 'AP',
        role: 'Owner',
        business: 'UD Snack & Biskuit Jaya',
        city: 'Sidoarjo',
        type: 'supplier',
        usesAi: false,
        plan: 'Supplier Gratis',
        rating: 5,
        date: 'Sep 2026',
        highlight: 'Info isi kemasan jelas',
        quote: 'Di katalog grosir kami bisa tulis isi per dus/box dengan jelas, jadi toko pelanggan nggak bingung lagi waktu memasukkan barang ke stok mereka sendiri.',
    },
];

function Stars({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
    const iconClass = size === 'md' ? 'size-4.5' : 'size-3.5';
    return (
        <div className="flex items-center gap-0.5 text-primary" aria-label={`Rating ${rating} dari 5`}>
            {Array.from({ length: 5 }).map((_, idx) => (
                <Star
                    key={idx}
                    className={
                        idx < rating
                            ? `${iconClass} fill-current`
                            : `${iconClass} text-muted-foreground/30`
                    }
                />
            ))}
        </div>
    );
}

export default function ReviewsPage({ canonicalUrl }: { canonicalUrl?: string }) {
    const [filter, setFilter] = useState<ReviewCategory>('all');

    const filteredReviews = useMemo(() => {
        if (filter === 'tenant') return reviews.filter((r) => r.type === 'tenant');
        if (filter === 'supplier') return reviews.filter((r) => r.type === 'supplier');
        if (filter === 'ai') return reviews.filter((r) => r.usesAi);
        return reviews;
    }, [filter]);

    return (
        <PublicLayout>
            <PublicSeo
                title="Ulasan Pelanggan — Inventrack"
                description="Rating 4.9/5 dari 320+ ulasan nyata pemilik toko retail, warung, minimarket, dan supplier grosir yang menggunakan Inventrack setiap hari."
                canonicalUrl={canonicalUrl}
                keywords="ulasan inventrack, testimoni aplikasi kasir pos, review pos ai indonesia"
                jsonLd={{
                    '@context': 'https://schema.org',
                    '@type': 'SoftwareApplication',
                    name: 'Inventrack',
                    applicationCategory: 'BusinessApplication',
                    operatingSystem: 'Web',
                    aggregateRating: {
                        '@type': 'AggregateRating',
                        ratingValue: '4.9',
                        reviewCount: '320',
                        bestRating: '5',
                        worstRating: '1',
                    },
                }}
            />

            {/* Hero with subtle backdrop */}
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

                <div className="relative mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 sm:py-16">
                    <div className="mx-auto max-w-3xl space-y-4 text-center">
                        <Badge
                            variant="secondary"
                            className="gap-1.5 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                        >
                            <MessageSquareQuote className="size-3.5" />
                            4.9 / 5 dari 320+ Ulasan Terverifikasi
                        </Badge>
                        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                            Dipercaya Pemilik Toko &amp;{' '}
                            <span className="text-primary">Supplier Grosir</span>
                        </h1>
                        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                            Simak bagaimana pelaku usaha UMKM di seluruh Indonesia menghemat waktu pencatatan stok, mempercepat transaksi kasir, dan merapikan pesanan PO bersama Inventrack.
                        </p>
                    </div>

                    {/* Rating Summary & Breakdown */}
                    <Card className="mx-auto max-w-4xl gap-0 border-border/80 bg-card py-0 shadow-none">
                        <CardContent className="grid gap-6 p-6 md:grid-cols-12 md:items-center md:p-8">
                            <div className="flex flex-col items-center justify-center gap-2 text-center md:col-span-4 md:border-r md:pr-6">
                                <p className="text-5xl font-bold tracking-tight text-foreground">
                                    4.9
                                </p>
                                <Stars rating={5} size="md" />
                                <p className="text-xs text-muted-foreground">
                                    Berdasarkan <strong className="text-foreground">320+</strong> ulasan pengguna
                                </p>
                                <Badge variant="outline" className="mt-1 gap-1.5 text-[11px]">
                                    <ThumbsUp className="size-3 text-primary" />
                                    98% merekomendasikan
                                </Badge>
                            </div>

                            <div className="space-y-2.5 md:col-span-8 md:pl-2">
                                {ratingBreakdown.map((row) => (
                                    <div key={row.star} className="flex items-center gap-3 text-xs">
                                        <span className="flex w-10 shrink-0 items-center justify-end gap-1 font-medium text-muted-foreground">
                                            {row.star}
                                            <Star className="size-3 fill-primary text-primary" />
                                        </span>
                                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                                            <div
                                                className="h-full rounded-full bg-primary transition-all duration-500"
                                                style={{ width: `${row.percent}%` }}
                                            />
                                        </div>
                                        <span className="w-10 shrink-0 text-right tabular-nums text-muted-foreground">
                                            {row.count}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </section>

            <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:space-y-14 sm:px-6 sm:py-16">
                {/* Unified Impact Metrics Bar */}
                <section>
                    <div className="grid grid-cols-2 divide-y overflow-hidden rounded-2xl border bg-card md:grid-cols-4 md:divide-x md:divide-y-0">
                        {stats.map((item, idx) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.label}
                                    className="flex flex-col items-center justify-center gap-1 p-6 text-center transition-colors hover:bg-primary/[0.03]"
                                >
                                    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                        <Icon
                                            className={
                                                idx === 0
                                                    ? 'size-4 text-primary'
                                                    : 'size-4 text-muted-foreground/70'
                                            }
                                        />
                                        <span>{item.label}</span>
                                    </div>
                                    <p
                                        className={
                                            idx === 0
                                                ? 'text-3xl font-bold tracking-tight text-primary tabular-nums sm:text-4xl'
                                                : 'text-3xl font-bold tracking-tight text-foreground tabular-nums sm:text-4xl'
                                        }
                                    >
                                        {item.value}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Featured Case-Study Spotlight */}
                <section>
                    <Card className="gap-0 overflow-hidden rounded-2xl border-primary/30 bg-primary/5 py-0 shadow-none">
                        <div className="grid lg:grid-cols-12">
                            <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-8">
                                <div className="space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge className="gap-1 rounded-md bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
                                                <Quote className="size-3" />
                                                Kisah Pilihan
                                            </Badge>
                                            <Badge
                                                variant="outline"
                                                className="gap-1 rounded-md bg-background/80 px-2 py-0.5 text-[11px]"
                                            >
                                                <BadgeCheck className="size-3 text-primary" />
                                                {featuredReview.plan}
                                            </Badge>
                                        </div>
                                        <Stars rating={5} size="sm" />
                                    </div>

                                    <blockquote className="text-base leading-relaxed font-medium text-foreground sm:text-lg lg:text-xl lg:leading-relaxed">
                                        &ldquo;{featuredReview.quote}&rdquo;
                                    </blockquote>
                                </div>

                                <div className="flex items-center gap-3 border-t border-primary/15 pt-5">
                                    <Avatar className="size-11 border border-primary/20">
                                        <AvatarFallback className="bg-primary text-sm font-bold text-primary-foreground">
                                            {featuredReview.initials}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="flex items-center gap-1.5 text-sm font-bold">
                                            {featuredReview.name}
                                            <BadgeCheck className="size-4 text-primary" />
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {featuredReview.role} {featuredReview.business} • {featuredReview.city}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 divide-x border-t border-primary/15 bg-background/70 lg:col-span-4 lg:grid-cols-1 lg:divide-x-0 lg:divide-y lg:border-t-0 lg:border-l">
                                {featuredReview.impacts.map((impact) => (
                                    <div
                                        key={impact.label}
                                        className="flex flex-col items-center justify-center px-3 py-5 text-center lg:items-start lg:px-7 lg:py-6 lg:text-left"
                                    >
                                        <p className="text-xl font-bold tracking-tight text-primary sm:text-2xl">
                                            {impact.value}
                                        </p>
                                        <p className="mt-1 text-[11px] font-medium text-muted-foreground sm:text-xs">
                                            {impact.label}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Card>
                </section>

                {/* Filterable Reviews Grid */}
                <section className="space-y-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div className="space-y-1">
                            <h2 className="text-2xl font-bold tracking-tight">Semua Ulasan Pengguna</h2>
                            <p className="text-sm text-muted-foreground">
                                Filter berdasarkan peran usaha atau pengguna fitur AI Camera.
                            </p>
                        </div>

                        <Tabs
                            value={filter}
                            onValueChange={(value) => setFilter(value as ReviewCategory)}
                        >
                            <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl p-1 sm:inline-flex sm:h-11 sm:w-auto sm:gap-0">
                                <TabsTrigger value="all" className="h-9 rounded-lg px-3 text-xs font-medium sm:h-full sm:text-sm">
                                    Semua ({reviews.length})
                                </TabsTrigger>
                                <TabsTrigger value="tenant" className="h-9 gap-1.5 rounded-lg px-3 text-xs font-medium sm:h-full sm:text-sm">
                                    <Store className="size-3.5" />
                                    Toko
                                </TabsTrigger>
                                <TabsTrigger value="supplier" className="h-9 gap-1.5 rounded-lg px-3 text-xs font-medium sm:h-full sm:text-sm">
                                    <Truck className="size-3.5" />
                                    Supplier
                                </TabsTrigger>
                                <TabsTrigger value="ai" className="h-9 gap-1.5 rounded-lg px-3 text-xs font-medium sm:h-full sm:text-sm">
                                    <Camera className="size-3.5" />
                                    AI Scan
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredReviews.map((t, idx) => (
                                <Card
                                    key={t.name}
                                    className={`flex flex-col gap-0 overflow-hidden py-0 shadow-none transition-colors hover:border-primary/40 ${
                                        idx === 0 ? 'border-primary/35 bg-primary/5' : 'bg-card'
                                    }`}
                                >
                                    <CardHeader className="space-y-3 p-5 pb-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <Stars rating={t.rating} />
                                            <span className="text-[11px] text-muted-foreground">{t.date}</span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <Badge
                                                variant="secondary"
                                                className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                                            >
                                                {t.highlight}
                                            </Badge>
                                            <Badge
                                                variant="outline"
                                                className="rounded-md bg-background/70 px-2 py-0.5 text-[10px]"
                                            >
                                                {t.plan}
                                            </Badge>
                                        </div>
                                    </CardHeader>

                                    <CardContent className="flex-1 px-5 pb-4">
                                        <p className="text-sm leading-relaxed text-foreground/90">
                                            &ldquo;{t.quote}&rdquo;
                                        </p>
                                    </CardContent>

                                    <div className="flex items-center gap-3 border-t bg-muted/20 px-5 py-3.5">
                                        <Avatar className="size-9 border border-primary/15">
                                            <AvatarFallback className="bg-primary/12 text-xs font-semibold text-primary">
                                                {t.initials}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0 flex-1">
                                            <p className="flex items-center gap-1 truncate text-sm font-semibold">
                                                {t.name}
                                                <BadgeCheck className="size-3.5 shrink-0 text-primary" />
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {t.business} • {t.city}
                                            </p>
                                        </div>
                                    </div>
                                </Card>
                        ))}
                    </div>
                </section>

                {/* CTA Card */}
                <Card className="gap-0 border-primary/30 bg-primary/5 py-0 shadow-none">
                    <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
                        <div className="space-y-1">
                            <h2 className="text-lg font-bold sm:text-xl">
                                Giliran Usaha Anda Merasakan Kemudahannya
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Daftar gratis tanpa kartu kredit, atau jelajahi dulu dengan akun demo di halaman panduan.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild size="sm" className="h-10 rounded-xl px-5">
                                <Link href={register()}>
                                    Daftar Gratis
                                    <ArrowRight className="ml-1.5 size-4" />
                                </Link>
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
