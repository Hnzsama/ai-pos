import { Link } from '@inertiajs/react';
import { PublicSeo } from '@/components/public-seo';
import {
    ArrowRight,
    BookOpen,
    Check,
    Clock,
    Copy,
    Crown,
    HelpCircle,
    Mail,
    MapPin,
    MessageCircle,
    Send,
    ShieldCheck,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import PublicLayout from '@/layouts/public-layout';

const contactInfo = [
    {
        key: 'wa',
        icon: MessageCircle,
        title: 'WhatsApp Support',
        value: '+62 812-3456-7890',
        copyValue: '081234567890',
        note: 'Respon cepat untuk bantuan teknis & demo.',
    },
    {
        key: 'email',
        icon: Mail,
        title: 'Email Resmi',
        value: 'halo@inventrack.id',
        copyValue: 'halo@inventrack.id',
        note: 'Untuk kerja sama, penawaran, dan pertanyaan umum.',
    },
    {
        key: 'hours',
        icon: Clock,
        title: 'Jam Operasional',
        value: 'Senin – Sabtu, 08.00 – 20.00 WIB',
        copyValue: null,
        note: 'Di luar jam kerja dibalas pada hari kerja berikutnya.',
    },
    {
        key: 'address',
        icon: MapPin,
        title: 'Alamat Kantor',
        value: 'Surabaya, Jawa Timur, Indonesia',
        copyValue: null,
        note: 'Mendukung onboarding toko & supplier di seluruh Indonesia.',
    },
];

const quickLinks = [
    {
        icon: BookOpen,
        title: 'Panduan Per Menu',
        desc: 'Baca langkah penggunaan lengkap & akun demo.',
        href: '/panduan',
    },
    {
        icon: HelpCircle,
        title: 'FAQ Umum',
        desc: 'Jawaban cepat seputar AI, POS, dan pembayaran.',
        href: '/faq',
    },
    {
        icon: Crown,
        title: 'Paket & Harga',
        desc: 'Bandingkan paket Gratis, Pro AI, dan Unlimited AI.',
        href: '/paket',
    },
];

export default function ContactPage({ canonicalUrl }: { canonicalUrl?: string }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState('Tenant / Toko');
    const [message, setMessage] = useState('');
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const copyValue = async (val: string, key: string, label: string) => {
        try {
            await navigator.clipboard.writeText(val);
            setCopiedKey(key);
            toast.success(`${label} berhasil disalin`);
            window.setTimeout(() => setCopiedKey(null), 1600);
        } catch {
            toast.error('Gagal menyalin');
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !message.trim()) {
            toast.error('Mohon isi nama dan pesan Anda terlebih dahulu.');
            return;
        }

        const text = [
            'Halo Tim Inventrack,',
            `Nama: ${name.trim()}`,
            email.trim() ? `Email: ${email.trim()}` : null,
            `Peran: ${role}`,
            '',
            message.trim(),
        ]
            .filter(Boolean)
            .join('\n');

        const waUrl = `https://wa.me/6281234567890?text=${encodeURIComponent(text)}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
        toast.success('Mengarahkan ke WhatsApp untuk mengirim pesan Anda.');
    };

    return (
        <PublicLayout>
            <PublicSeo
                title="Kontak — Inventrack"
                description="Hubungi tim Inventrack untuk demo aplikasi, dukungan teknis Tenant Toko & Supplier Grosir, atau pertanyaan paket langganan."
                canonicalUrl={canonicalUrl}
                keywords="kontak inventrack, hubungi cs inventrack, demo aplikasi kasir pos"
                jsonLd={canonicalUrl ? {
                    '@context': 'https://schema.org',
                    '@type': 'BreadcrumbList',
                    itemListElement: [
                        { '@type': 'ListItem', position: 1, name: 'Beranda', item: canonicalUrl.replace('/kontak', '/') },
                        { '@type': 'ListItem', position: 2, name: 'Kontak', item: canonicalUrl },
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

                <div className="relative mx-auto max-w-4xl space-y-5 px-4 py-12 text-center sm:px-6 sm:py-16">
                    <Badge
                        variant="secondary"
                        className="gap-1.5 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                    >
                        <MessageCircle className="size-3.5" />
                        Hubungi Tim Inventrack
                    </Badge>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                        Ada Pertanyaan atau <span className="text-primary">Butuh Demo?</span>
                    </h1>
                    <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Tim kami siap membantu mulai dari aktivasi akun toko, onboarding supplier grosir, hingga integrasi pembayaran Midtrans.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/80 px-3 py-1.5">
                            <Clock className="size-3.5 text-primary" />
                            Senin–Sabtu 08.00–20.00 WIB
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/80 px-3 py-1.5">
                            <MessageCircle className="size-3.5 text-primary" />
                            Respon Cepat WhatsApp
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/80 px-3 py-1.5">
                            <ShieldCheck className="size-3.5 text-primary" />
                            Konsultasi Gratis
                        </span>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 sm:py-14">
                <div className="grid gap-6 lg:grid-cols-12">
                    {/* Info Cards */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                        {contactInfo.map((info, idx) => {
                            const Icon = info.icon;
                            const isFeatured = idx === 0;
                            return (
                                <Card
                                    key={info.key}
                                    className={`gap-0 overflow-hidden py-0 shadow-none transition-colors ${
                                        isFeatured
                                            ? 'border-primary/35 bg-primary/5 hover:border-primary/60'
                                            : 'bg-card hover:border-primary/40'
                                    }`}
                                >
                                    <CardContent className="flex items-start gap-3.5 p-5">
                                        <div
                                            className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                                                isFeatured
                                                    ? 'bg-primary text-primary-foreground shadow-sm'
                                                    : 'bg-primary/12 text-primary'
                                            }`}
                                        >
                                            <Icon className="size-5" />
                                        </div>
                                        <div className="min-w-0 flex-1 space-y-0.5">
                                            <p className="text-xs font-medium text-muted-foreground">
                                                {info.title}
                                            </p>
                                            <p className="text-sm font-semibold">{info.value}</p>
                                            <p className="text-xs text-muted-foreground">{info.note}</p>
                                        </div>
                                        {info.copyValue && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 shrink-0"
                                                onClick={() =>
                                                    copyValue(info.copyValue!, info.key, info.title)
                                                }
                                                aria-label={`Salin ${info.title}`}
                                            >
                                                {copiedKey === info.key ? (
                                                    <Check className="size-4 text-primary" />
                                                ) : (
                                                    <Copy className="size-4 text-muted-foreground" />
                                                )}
                                            </Button>
                                        )}
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>

                    {/* Contact Form */}
                    <Card className="gap-0 overflow-hidden bg-card py-0 shadow-none lg:col-span-7">
                        <CardHeader className="border-b bg-muted/25 px-6 py-5">
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                                    <Send className="size-4.5" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg">Kirim Pesan Langsung</CardTitle>
                                    <CardDescription className="text-xs sm:text-sm">
                                        Pesan akan langsung terbuka di WhatsApp agar mendapat respon lebih cepat.
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <form onSubmit={handleSubmit}>
                            <CardContent className="space-y-4 p-6">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="contact-name">Nama Lengkap</Label>
                                        <Input
                                            id="contact-name"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="Contoh: Budi Santoso"
                                            className="h-10 rounded-xl bg-muted/25"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="contact-email">Email (Opsional)</Label>
                                        <Input
                                            id="contact-email"
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="budi@tokosaya.id"
                                            className="h-10 rounded-xl bg-muted/25"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="contact-role">Jenis Kebutuhan / Peran</Label>
                                    <Select value={role} onValueChange={setRole}>
                                        <SelectTrigger id="contact-role" className="h-10 rounded-xl bg-muted/25">
                                            <SelectValue placeholder="Pilih peran" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Tenant / Toko">Tenant / Toko Retail</SelectItem>
                                            <SelectItem value="Supplier Grosir">Supplier / Distributor Grosir</SelectItem>
                                            <SelectItem value="Permintaan Demo">Permintaan Demo Aplikasi</SelectItem>
                                            <SelectItem value="Dukungan Teknis">Dukungan Teknis</SelectItem>
                                            <SelectItem value="Kerja Sama">Kerja Sama / Lainnya</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="contact-message">Pesan</Label>
                                    <Textarea
                                        id="contact-message"
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        placeholder="Ceritakan kebutuhan toko/supplier Anda atau pertanyaan yang ingin diajukan..."
                                        className="rounded-xl bg-muted/25"
                                        rows={5}
                                        required
                                    />
                                </div>
                            </CardContent>

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-6 py-4">
                                <Button asChild variant="ghost" size="sm">
                                    <Link href="/panduan">Lihat Panduan Terlebih Dahulu</Link>
                                </Button>
                                <Button type="submit" className="h-10 rounded-xl px-6 font-semibold shadow-sm">
                                    <Send className="mr-1.5 size-4" />
                                    Kirim via WhatsApp
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>

                {/* Quick Self-Service Links */}
                <section className="space-y-4">
                    <h2 className="text-center text-lg font-bold tracking-tight">
                        Butuh Jawaban Lebih Cepat?
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-3">
                        {quickLinks.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link key={item.href} href={item.href} className="group block">
                                    <Card className="h-full gap-0 bg-card py-0 shadow-none transition-colors group-hover:border-primary/40">
                                        <CardContent className="space-y-2.5 p-5">
                                            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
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
            </div>
        </PublicLayout>
    );
}
