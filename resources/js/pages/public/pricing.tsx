import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Check,
    CreditCard,
    Crown,
    HelpCircle,
    Minus,
    QrCode,
    ShieldCheck,
    Sparkles,
    Store,
    Truck,
    Zap,
} from 'lucide-react';
import { useState } from 'react';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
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
import { Separator } from '@/components/ui/separator';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PublicLayout from '@/layouts/public-layout';
import { cn } from '@/lib/utils';
import { register } from '@/routes';

type PlanItem = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    price: number | string;
    duration_days: number;
    ai_quota: number;
    features: string[] | null;
};

type RoleTab = 'tenant' | 'supplier';

function formatRupiah(amount: number | string): string {
    const num = Number(amount) || 0;
    if (num === 0) return 'Gratis';
    return `Rp ${new Intl.NumberFormat('id-ID').format(num)}`;
}

function formatDaily(amount: number | string, days: number): string | null {
    const num = Number(amount) || 0;
    if (num <= 0 || days <= 0) return null;
    const perDay = Math.round(num / days);
    return `≈ Rp ${new Intl.NumberFormat('id-ID').format(perDay)} / hari`;
}

function getTierIcon(index: number, slug: string) {
    if (slug.includes('unlimited') || index >= 2) return Crown;
    if (slug.includes('pro') || index === 1) return Sparkles;
    return Zap;
}

const paymentSteps = [
    {
        step: '01',
        title: 'Pilih Paket',
        desc: 'Sesuaikan kuota scan AI dengan volume operasional.',
        icon: Crown,
    },
    {
        step: '02',
        title: 'Pilih Metode',
        desc: 'QRIS atau Virtual Account dengan biaya admin transparan.',
        icon: CreditCard,
    },
    {
        step: '03',
        title: 'Bayar di Halaman',
        desc: 'Scan QRIS atau salin VA langsung tanpa redirect.',
        icon: QrCode,
    },
    {
        step: '04',
        title: 'Aktif Otomatis',
        desc: 'Kuota AI langsung bertambah begitu pembayaran terkonfirmasi.',
        icon: Sparkles,
    },
];

const pricingFaqs = [
    {
        q: 'Apakah paket Gratis benar-benar tanpa batas waktu?',
        a: 'Ya. Anda dapat menggunakan paket Gratis selama dibutuhkan untuk transaksi kasir POS, manajemen produk, multi-satuan, stok manual, pesanan PO, dan laporan dasar.',
    },
    {
        q: 'Bagaimana biaya admin pembayaran Midtrans dihitung?',
        a: 'Sebelum tagihan dibuat, Anda memilih metode pembayaran aktif (QRIS atau Virtual Account). Sistem langsung menampilkan rincian harga paket, biaya admin, dan total bayar secara transparan.',
    },
    {
        q: 'Apakah saya bisa upgrade atau berhenti kapan saja?',
        a: 'Tentu. Tidak ada kontrak jangka panjang. Anda bisa upgrade dari Gratis ke Pro AI atau Unlimited AI kapan saja, dan tidak ada denda pembatalan.',
    },
    {
        q: 'Apakah data toko hilang jika paket AI berakhir?',
        a: 'Tidak. Seluruh data produk, transaksi, pelanggan, dan laporan Anda tetap aman dan dapat diakses kembali pada mode stok manual.',
    },
];

function PlanGrid({ plans }: { plans: PlanItem[] }) {
    return (
        <div className="grid gap-5 md:grid-cols-3 md:items-stretch">
            {plans.map((plan, index) => {
                const isRecommended = plan.slug.includes('pro') || index === 1;
                const priceNum = Number(plan.price) || 0;
                const daily = formatDaily(priceNum, plan.duration_days);
                const TierIcon = getTierIcon(index, plan.slug);
                const quotaLabel =
                    plan.ai_quota < 0
                        ? 'Scan AI Tanpa Batas'
                        : plan.ai_quota === 0
                          ? 'Stok Manual Tanpa Batas'
                          : `${plan.ai_quota} Scan AI / bulan`;

                return (
                    <Card
                        key={plan.id}
                        className={cn(
                            'group relative flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg',
                            isRecommended
                                ? 'border-primary bg-gradient-to-b from-primary/[0.08] via-card to-card shadow-md ring-1 ring-primary/25'
                                : 'bg-gradient-to-b from-card via-card to-muted/15 hover:border-primary/40',
                        )}
                    >
                        {isRecommended && (
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                                <Badge className="gap-1 bg-primary px-3 py-0.5 text-[11px] font-semibold text-primary-foreground shadow-sm">
                                    <Sparkles className="size-3" />
                                    Paling Populer
                                </Badge>
                            </div>
                        )}

                        <CardHeader className="space-y-3 pt-7">
                            <div className="flex items-center gap-3">
                                <div
                                    className={cn(
                                        'flex size-10 shrink-0 items-center justify-center rounded-xl',
                                        isRecommended
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : 'bg-primary/10 text-primary',
                                    )}
                                >
                                    <TierIcon className="size-5" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg">{plan.name}</CardTitle>
                                    <Badge
                                        variant="secondary"
                                        className="mt-0.5 bg-primary/10 text-[10px] font-medium text-primary"
                                    >
                                        {quotaLabel}
                                    </Badge>
                                </div>
                            </div>

                            <CardDescription className="min-h-10 text-xs leading-relaxed sm:text-sm">
                                {plan.description}
                            </CardDescription>

                            <div className="rounded-xl border bg-background/70 p-3.5">
                                <div className="flex items-baseline gap-1">
                                    <p className="text-3xl font-bold tracking-tight">
                                        {formatRupiah(priceNum)}
                                    </p>
                                    {priceNum > 0 && (
                                        <span className="text-xs text-muted-foreground">
                                            / {plan.duration_days} hari
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                    {daily ?? 'Tanpa biaya bulanan & tanpa kartu kredit'}
                                </p>
                            </div>
                        </CardHeader>

                        <CardContent className="flex-1 space-y-3">
                            <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                                Yang Anda Dapatkan
                            </p>
                            <ul className="space-y-2.5 text-sm">
                                {(plan.features ?? []).map((feat) => (
                                    <li key={feat} className="flex items-start gap-2.5">
                                        <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                            <Check className="size-3" />
                                        </span>
                                        <span className="text-foreground/90">{feat}</span>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>

                        <CardFooter className="pt-2">
                            <Button
                                asChild
                                variant={isRecommended ? 'default' : 'outline'}
                                className={cn(
                                    'h-11 w-full rounded-xl font-semibold',
                                    isRecommended && 'shadow-sm',
                                )}
                            >
                                <Link href={register()}>
                                    {priceNum === 0 ? 'Mulai Gratis' : `Pilih ${plan.name}`}
                                    <ArrowRight className="ml-1.5 size-4" />
                                </Link>
                            </Button>
                        </CardFooter>
                    </Card>
                );
            })}
        </div>
    );
}

function ComparisonTable({ plans, role }: { plans: PlanItem[]; role: RoleTab }) {
    if (plans.length === 0) return null;

    const rows =
        role === 'tenant'
            ? [
                  { label: 'Kasir POS Mobile-First & Multi-Satuan', values: plans.map(() => true) },
                  { label: 'Cetak Struk Thermal PDF (80mm)', values: plans.map(() => true) },
                  { label: 'Stok Masuk / Keluar Manual & Kartu Stok', values: plans.map(() => true) },
                  { label: 'Pesanan PO & Integrasi WhatsApp Supplier', values: plans.map(() => true) },
                  { label: 'Laporan Laba Rugi & Pengeluaran PO', values: plans.map(() => true) },
                  {
                      label: 'AI Camera Stock Recognition',
                      values: plans.map((p) =>
                          p.ai_quota < 0 ? 'Unlimited' : p.ai_quota === 0 ? false : `${p.ai_quota} / bln`,
                      ),
                  },
                  {
                      label: 'Deteksi Multi-Barang Otomatis',
                      values: plans.map((p) => p.ai_quota !== 0),
                  },
                  {
                      label: 'Prioritas Pemrosesan AI',
                      values: plans.map((p) => p.ai_quota < 0),
                  },
              ]
            : [
                  { label: 'Katalog Grosir & Multi-Satuan Kemasan', values: plans.map(() => true) },
                  { label: 'Terima & Kelola Pesanan PO Toko', values: plans.map(() => true) },
                  { label: 'Ongkir Otomatis Berbasis Jarak Peta', values: plans.map(() => true) },
                  { label: 'Invoice PDF + QR Verifikasi Publik', values: plans.map(() => true) },
                  { label: 'Toko Langganan & Tagihan Tempo', values: plans.map(() => true) },
                  {
                      label: 'AI Camera Barang Masuk Gudang',
                      values: plans.map((p) =>
                          p.ai_quota < 0 ? 'Unlimited' : p.ai_quota === 0 ? false : `${p.ai_quota} / bln`,
                      ),
                  },
                  {
                      label: 'Deteksi Multi-Barang Foto Restok',
                      values: plans.map((p) => p.ai_quota !== 0),
                  },
                  {
                      label: 'Prioritas Pemrosesan AI Gudang',
                      values: plans.map((p) => p.ai_quota < 0),
                  },
              ];

    const recommendedIdx = plans.findIndex((p) => p.slug.includes('pro'));

    return (
        <Card className="gap-0 overflow-hidden p-0">
            <CardHeader className="border-b bg-muted/20 px-6 py-5">
                <CardTitle className="text-lg font-bold tracking-tight">
                    Perbandingan Fitur Lengkap
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                    Bandingkan fasilitas setiap paket {role === 'tenant' ? 'Tenant / Toko' : 'Supplier Grosir'} secara berdampingan.
                </CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-muted/30 hover:bg-muted/30">
                            <TableHead className="min-w-[240px] px-6 py-3.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                Fitur
                            </TableHead>
                            {plans.map((p, idx) => (
                                <TableHead
                                    key={p.id}
                                    className={cn(
                                        'min-w-[140px] px-4 py-3.5 text-center font-semibold',
                                        idx === recommendedIdx && 'bg-primary/[0.06] text-primary',
                                    )}
                                >
                                    <div className="flex flex-col items-center gap-0.5">
                                        <span>{p.name}</span>
                                        <span className="text-[11px] font-normal text-muted-foreground">
                                            {formatRupiah(p.price)}
                                        </span>
                                    </div>
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((row) => (
                            <TableRow key={row.label} className="hover:bg-muted/20">
                                <TableCell className="px-6 py-3.5 text-sm font-medium">
                                    {row.label}
                                </TableCell>
                                {row.values.map((val, idx) => (
                                    <TableCell
                                        key={idx}
                                        className={cn(
                                            'px-4 py-3.5 text-center',
                                            idx === recommendedIdx && 'bg-primary/[0.04]',
                                        )}
                                    >
                                        {val === true ? (
                                            <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                                                <Check className="size-3.5" />
                                            </span>
                                        ) : val === false ? (
                                            <Minus className="mx-auto size-4 text-muted-foreground/40" />
                                        ) : (
                                            <Badge
                                                variant="secondary"
                                                className="bg-primary/10 text-[11px] font-semibold text-primary"
                                            >
                                                {val}
                                            </Badge>
                                        )}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </Card>
    );
}

export default function PricingPage({
    tenantPlans = [],
    supplierPlans = [],
    canonicalUrl,
}: {
    tenantPlans: PlanItem[];
    supplierPlans: PlanItem[];
    canonicalUrl?: string;
}) {
    const [activeRole, setActiveRole] = useState<RoleTab>('tenant');
    const activePlans = activeRole === 'tenant' ? tenantPlans : supplierPlans;

    return (
        <PublicLayout>
            <Head title="Paket & Harga — Inventrack">
                <meta
                    name="description"
                    content="Pilih paket langganan Inventrack yang transparan untuk Tenant Toko maupun Supplier Grosir. Mulai gratis, upgrade kapan saja via QRIS & Virtual Account Midtrans."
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

                <div className="relative mx-auto max-w-6xl space-y-6 px-4 py-12 text-center sm:px-6 sm:py-16">
                    <Badge
                        variant="secondary"
                        className="gap-1.5 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                    >
                        <Crown className="size-3.5" />
                        Harga Transparan • Tanpa Biaya Tersembunyi
                    </Badge>
                    <h1 className="mx-auto max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                        Investasi Ringan untuk{' '}
                        <span className="text-primary">Toko &amp; Supplier</span> yang Lebih Rapi
                    </h1>
                    <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Mulai dari paket gratis tanpa batas waktu untuk operasional manual. Upgrade ke paket AI Camera kapan saja langsung lewat QRIS atau Virtual Account Midtrans.
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/80 px-3 py-1.5">
                            <ShieldCheck className="size-3.5 text-primary" />
                            Tanpa Kartu Kredit
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/80 px-3 py-1.5">
                            <QrCode className="size-3.5 text-primary" />
                            QRIS &amp; VA Langsung di Halaman
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/80 px-3 py-1.5">
                            <CreditCard className="size-3.5 text-primary" />
                            Aktivasi Otomatis Instan
                        </span>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:space-y-14 sm:px-6 sm:py-16">
                {/* Role Switcher & Plan Cards */}
                <Tabs
                    value={activeRole}
                    onValueChange={(value) => setActiveRole(value as RoleTab)}
                    className="space-y-12"
                >
                    <div className="flex justify-center">
                        <TabsList className="grid h-11 w-full max-w-sm grid-cols-2 rounded-xl p-1">
                            <TabsTrigger value="tenant" className="h-full gap-2 rounded-lg text-sm font-medium">
                                <Store className="size-4" />
                                Tenant / Toko
                            </TabsTrigger>
                            <TabsTrigger value="supplier" className="h-full gap-2 rounded-lg text-sm font-medium">
                                <Truck className="size-4" />
                                Supplier Grosir
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="tenant">
                        <PlanGrid plans={tenantPlans} />
                    </TabsContent>

                    <TabsContent value="supplier">
                        <PlanGrid plans={supplierPlans} />
                    </TabsContent>
                </Tabs>

                {/* Comparison Matrix */}
                <ComparisonTable plans={activePlans} role={activeRole} />

                {/* How Payment Works */}
                <section className="space-y-5">
                    <div className="space-y-1 text-center">
                        <h2 className="text-2xl font-bold tracking-tight">Alur Berlangganan Praktis</h2>
                        <p className="text-sm text-muted-foreground">
                            Tanpa pindah ke halaman Midtrans eksternal &amp; tanpa menunggu persetujuan manual.
                        </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {paymentSteps.map((s) => {
                            const Icon = s.icon;
                            return (
                                <Card
                                    key={s.step}
                                    className="group relative gap-0 overflow-hidden bg-gradient-to-b from-card to-muted/20 py-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                                >
                                    <CardContent className="space-y-3 p-5">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-primary/15">
                                                <Icon className="size-4.5" />
                                            </div>
                                            <span className="font-mono text-xs font-semibold text-muted-foreground/70">
                                                {s.step}
                                            </span>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-sm font-semibold">{s.title}</p>
                                            <p className="text-xs leading-relaxed text-muted-foreground">
                                                {s.desc}
                                            </p>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </section>

                <Separator />

                {/* Quick Pricing FAQ */}
                <section className="mx-auto max-w-3xl space-y-6">
                    <div className="flex flex-col items-center gap-2.5 text-center">
                        <Badge variant="outline" className="gap-1.5 px-3 py-1 text-[11px]">
                            <HelpCircle className="size-3.5 text-primary" />
                            Pertanyaan Seputar Paket
                        </Badge>
                        <h2 className="text-2xl font-bold tracking-tight">FAQ Pembayaran &amp; Kuota</h2>
                    </div>

                    <Accordion type="single" collapsible className="space-y-2.5">
                        {pricingFaqs.map((item, idx) => (
                            <AccordionItem
                                key={item.q}
                                value={`pfaq-${idx}`}
                                className="rounded-xl border bg-card px-4 last:border-b sm:px-5"
                            >
                                <AccordionTrigger className="py-4 text-left text-sm font-semibold hover:no-underline">
                                    {item.q}
                                </AccordionTrigger>
                                <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">
                                    {item.a}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </section>

                {/* Bottom CTA */}
                <Card className="relative gap-0 overflow-hidden border-primary/25 bg-gradient-to-br from-primary/10 via-primary/[0.04] to-card py-0 ring-1 ring-primary/10">
                    <div className="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full bg-primary/15 blur-3xl" />
                    <CardContent className="relative flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-8">
                        <div className="space-y-1">
                            <h2 className="text-lg font-bold sm:text-xl">
                                Masih Bingung Memilih Paket yang Tepat?
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                Coba langsung menggunakan akun demo atau konsultasikan kebutuhan usaha Anda bersama tim kami.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild size="sm" className="h-10 rounded-xl px-5">
                                <Link href="/kontak">
                                    Konsultasi Gratis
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
