import { Head, Link } from '@inertiajs/react';
import { ArrowRight, MessageSquareQuote, Star } from 'lucide-react';
import PublicLayout from '@/layouts/public-layout';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { register } from '@/routes';

const stats = [
    { value: '4.9 / 5', label: 'Rating Kepuasan' },
    { value: '1.200+', label: 'Toko & Supplier Aktif' },
    { value: '45.000+', label: 'Scan Barang AI / Bulan' },
    { value: '99.9%', label: 'Stabilitas Sistem' },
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
        role: 'Direktur CV Sumber Pangan',
        city: 'Surabaya',
        plan: 'Supplier Pro AI',
        rating: 5,
        quote: 'Katalog multi-satuan kemasan dan kalkulasi ongkir otomatis dari peta sangat membantu tim kami memproses puluhan PO toko setiap minggu tanpa salah hitung.',
    },
    {
        name: 'Dewi Lestari',
        initials: 'DL',
        role: 'Pemilik Toko Kemasan Lestari',
        city: 'Yogyakarta',
        plan: 'Pro AI',
        rating: 5,
        quote: 'Stok opname bulanan jauh lebih tenang karena setiap selisih langsung tercatat di kartu stok. Langganannya juga praktis lewat QRIS langsung di halaman.',
    },
    {
        name: 'Rizky Pratama',
        initials: 'RP',
        role: 'Owner Pratama Elektronik',
        city: 'Jakarta',
        plan: 'Unlimited AI',
        rating: 5,
        quote: 'Bisa jual barang fisik sekaligus jasa servis dalam satu kasir tanpa jasa ikut memotong stok. Fitur sederhana yang sangat jarang ada di aplikasi kasir lain.',
    },
    {
        name: 'Rina Kartika',
        initials: 'RK',
        role: 'Manajer PT Bersih Kinclong',
        city: 'Semarang',
        plan: 'Supplier Gratis',
        rating: 5,
        quote: 'Invoice PDF dengan QR verifikasi membuat toko langganan lebih percaya. Piutang tempo juga terpantau rapi dalam satu halaman.',
    },
];

export default function ReviewsPage({ canonicalUrl }: { canonicalUrl?: string }) {
    return (
        <PublicLayout>
            <Head title="Ulasan Pelanggan — Inventrack">
                <meta
                    name="description"
                    content="Cerita dan ulasan nyata dari pemilik toko retail, warung, minimarket, dan supplier grosir yang menggunakan Inventrack setiap hari."
                />
                {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
            </Head>

            <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
                <section className="max-w-3xl space-y-4">
                    <Badge variant="secondary" className="gap-1.5 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                        <MessageSquareQuote className="size-3.5" />
                        Testimoni Pengguna
                    </Badge>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                        Dipercaya Toko Retail &amp; Supplier Grosir
                    </h1>
                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Pengalaman nyata para pelaku usaha UMKM dalam merapikan stok, mempercepat transaksi kasir, dan menyederhanakan pesanan PO bersama Inventrack.
                    </p>
                </section>

                <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                    {stats.map((item) => (
                        <Card key={item.label}>
                            <CardContent className="p-5 text-center">
                                <p className="text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                                    {item.value}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                                    {item.label}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </section>

                <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {testimonials.map((t) => (
                        <Card key={t.name} className="flex flex-col">
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-0.5 text-primary">
                                        {Array.from({ length: t.rating }).map((_, idx) => (
                                            <Star key={idx} className="size-3.5 fill-current" />
                                        ))}
                                    </div>
                                    <Badge variant="outline" className="text-[11px]">
                                        {t.plan}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="flex flex-1 flex-col justify-between gap-5">
                                <p className="text-sm leading-relaxed text-foreground/90">
                                    &ldquo;{t.quote}&rdquo;
                                </p>
                                <div className="flex items-center gap-3 border-t pt-4">
                                    <Avatar className="size-9">
                                        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                                            {t.initials}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold">{t.name}</p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {t.role} • {t.city}
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </section>

                <Card className="border-primary/20 bg-primary/5">
                    <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="text-lg font-bold">Ingin Merasakan Kemudahannya?</h2>
                            <p className="text-sm text-muted-foreground">
                                Daftar gratis tanpa kartu kredit atau coba langsung dengan akun demo kami.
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
