import { Link } from '@inertiajs/react';
import { ArrowUpRight, LockKeyhole, ShieldCheck } from 'lucide-react';
import { PublicSeo } from '@/components/public-seo';
import { Button } from '@/components/ui/button';
import PublicLayout from '@/layouts/public-layout';

const TERMSFEED_URL = 'https://www.termsfeed.com/live/bf9beb88-4319-463b-adbb-eb8ffd7ce2d8';

const sections = [
    {
        title: 'Data yang Kami Kumpulkan',
        body: 'Kami mengolah data akun, informasi toko/supplier, data transaksi, log penggunaan, dan data pilihan pemakai sebagaimana dibutuhkan untuk menjalankan layanan Inventrack.',
    },
    {
        title: 'Penggunaan Data',
        body: 'Data digunakan untuk menyediakan akun, memproses transaksi/pembayaran, mengirim notifikasi, menjaga keamanan, dan memenuhi kewajiban hukum.',
    },
    {
        title: 'Berbagi Data',
        body: 'Data dapat dibagi dengan penyedia layanan pihak ketiga yang mendukung operasional (mis. pembayaran, email, dan infrastruktur) hanya sesuai kebutuhan.',
    },
    {
        title: 'Keamanan',
        body: 'Kami menerapkan langkah administratif dan teknis untuk melindungi data, tetapi tidak ada sistem yang sepenuhnya bebas dari risiko penyerang.',
    },
];

export default function PrivacyPage({ canonicalUrl }: { canonicalUrl?: string }) {
    return (
        <PublicLayout>
            <PublicSeo
                title="Kebijakan Privasi — Inventrack"
                description="Baca kebijakan privasi Inventrack, termasuk tautan kebijakan lengkap dari TermsFeed, seputar data, penggunaan data, berbagi data, dan keamanan."
                canonicalUrl={canonicalUrl}
                keywords="kebijakan privasi, privasi inventrack, data pribadi, termsfeed"
            />

            <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
                <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">Legal</p>
                    <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Kebijakan Privasi</h1>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                        Kebijakan ini menjelaskan bagaimana Inventrack mengolah dan melindungi informasi yang Anda berikan saat menggunakan platform kami.
                    </p>
                </div>

                <div className="mt-8 rounded-2xl border bg-muted/20 p-5 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex gap-3">
                            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                            <div className="space-y-1.5">
                                <h2 className="font-semibold">Kebijakan lengkap dari TermsFeed</h2>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    Untuk dokumen kebijakan privasi lengkap dan resmi, silakan buka tautan berikut. Tautan ini dibuka di tab baru.
                                </p>
                            </div>
                        </div>
                        <Button asChild size="sm">
                            <a href={TERMSFEED_URL} target="_blank" rel="noopener noreferrer">
                                Buka TermsFeed
                                <ArrowUpRight className="ml-1 size-4" />
                            </a>
                        </Button>
                    </div>
                </div>

                <div className="mt-10 space-y-8">
                    {sections.map((section) => (
                        <section key={section.title} className="space-y-2">
                            <h2 className="text-lg font-bold tracking-tight">{section.title}</h2>
                            <p className="text-sm leading-relaxed text-muted-foreground">{section.body}</p>
                        </section>
                    ))}
                </div>

                <section className="mt-10 space-y-2 rounded-2xl border bg-card p-5">
                    <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
                        <LockKeyhole className="size-4 text-primary" />
                        Hubungi Kami
                    </h2>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                        Jika Anda memiliki pertanyaan tentang kebijakan privasi ini, silakan hubungi tim Inventrack melalui halaman Kontak.
                    </p>
                    <Button asChild variant="outline" size="sm">
                        <Link href="/kontak">Ke Halaman Kontak</Link>
                    </Button>
                </section>
            </article>
        </PublicLayout>
    );
}