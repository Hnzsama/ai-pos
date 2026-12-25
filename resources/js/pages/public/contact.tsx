import { Head, Link } from '@inertiajs/react';
import { Clock, Mail, MapPin, MessageCircle, Send } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import PublicLayout from '@/layouts/public-layout';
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

const contactInfo = [
    {
        icon: MessageCircle,
        title: 'WhatsApp Support',
        value: '+62 812-3456-7890',
        note: 'Respon cepat untuk bantuan teknis & demo.',
    },
    {
        icon: Mail,
        title: 'Email',
        value: 'halo@inventrack.id',
        note: 'Untuk kerja sama, penawaran, dan pertanyaan umum.',
    },
    {
        icon: Clock,
        title: 'Jam Operasional',
        value: 'Senin – Sabtu, 08.00 – 20.00 WIB',
        note: 'Di luar jam kerja akan dibalas pada hari kerja berikutnya.',
    },
    {
        icon: MapPin,
        title: 'Alamat Kantor',
        value: 'Surabaya, Jawa Timur, Indonesia',
        note: 'Mendukung implementasi toko & supplier di seluruh Indonesia.',
    },
];

export default function ContactPage({ canonicalUrl }: { canonicalUrl?: string }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState('Tenant / Toko');
    const [message, setMessage] = useState('');

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !message.trim()) {
            toast.error('Mohon isi nama dan pesan Anda terlebih dahulu.');
            return;
        }

        const text = [
            `Halo Tim Inventrack,`,
            `Nama: ${name.trim()}`,
            email.trim() ? `Email: ${email.trim()}` : null,
            `Peran: ${role}`,
            ``,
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
            <Head title="Kontak — Inventrack">
                <meta
                    name="description"
                    content="Hubungi tim Inventrack untuk demo aplikasi, dukungan teknis Tenant Toko & Supplier Grosir, atau pertanyaan paket langganan."
                />
                {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
            </Head>

            <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 sm:py-14">
                <section className="max-w-2xl space-y-4">
                    <Badge variant="secondary" className="gap-1.5 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                        <MessageCircle className="size-3.5" />
                        Hubungi Kami
                    </Badge>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                        Ada Pertanyaan atau Butuh Demo?
                    </h1>
                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Tim Inventrack siap membantu Anda mulai dari aktivasi akun toko, onboarding supplier grosir, hingga integrasi pembayaran Midtrans.
                    </p>
                </section>

                <div className="grid gap-6 lg:grid-cols-12">
                    {/* Info Cards */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                        {contactInfo.map((info) => {
                            const Icon = info.icon;
                            return (
                                <Card key={info.title}>
                                    <CardContent className="flex items-start gap-3.5 p-4">
                                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                            <Icon className="size-5" />
                                        </div>
                                        <div className="min-w-0 space-y-0.5">
                                            <p className="text-xs font-medium text-muted-foreground">
                                                {info.title}
                                            </p>
                                            <p className="text-sm font-semibold">{info.value}</p>
                                            <p className="text-xs text-muted-foreground">{info.note}</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>

                    {/* Contact Form */}
                    <Card className="lg:col-span-7">
                        <CardHeader>
                            <CardTitle className="text-lg">Kirim Pesan Langsung</CardTitle>
                            <CardDescription>
                                Isi formulir singkat di bawah — pesan Anda akan langsung terbuka di WhatsApp agar mendapat respon lebih cepat.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="contact-name">Nama Lengkap</Label>
                                        <Input
                                            id="contact-name"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="Contoh: Budi Santoso"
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
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="contact-role">Jenis Kebutuhan / Peran</Label>
                                    <Select value={role} onValueChange={setRole}>
                                        <SelectTrigger id="contact-role">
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
                                        rows={5}
                                        required
                                    />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                    <Button asChild variant="ghost" size="sm">
                                        <Link href="/panduan">Lihat Panduan Terlebih Dahulu</Link>
                                    </Button>
                                    <Button type="submit" className="h-10 rounded-xl px-5">
                                        <Send className="mr-1.5 size-4" />
                                        Kirim via WhatsApp
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </PublicLayout>
    );
}
