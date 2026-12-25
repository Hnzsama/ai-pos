import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Check, Crown, Store, Truck } from 'lucide-react';
import PublicLayout from '@/layouts/public-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

function formatRupiah(amount: number | string): string {
    const num = Number(amount) || 0;
    if (num === 0) return 'Gratis';
    return `Rp ${new Intl.NumberFormat('id-ID').format(num)}`;
}

function PlanGrid({ plans }: { plans: PlanItem[] }) {
    return (
        <div className="grid gap-5 md:grid-cols-3">
            {plans.map((plan, index) => {
                const isRecommended = plan.slug.includes('pro') || index === 1;
                const priceNum = Number(plan.price) || 0;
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
                            'flex flex-col',
                            isRecommended && 'border-primary shadow-md ring-1 ring-primary/20',
                        )}
                    >
                        <CardHeader className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <CardTitle className="text-lg">{plan.name}</CardTitle>
                                {isRecommended && (
                                    <Badge className="bg-primary text-[11px] text-primary-foreground">
                                        Populer
                                    </Badge>
                                )}
                            </div>
                            <CardDescription className="min-h-10 text-xs leading-relaxed sm:text-sm">
                                {plan.description}
                            </CardDescription>
                            <div className="pt-2">
                                <p className="text-3xl font-bold tracking-tight">
                                    {formatRupiah(priceNum)}
                                    {priceNum > 0 && (
                                        <span className="text-xs font-normal text-muted-foreground">
                                            {' '}/ {plan.duration_days} hari
                                        </span>
                                    )}
                                </p>
                                <Badge variant="secondary" className="mt-2 bg-primary/10 text-[11px] font-medium text-primary">
                                    {quotaLabel}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="flex-1">
                            <ul className="space-y-2.5 text-sm">
                                {(plan.features ?? []).map((feat) => (
                                    <li key={feat} className="flex items-start gap-2.5">
                                        <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                                        <span className="text-foreground/90">{feat}</span>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                        <CardFooter>
                            <Button
                                asChild
                                variant={isRecommended ? 'default' : 'outline'}
                                className="h-10 w-full rounded-xl"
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

export default function PricingPage({
    tenantPlans = [],
    supplierPlans = [],
    canonicalUrl,
}: {
    tenantPlans: PlanItem[];
    supplierPlans: PlanItem[];
    canonicalUrl?: string;
}) {
    return (
        <PublicLayout>
            <Head title="Paket & Harga — Inventrack">
                <meta
                    name="description"
                    content="Pilih paket langganan Inventrack yang transparan untuk Tenant Toko maupun Supplier Grosir. Mulai gratis, upgrade kapan saja via QRIS & Virtual Account Midtrans."
                />
                {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
            </Head>

            <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
                <section className="mx-auto max-w-2xl space-y-4 text-center">
                    <Badge variant="secondary" className="gap-1.5 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                        <Crown className="size-3.5" />
                        Harga Transparan
                    </Badge>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                        Paket Fleksibel untuk Toko &amp; Supplier
                    </h1>
                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                        Mulai dari paket gratis tanpa batas waktu untuk operasional manual. Upgrade ke paket AI Camera kapan saja langsung lewat QRIS atau Virtual Account.
                    </p>
                </section>

                <Tabs defaultValue="tenant" className="space-y-6">
                    <div className="flex justify-center">
                        <TabsList className="grid h-auto w-full max-w-sm grid-cols-2 rounded-xl p-1">
                            <TabsTrigger value="tenant" className="min-h-10 gap-2 rounded-lg">
                                <Store className="size-4" />
                                Tenant / Toko
                            </TabsTrigger>
                            <TabsTrigger value="supplier" className="min-h-10 gap-2 rounded-lg">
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

                <Card>
                    <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
                        <div className="space-y-1">
                            <h2 className="text-base font-semibold">Butuh Bantuan Memilih Paket?</h2>
                            <p className="text-sm text-muted-foreground">
                                Baca pertanyaan yang sering diajukan atau hubungi tim Inventrack langsung.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild variant="outline" size="sm" className="h-9 rounded-xl">
                                <Link href="/faq">Baca FAQ</Link>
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
