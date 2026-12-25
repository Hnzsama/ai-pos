import { Link } from '@inertiajs/react';
import { PublicSeo } from '@/components/public-seo';
import type { LucideIcon } from 'lucide-react';
import {
    ArrowRight,
    BookOpen,
    Camera,
    CreditCard,
    Crown,
    HelpCircle,
    MessageCircle,
    Package,
    Search,
    ShieldCheck,
    Store,
    Truck,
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

const categoryIcons: Record<FaqItem['category'], LucideIcon> = {
    Umum: Store,
    'AI Camera': Camera,
    Pembayaran: CreditCard,
    'Stok & PO': Package,
    Supplier: Truck,
    Keamanan: ShieldCheck,
};

export default function FaqPage({ canonicalUrl }: { canonicalUrl?: string }) {
    const [query, setQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('Semua');
    const [openItems, setOpenItems] = useState<string[]>([]);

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
            <PublicSeo
                title="FAQ — Pertanyaan Umum Inventrack"
                description="Jawaban lengkap atas pertanyaan yang sering diajukan seputar Inventrack: AI Camera, Kasir POS, multi-satuan, PO supplier, pembayaran Midtrans, dan keamanan data."
                canonicalUrl={canonicalUrl}
                keywords="faq inventrack, tanya jawab aplikasi kasir pos, cara bayar midtrans qris"
                jsonLd={{
                    '@context': 'https://schema.org',
                    '@type': 'FAQPage',
                    mainEntity: faqs.map((f) => ({
                        '@type': 'Question',
                        name: f.question,
                        acceptedAnswer: {
                            '@type': 'Answer',
                            text: f.answer,
                        },
                    })),
                }}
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
                {/* Category Filter Pills + Expand/Collapse */}
                <div className="flex flex-col items-center gap-3">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        {categories.map((cat) => {
                            const active = selectedCategory === cat;
                            return (
                                <Button
                                    key={cat}
                                    type="button"
                                    variant={active ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => {
                                        setSelectedCategory(cat);
                                        setOpenItems([]);
                                    }}
                                    className={cn(
                                        'h-9 rounded-full px-3.5 text-xs font-medium shadow-none',
                                        !active && 'bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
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

                    {filteredFaqs.length > 0 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 rounded-lg text-xs text-muted-foreground hover:text-foreground"
                            onClick={() => {
                                if (openItems.length > 0) {
                                    setOpenItems([]);
                                } else {
                                    setOpenItems(filteredFaqs.map((f) => f.question));
                                }
                            }}
                        >
                            {openItems.length > 0 ? 'Tutup Semua Jawaban' : 'Buka Semua Jawaban'}
                        </Button>
                    )}
                </div>

                {/* FAQ List */}
                <section>
                    {filteredFaqs.length === 0 ? (
                        <Card className="gap-0 bg-card py-0 shadow-none">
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
                        <Accordion
                            type="multiple"
                            value={openItems}
                            onValueChange={setOpenItems}
                            className="space-y-3"
                        >
                            {filteredFaqs.map((faq) => {
                                const CatIcon = categoryIcons[faq.category];
                                const isOpen = openItems.includes(faq.question);

                                return (
                                    <AccordionItem
                                        key={faq.question}
                                        value={faq.question}
                                        className={cn(
                                            'overflow-hidden rounded-2xl border transition-colors last:border-b',
                                            isOpen
                                                ? 'border-primary/35 bg-primary/5'
                                                : 'bg-card hover:border-primary/40',
                                        )}
                                    >
                                        <AccordionTrigger className="items-center px-4 py-4 text-left hover:no-underline sm:px-5">
                                            <div className="flex flex-1 items-center gap-3 pr-3">
                                                <div
                                                    className={cn(
                                                        'flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors',
                                                        isOpen
                                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                                            : 'bg-primary/12 text-primary',
                                                    )}
                                                >
                                                    <CatIcon className="size-4" />
                                                </div>
                                                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 sm:flex-nowrap">
                                                    <span className="text-sm font-semibold leading-snug sm:text-[15px]">
                                                        {faq.question}
                                                    </span>
                                                    <Badge
                                                        variant="secondary"
                                                        className={cn(
                                                            'shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium',
                                                            isOpen
                                                                ? 'bg-primary/15 text-primary'
                                                                : 'bg-primary/10 text-primary',
                                                        )}
                                                    >
                                                        {faq.category}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="border-t bg-background/70 px-4 py-4 text-sm leading-relaxed text-muted-foreground sm:px-5 sm:pl-[4.25rem]">
                                            {faq.answer}
                                        </AccordionContent>
                                    </AccordionItem>
                                );
                            })}
                        </Accordion>
                    )}
                </section>

                {/* Helpful Links */}
                <section className="space-y-4 pt-2">
                    <h2 className="text-center text-lg font-bold tracking-tight">
                        Jelajahi Informasi Lainnya
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-3">
                        {quickLinks.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link key={item.href} href={item.href} className="group block h-full">
                                    <Card className="flex h-full flex-col gap-0 overflow-hidden bg-card py-0 shadow-none transition-colors group-hover:border-primary/40">
                                        <CardContent className="flex-1 space-y-2.5 p-5">
                                            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                                                <Icon className="size-4.5" />
                                            </div>
                                            <p className="text-sm font-bold group-hover:text-primary">
                                                {item.title}
                                            </p>
                                            <p className="text-xs leading-relaxed text-muted-foreground">
                                                {item.desc}
                                            </p>
                                        </CardContent>
                                        <div className="flex items-center justify-between border-t bg-muted/20 px-5 py-3 text-xs font-medium text-muted-foreground group-hover:text-primary">
                                            <span>Buka Halaman</span>
                                            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                                        </div>
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>
                </section>

                {/* Bottom CTA */}
                <Card className="gap-0 border-primary/30 bg-primary/5 py-0 shadow-none">
                    <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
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
