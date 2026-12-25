import { Head, Link } from '@inertiajs/react';
import { HelpCircle, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import PublicLayout from '@/layouts/public-layout';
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

type FaqItem = {
    category: string;
    question: string;
    answer: string;
};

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
        category: 'Stok & PO',
        question: 'Bagaimana jika supplier langganan saya belum terdaftar di Inventrack?',
        answer: 'Anda tetap dapat menambahkan supplier secara manual (nama, PIC, nomor WhatsApp, dan alamat/lokasi) lalu mengirim daftar pesanan melalui template chat WhatsApp yang otomatis disiapkan sistem.',
    },
    {
        category: 'Stok & PO',
        question: 'Apakah pembelian barang via PO otomatis masuk ke laporan pengeluaran?',
        answer: 'Ya. Pesanan PO otomatis tercatat ke menu Pengeluaran pada kategori khusus tetap "Pesanan PO" sehingga perhitungan biaya dan laba rugi toko tetap rapi dan akurat.',
    },
    {
        category: 'Keamanan',
        question: 'Apakah data toko saya aman dan terpisah dari toko lain?',
        answer: 'Tentu. Inventrack menerapkan isolasi multi-tenant ketat di level backend (global scope, policy, dan middleware) serta mencatat setiap transaksi stok di dalam DB transaction beserta riwayat kartu stok permanen.',
    },
];

export default function FaqPage({ canonicalUrl }: { canonicalUrl?: string }) {
    const [query, setQuery] = useState('');

    const filteredFaqs = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return faqs;
        return faqs.filter(
            (f) =>
                f.question.toLowerCase().includes(q) ||
                f.answer.toLowerCase().includes(q) ||
                f.category.toLowerCase().includes(q),
        );
    }, [query]);

    return (
        <PublicLayout>
            <Head title="FAQ — Pertanyaan Umum Inventrack">
                <meta
                    name="description"
                    content="Jawaban lengkap atas pertanyaan yang sering diajukan seputar Inventrack: AI Camera, Kasir POS, multi-satuan, PO supplier, pembayaran Midtrans, dan keamanan data."
                />
                {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
            </Head>

            <div className="mx-auto max-w-4xl space-y-10 px-4 py-10 sm:px-6 sm:py-14">
                <section className="space-y-4 text-center">
                    <Badge variant="secondary" className="gap-1.5 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                        <HelpCircle className="size-3.5" />
                        Tanya Jawab
                    </Badge>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        Pertanyaan yang Sering Diajukan
                    </h1>
                    <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Temukan jawaban cepat seputar penggunaan, langganan AI Camera, pembayaran Midtrans, dan keamanan multi-tenant di Inventrack.
                    </p>

                    <div className="relative mx-auto max-w-md pt-2">
                        <Search className="pointer-events-none absolute top-1/2 left-3 mt-1 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Cari pertanyaan..."
                            className="h-11 rounded-xl pr-9 pl-9"
                        />
                        {query && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute top-1/2 right-1 mt-1 size-8 -translate-y-1/2"
                                onClick={() => setQuery('')}
                                aria-label="Hapus pencarian"
                            >
                                <X className="size-3.5" />
                            </Button>
                        )}
                    </div>
                </section>

                <section>
                    {filteredFaqs.length === 0 ? (
                        <Card>
                            <CardContent className="py-12 text-center">
                                <p className="text-sm font-medium">Tidak ada pertanyaan yang cocok.</p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Coba kata kunci lain atau hubungi tim kami langsung.
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <Accordion type="single" collapsible className="space-y-3">
                            {filteredFaqs.map((faq, idx) => (
                                <AccordionItem
                                    key={faq.question}
                                    value={`faq-${idx}`}
                                    className="rounded-xl border bg-card px-4 sm:px-5"
                                >
                                    <AccordionTrigger className="py-4 text-left hover:no-underline">
                                        <div className="space-y-1 pr-3">
                                            <Badge variant="outline" className="text-[10px]">
                                                {faq.category}
                                            </Badge>
                                            <p className="text-sm font-semibold sm:text-base">
                                                {faq.question}
                                            </p>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                                        {faq.answer}
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    )}
                </section>

                <Card className="border-primary/20 bg-primary/5">
                    <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
                        <div>
                            <h2 className="text-base font-bold">Pertanyaan Anda Belum Terjawab?</h2>
                            <p className="text-sm text-muted-foreground">
                                Baca panduan per menu atau kirim pesan langsung ke tim dukungan kami.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild variant="outline" size="sm" className="h-9 rounded-xl">
                                <Link href="/panduan">Buka Panduan</Link>
                            </Button>
                            <Button asChild size="sm" className="h-9 rounded-xl">
                                <Link href="/kontak">Hubungi Kami</Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </PublicLayout>
    );
}
