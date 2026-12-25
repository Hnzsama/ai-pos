import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    Crown,
    HelpCircle,
    MessageCircle,
    Search,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import PublicLayout from '@/layouts/public-layout';
import { cn } from '@/lib/utils';

type FaqItem = {
    category: 'Umum' | 'AI Camera' | 'Pembayaran' | 'Stok & PO' | 'Supplier' | 'Keamanan';
    question: string;
    answer: string;
};

const categories = [
    'Semua',
    'Umum',
    'AI Camera',
    'Pembayaran',
    'Stok & PO',
    'Supplier',
    'Keamanan',
] as const;

type CategoryFilter = (typeof categories)[number];

const faqs: FaqItem[] = [
    {
        category: 'Umum',
        question: 'Apakah Inventrack bisa dipakai di HP dan komputer sekaligus?',
        answer: 'Ya. Antarmuka Tenant dan Supplier dirancang mobile-first agar nyaman dipakai satu tangan di HP (360px–430px), sekaligus tetap rapi dan lega saat dibuka di tablet maupun desktop.',
    },
    {
        category: 'Umum',
        question: 'Apa bedanya akun Tenant Toko dan Supplier Grosir?',
        answer: 'Tenant Toko berfokus pada kasir POS, stok retail, multi-satuan jual, stok opname, pengeluaran, dan pembelian barang ke supplier. Supplier Grosir berfokus pada katalog grosir, penerimaan pesanan PO dari toko, ongkir jarak otomatis, dan tagihan tempo.',
    },
    {
        category: 'Umum',
        question: 'Apakah saya bisa menjual barang fisik sekaligus jasa dalam satu kasir?',
        answer: 'Bisa. Saat menambah produk, Anda dapat memilih tipe Produk Fisik (mengurangi stok otomatis) atau Jasa (tidak memotong stok), sehingga keduanya bisa digabung dalam satu transaksi kasir.',
    },
    {
        category: 'AI Camera',
        question: 'Bagaimana cara kerja AI Camera Stock Recognition?',
        answer: 'Anda cukup mengambil foto satu atau beberapa barang sekaligus saat barang masuk/keluar. Server akan mencocokkan barang dengan katalog Anda dan memasukkannya ke keranjang konfirmasi agar Anda bisa mengecek qty dan HPP sebelum disimpan.',
    },
    {
        category: 'AI Camera',
        question: 'Apa yang terjadi jika kuota scan AI saya habis?',
        answer: 'Seluruh fitur kasir POS, laporan, dan input stok manual tetap berjalan normal tanpa batas. Anda dapat meningkatkan paket atau menunggu periode reset kuota berikutnya untuk melanjutkan scan AI otomatis.',
    },
    {
        category: 'AI Camera',
        question: 'Apakah Supplier juga mendapatkan fitur AI Scan barang masuk?',
        answer: 'Ya. Supplier dapat berlangganan paket Supplier Pro AI (150 scan/bulan) atau Supplier Unlimited AI untuk mempercepat pencatatan barang masuk gudang dari foto restok.',
    },
    {
        category: 'Pembayaran',
        question: 'Bagaimana cara membayar paket langganan Inventrack?',
        answer: 'Pilih paket dan metode pembayaran aktif (QRIS atau Virtual Account bank) terlebih dahulu. Biaya admin langsung terhitung transparan sebelum tagihan dibuat. Kode QRIS atau nomor VA tampil langsung di halaman pembayaran tanpa redirect keluar situs.',
    },
    {
        category: 'Pembayaran',
        question: 'Apakah paket langsung aktif setelah saya membayar?',
        answer: 'Ya. Setelah Midtrans mengonfirmasi pembayaran melalui webhook otomatis atau pengecekan status di halaman pembayaran, paket dan kuota AI Anda langsung aktif secara otomatis tanpa perlu menunggu persetujuan manual admin.',
    },
    {
        category: 'Pembayaran',
        question: 'Bisakah saya mengganti metode pembayaran jika sudah terlanjur memilih?',
        answer: 'Bisa. Selama tagihan masih berstatus Menunggu Pembayaran, Anda dapat menekan tombol Ganti Metode atau membatalkan tagihan langsung dari halaman pembayaran.',
    },
    {
        category: 'Stok & PO',
        question: 'Bagaimana cara kerja multi-satuan dan satuan pecahan (seperti ½ kg)?',
        answer: 'Anda cukup membuat 1 produk dengan satuan dasar (misal kg atau sachet), lalu tambahkan satuan jual tambahan dengan faktor konversi (misal ½ kg = ×0.5 atau renceng = ×10). Saat kasir memilih satuan tersebut, stok dasar otomatis terpotong sesuai konversinya.',
    },
    {
        category: 'Stok & PO',
        question: 'Bagaimana jika supplier langganan saya belum terdaftar di Inventrack?',
        answer: 'Anda tetap dapat menambahkan supplier secara manual (nama, PIC, nomor WhatsApp, dan alamat/lokasi) lalu mengirim daftar pesanan melalui template chat WhatsApp yang otomatis disiapkan sistem.',
    },
    {
        category: 'Stok & PO',
        question: 'Apakah pembelian barang via PO otomatis masuk ke laporan pengeluaran?',
        answer: 'Ya. Pesanan PO otomatis tercatat ke menu Pengeluaran pada kategori khusus tetap "Pesanan PO" yang tidak dapat dihapus atau diubah agar perhitungan biaya dan laba rugi toko tetap akurat.',
    },
    {
        category: 'Supplier',
        question: 'Bagaimana cara kerja ongkir otomatis untuk pesanan PO?',
        answer: 'Cukup tentukan titik lokasi gudang supplier dan alamat toko di peta. Sistem menghitung jarak menggunakan OSRM dan mengalikan dengan tarif ongkir per kilometer yang ditetapkan supplier.',
    },
    {
        category: 'Supplier',
        question: 'Bagaimana cara mengaktifkan metode pembayaran Midtrans milik supplier sendiri?',
        answer: 'Masukkan Server Key & Client Key Midtrans di menu Profil Supplier, lalu salin Payment Notification URL (webhook) yang tersedia ke dashboard Midtrans Anda. Setelah itu menu Metode Pembayaran Supplier otomatis terbuka.',
    },
    {
        category: 'Keamanan',
        question: 'Apakah data toko saya aman dan terpisah dari toko lain?',
        answer: 'Tentu. Inventrack menerapkan isolasi multi-tenant ketat di level backend (global scope, policy, dan middleware) serta mencatat setiap mutasi stok di dalam DB transaction beserta riwayat kartu stok permanen.',
    },
];

const quickLinks = [
    {
        icon: BookOpen,
        title: 'Panduan Per Menu',
        desc: 'Langkah lengkap setiap menu Admin, Tenant, dan Supplier.',
        href: '/panduan',
    },
    {
        icon: Crown,
        title: 'Paket & Harga',
        desc: 'Bandingkan fitur paket Gratis, Pro AI, dan Unlimited AI.',
        href: '/paket',
    },
    {
        icon: MessageCircle,
        title: 'Hubungi Tim Kami',
        desc: 'Konsultasi langsung atau minta demo via WhatsApp.',
        href: '/kontak',
    },
];

export default function FaqPage({ canonicalUrl }: { canonicalUrl?: string }) {
    const [query, setQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('Semua');

    const countByCategory = useMemo(() => {
        const counts: Record<string, number> = { Semua: faqs.length };
        for (const f of faqs) {
            counts[f.category] = (counts[f.category] ?? 0) + 1;
        }
        return counts;
    }, []);

    const filteredFaqs = useMemo(() => {
        const q = query.trim().toLowerCase();
        return faqs.filter((f) => {
            const matchCat = selectedCategory === 'Semua' || f.category === selectedCategory;
            if (!matchCat) return false;
            if (!q) return true;
            return (
                f.question.toLowerCase().includes(q) ||
                f.answer.toLowerCase().includes(q) ||
                f.category.toLowerCase().includes(q)
            );
        });
    }, [query, selectedCategory]);

    return (
        <PublicLayout>
            <Head title="FAQ — Pertanyaan Umum Inventrack">
                <meta
                    name="description"
                    content="Jawaban lengkap atas pertanyaan yang sering diajukan seputar Inventrack: AI Camera, Kasir POS, multi-satuan, PO supplier, pembayaran Midtrans, dan keamanan data."
                />
                {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
            </Head>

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

                <div className="relative mx-auto max-w-4xl space-y-5 px-4 py-12 text-center sm:px-6 sm:py-16">
                    <Badge
                        variant="secondary"
                        className="gap-1.5 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                    >
                        <HelpCircle className="size-3.5" />
                        Pusat Bantuan • {faqs.length} Pertanyaan Umum
                    </Badge>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                        Ada Pertanyaan Seputar <span className="text-primary">Inventrack?</span>
                    </h1>
                    <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Temukan jawaban cepat seputar penggunaan harian, AI Camera, multi-satuan, pesanan PO supplier, pembayaran Midtrans, dan keamanan data.
                    </p>

                    <div className="relative mx-auto max-w-lg pt-2">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 mt-1 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Cari kata kunci, misal: QRIS, AI, ongkir, satuan..."
                            className="h-12 rounded-xl bg-background/90 pr-10 pl-10 shadow-sm"
                        />
                        {query && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute top-1/2 right-1.5 mt-1 size-8 -translate-y-1/2"
                                onClick={() => setQuery('')}
                                aria-label="Hapus pencarian"
                            >
                                <X className="size-4" />
                            </Button>
                        )}
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-4xl space-y-10 px-4 py-10 sm:px-6 sm:py-14">
                {/* Category Filter Pills */}
                <div className="flex flex-wrap items-center justify-center gap-2">
                    {categories.map((cat) => {
                        const active = selectedCategory === cat;
                        return (
                            <Button
                                key={cat}
                                type="button"
                                variant={active ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setSelectedCategory(cat)}
                                className={cn(
                                    'h-9 rounded-full px-3.5 text-xs font-medium',
                                    !active && 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {cat}
                                <span
                                    className={cn(
                                        'ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] tabular-nums',
                                        active
                                            ? 'bg-primary-foreground/20 text-primary-foreground'
                                            : 'bg-muted text-muted-foreground',
                                    )}
                                >
                                    {countByCategory[cat] ?? 0}
                                </span>
                            </Button>
                        );
                    })}
                </div>

                {/* FAQ List */}
                <section>
                    {filteredFaqs.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                                <Search className="mb-3 size-8 text-muted-foreground/50" />
                                <p className="text-sm font-semibold">
                                    Tidak ada pertanyaan yang cocok
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Coba ubah kategori atau gunakan kata kunci yang lebih singkat.
                                </p>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="mt-4 h-9 rounded-xl"
                                    onClick={() => {
                                        setQuery('');
                                        setSelectedCategory('Semua');
                                    }}
                                >
                                    Reset Filter
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <Accordion type="single" collapsible className="space-y-3">
                            {filteredFaqs.map((faq, idx) => (
                                <AccordionItem
                                    key={faq.question}
                                    value={`faq-${idx}`}
                                    className="rounded-2xl border border-border/80 bg-gradient-to-b from-card to-muted/15 px-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all last:border-b hover:border-primary/40 data-[state=open]:border-primary/40 data-[state=open]:shadow-md sm:px-5"
                                >
                                    <AccordionTrigger className="items-center py-4 text-left hover:no-underline">
                                        <div className="flex flex-1 flex-wrap items-center justify-between gap-2 pr-3 sm:flex-nowrap">
                                            <span className="text-sm font-semibold leading-snug sm:text-[15px]">
                                                {faq.question}
                                            </span>
                                            <Badge
                                                variant="secondary"
                                                className="shrink-0 bg-primary/10 text-[10px] font-medium text-primary"
                                            >
                                                {faq.category}
                                            </Badge>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="pb-4 pt-0 text-sm leading-relaxed text-muted-foreground">
                                        <Separator className="mb-3" />
                                        {faq.answer}
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    )}
                </section>

                {/* Helpful Links */}
                <section className="space-y-4 pt-2">
                    <h2 className="text-center text-lg font-bold tracking-tight">
                        Jelajahi Informasi Lainnya
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-3">
                        {quickLinks.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link key={item.href} href={item.href} className="group block">
                                    <Card className="h-full gap-0 bg-gradient-to-b from-card to-muted/20 py-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/50 group-hover:shadow-md">
                                        <CardContent className="space-y-2.5 p-5">
                                            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-primary/15">
                                                <Icon className="size-4.5" />
                                            </div>
                                            <p className="flex items-center gap-1 text-sm font-semibold group-hover:text-primary">
                                                {item.title}
                                                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                                            </p>
                                            <p className="text-xs leading-relaxed text-muted-foreground">
                                                {item.desc}
                                            </p>
                                        </CardContent>
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>
                </section>

                {/* Bottom CTA */}
                <Card className="relative gap-0 overflow-hidden border-primary/25 bg-gradient-to-br from-primary/10 via-primary/[0.04] to-card py-0 ring-1 ring-primary/10">
                    <div className="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full bg-primary/15 blur-3xl" />
                    <CardContent className="relative flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
                        <div className="space-y-1">
                            <h2 className="text-lg font-bold">Pertanyaan Anda Belum Terjawab?</h2>
                            <p className="text-sm text-muted-foreground">
                                Tim dukungan kami siap membantu Anda langsung melalui WhatsApp.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild size="sm" className="h-10 rounded-xl px-5">
                                <Link href="/kontak">
                                    Hubungi Kami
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
