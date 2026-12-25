import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowDownLeft,
    ArrowUpRight,
    Camera,
    CheckCircle2,
    Crown,
    Loader2,
    Minus,
    Package,
    PackagePlus,
    Plus,
    Trash2,
    Upload,
    XCircle,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Combobox } from '@/components/combobox';
import { CurrencyInput } from '@/components/currency-input';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDateTime, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SubscriptionSummary } from '@/types/auth';

type CatalogProduct = {
    id: number;
    name: string;
    sku: string | null;
    category_name: string | null;
    unit: string;
    price: number;
    stock: number;
    image_url: string | null;
};

type UnitOption = {
    id: number;
    code: string;
    name: string;
    description: string | null;
};

type CategoryOption = {
    id: number;
    slug: string;
    name: string;
};

type ScanLogRow = {
    id: number;
    status: string;
    provider: string;
    detected_count: number;
    processing_ms: number | null;
    error_message: string | null;
    created_at: string | null;
};

type QueueItem = {
    key: string;
    product_id: number | null;
    is_new: boolean;
    name: string;
    suggested_unit: string;
    suggested_category: string;
    price: string;
    current_stock: number | null;
    qty: number;
    confidence?: number;
    reason?: string;
    from_ai?: boolean;
};

type DetectedItemResponse = {
    product_id: number | null;
    name: string;
    unit: string;
    qty: number;
    confidence: number;
    reason: string;
    is_new: boolean;
    suggested_name: string | null;
    suggested_unit: string | null;
};

type Props = {
    products: CatalogProduct[];
    units: UnitOption[];
    categories: CategoryOption[];
    recentScans: ScanLogRow[];
};

export default function SupplierStockInIndex({
    products,
    units,
    categories,
    recentScans,
}: Props) {
    const page = usePage<{ subscription: SubscriptionSummary | null }>();
    const subscription = page.props.subscription;
    const hasAiAccess = Boolean(subscription?.has_ai_access);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [mode, setMode] = useState<'stock_in' | 'stock_out'>('stock_in');
    const [queue, setQueue] = useState<QueueItem[]>([]);
    const [manualProductId, setManualProductId] = useState('');
    const [analyzing, setAnalyzing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [usedAi, setUsedAi] = useState(false);

    const isStockOut = mode === 'stock_out';

    const lowStockCount = useMemo(
        () => products.filter((p) => p.stock <= 5).length,
        [products],
    );

    const totalQueueQty = useMemo(
        () => queue.reduce((sum, item) => sum + Math.max(0, item.qty), 0),
        [queue],
    );

    const hasOverStockError = useMemo(
        () =>
            isStockOut &&
            queue.some((item) => item.current_stock !== null && item.qty > item.current_stock),
        [isStockOut, queue],
    );

    const productOptions = useMemo(
        () =>
            products.map((p) => ({
                value: String(p.id),
                label: p.name,
                description: `Stok ${formatNumber(p.stock)} ${p.unit}${p.sku ? ` · ${p.sku}` : ''}`,
            })),
        [products],
    );

    const unitOptions = useMemo(
        () =>
            units.map((u) => ({
                value: u.code,
                label: u.name,
                description: u.description ?? undefined,
            })),
        [units],
    );

    const categoryOptions = useMemo(
        () =>
            categories.map((c) => ({
                value: c.name,
                label: c.name,
            })),
        [categories],
    );

    const addManualItem = () => {
        if (!manualProductId) return;
        const prod = products.find((p) => String(p.id) === manualProductId);
        if (!prod) return;

        setQueue((prev) => {
            const existingIdx = prev.findIndex((i) => i.product_id === prod.id);
            if (existingIdx >= 0) {
                return prev.map((item, idx) =>
                    idx === existingIdx ? { ...item, qty: item.qty + 1 } : item,
                );
            }
            return [
                ...prev,
                {
                    key: `prod-${prod.id}-${Date.now()}`,
                    product_id: prod.id,
                    is_new: false,
                    name: prod.name,
                    suggested_unit: prod.unit,
                    suggested_category: prod.category_name ?? '',
                    price: String(prod.price),
                    current_stock: prod.stock,
                    qty: 1,
                },
            ];
        });
        setManualProductId('');
    };

    const getCsrfToken = (): string => {
        const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);
        return match ? decodeURIComponent(match[1]) : '';
    };

    const handleAiUpload = async (file: File | null) => {
        if (!file) return;
        if (!hasAiAccess) {
            toast.error('Aktifkan paket langganan AI untuk menggunakan fitur scan kamera.');
            return;
        }

        setAnalyzing(true);
        const fd = new FormData();
        fd.append('mode', mode);
        fd.append('image', file);

        try {
            const res = await fetch('/supplier/stock-in/analyze', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': getCsrfToken(),
                },
                body: fd,
            });
            const data = await res.json();

            if (!res.ok) {
                toast.error(data.message || 'Gagal menganalisis foto dengan AI.');
                return;
            }

            const items: DetectedItemResponse[] = data.items ?? [];
            if (items.length === 0) {
                toast.warning('Tidak ada produk yang terdeteksi dari foto. Coba foto lebih dekat.');
                return;
            }

            setUsedAi(true);
            setQueue((prev) => {
                const next = [...prev];
                for (const det of items) {
                    if (det.product_id && !det.is_new) {
                        const existingIdx = next.findIndex((i) => i.product_id === det.product_id);
                        if (existingIdx >= 0) {
                            next[existingIdx] = {
                                ...next[existingIdx],
                                qty: next[existingIdx].qty + Math.max(1, Math.round(det.qty || 1)),
                            };
                            continue;
                        }
                    }
                    const matched = det.product_id
                        ? products.find((p) => p.id === det.product_id)
                        : undefined;
                    next.push({
                        key: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                        product_id: det.is_new ? null : det.product_id,
                        is_new: !isStockOut && Boolean(det.is_new || !det.product_id),
                        name: det.suggested_name || det.name,
                        suggested_unit: det.suggested_unit || det.unit || 'pcs',
                        suggested_category: categories[0]?.name ?? '',
                        price: matched ? String(matched.price) : '0',
                        current_stock: matched ? matched.stock : null,
                        qty: Math.max(1, Math.round(det.qty || 1)),
                        confidence: det.confidence,
                        reason: det.reason,
                        from_ai: true,
                    });
                }
                return next;
            });

            toast.success(`${items.length} barang terdeteksi dan ditambahkan ke antrean.`);
        } catch {
            toast.error('Terjadi kesalahan jaringan saat menghubungi layanan AI.');
        } finally {
            setAnalyzing(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const submitQueue = () => {
        if (queue.length === 0 || hasOverStockError) return;
        setSubmitting(true);
        router.post(
            '/supplier/stock-in',
            {
                mode,
                used_ai: usedAi,
                items: queue.map((item) => ({
                    product_id: item.is_new ? null : item.product_id,
                    is_new: item.is_new,
                    suggested_name: item.is_new ? item.name : null,
                    suggested_unit: item.is_new ? item.suggested_unit : null,
                    suggested_category: item.is_new ? item.suggested_category : null,
                    price: item.is_new ? Number(item.price || 0) : null,
                    qty: Math.max(1, item.qty),
                })),
            },
            {
                onSuccess: () => {
                    setQueue([]);
                    setUsedAi(false);
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    return (
        <>
            <Head title="Stok & AI Scan" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={PackagePlus}
                    title="Stok & AI Scan"
                    description="Catat barang masuk (restok) maupun barang keluar (order di luar sistem) lewat kamera AI atau manual."
                    action={
                        <Button asChild variant="outline" size="sm" className="h-9 rounded-lg text-xs">
                            <Link href="/supplier/subscription">
                                <Crown className="mr-1.5 size-3.5 text-primary" />
                                {subscription?.is_unlimited_ai
                                    ? 'AI Unlimited'
                                    : subscription?.ai_quota_limit
                                      ? `Sisa ${subscription.ai_quota_remaining ?? 0} Scan`
                                      : 'Aktifkan AI'}
                            </Link>
                        </Button>
                    }
                />

                {/* Compact 4-Metric Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Produk Aktif</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {formatNumber(products.length)}
                        </p>
                    </div>
                    <Link
                        href="/supplier/catalog?tab=low_stock"
                        className="block px-3.5 py-2.5 transition-colors hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Stok Menipis</p>
                        <p
                            className={cn(
                                'mt-0.5 text-sm font-bold tabular-nums sm:text-base',
                                lowStockCount > 0 && 'text-destructive',
                            )}
                        >
                            {lowStockCount}
                        </p>
                    </Link>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Antrean Saat Ini</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {queue.length}{' '}
                            <span className="text-[11px] font-normal text-muted-foreground">
                                ({formatNumber(totalQueueQty)} unit)
                            </span>
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Kuota AI Scan</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {subscription?.is_unlimited_ai
                                ? 'Unlimited'
                                : subscription?.ai_quota_limit
                                  ? `${subscription.ai_quota_remaining ?? 0}/${subscription.ai_quota_limit}`
                                  : 'Nonaktif'}
                        </p>
                    </div>
                </div>

                {/* Subscription Alert Banner */}
                {!hasAiAccess && (
                    <div className="flex flex-col gap-2.5 rounded-xl border border-primary/30 bg-primary/10 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-2.5">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary">
                                <Crown className="size-4" />
                            </div>
                            <div>
                                <p className="text-xs font-semibold">
                                    Scan Kamera AI membutuhkan paket langganan aktif
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    Input barang masuk &amp; keluar manual tetap gratis. Upgrade ke paket AI untuk scan otomatis.
                                </p>
                            </div>
                        </div>
                        <Button asChild size="sm" className="h-8 shrink-0 rounded-lg bg-primary text-xs font-semibold text-primary-foreground">
                            <Link href="/supplier/subscription">Lihat Paket AI</Link>
                        </Button>
                    </div>
                )}

                {/* 2-Column Workspace */}
                <div className="grid gap-3.5 lg:grid-cols-12">
                    {/* Left: Mode + AI Scan + Manual Picker */}
                    <div className="space-y-3.5 lg:col-span-5">
                        <div className="grid grid-cols-2 gap-2 rounded-xl border bg-card p-1.5">
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => {
                                    setMode('stock_in');
                                    setQueue([]);
                                    setUsedAi(false);
                                }}
                                className={cn(
                                    'flex h-auto items-center justify-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-all',
                                    !isStockOut
                                        ? 'border-primary/40 bg-primary/12 text-foreground hover:bg-primary/15'
                                        : 'border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors',
                                        !isStockOut
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-muted text-muted-foreground',
                                    )}
                                >
                                    <ArrowDownLeft className="size-4" />
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-xs font-bold leading-tight">
                                        Barang Masuk
                                    </span>
                                    <span className="mt-0.5 block truncate text-[10px] font-normal text-muted-foreground">
                                        Tambah stok (+)
                                    </span>
                                </span>
                            </Button>

                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => {
                                    setMode('stock_out');
                                    setQueue([]);
                                    setUsedAi(false);
                                }}
                                className={cn(
                                    'flex h-auto items-center justify-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-all',
                                    isStockOut
                                        ? 'border-destructive/40 bg-destructive/12 text-foreground hover:bg-destructive/15'
                                        : 'border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors',
                                        isStockOut
                                            ? 'bg-destructive text-white'
                                            : 'bg-muted text-muted-foreground',
                                    )}
                                >
                                    <ArrowUpRight className="size-4" />
                                </span>
                                <span className="min-w-0">
                                    <span className="block truncate text-xs font-bold leading-tight">
                                        Barang Keluar
                                    </span>
                                    <span className="mt-0.5 block truncate text-[10px] font-normal text-muted-foreground">
                                        Kurangi stok (−)
                                    </span>
                                </span>
                            </Button>
                        </div>

                        {/* AI Camera Card */}
                        <Card className="gap-0 overflow-hidden py-0 shadow-none">
                            <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                                    <Camera className="size-4 text-primary" />
                                    Scan AI {isStockOut ? 'Barang Keluar' : 'Barang Masuk'}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3 p-4">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    className="hidden"
                                    onChange={(e) => handleAiUpload(e.target.files?.[0] ?? null)}
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={analyzing || !hasAiAccess}
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-primary/35 bg-primary/[0.04] hover:border-primary/60 hover:bg-primary/[0.08]"
                                >
                                    {analyzing ? (
                                        <>
                                            <Loader2 className="size-7 animate-spin text-primary" />
                                            <span className="text-xs font-semibold text-primary">
                                                Menganalisis foto dengan AI...
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <div className="flex size-10 items-center justify-center rounded-full bg-primary/15 text-primary">
                                                <Camera className="size-5" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-xs font-semibold">
                                                    Ketuk untuk Foto / Upload Barang
                                                </p>
                                                <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">
                                                    Bisa deteksi beberapa barang sekaligus
                                                </p>
                                            </div>
                                        </>
                                    )}
                                </Button>
                                {!hasAiAccess && (
                                    <p className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
                                        <Upload className="size-3" />
                                        Aktifkan paket AI untuk menggunakan scan otomatis.
                                    </p>
                                )}
                            </CardContent>
                        </Card>

                        {/* Manual Picker Card */}
                        <Card className="gap-0 py-0 shadow-none">
                            <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                                    <Package className="size-4 text-primary" />
                                    Tambah Manual dari Katalog
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2.5 p-4">
                                <div className="flex items-center gap-2">
                                    <div className="min-w-0 flex-1">
                                        <Combobox
                                            options={productOptions}
                                            value={manualProductId}
                                            onValueChange={setManualProductId}
                                            placeholder="Pilih produk katalog..."
                                            searchPlaceholder="Cari nama produk atau SKU..."
                                        />
                                    </div>
                                    <Button
                                        type="button"
                                        disabled={!manualProductId}
                                        onClick={addManualItem}
                                        className="h-10 shrink-0 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                    >
                                        <Plus className="size-4" />
                                        Tambah
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right: Queue */}
                    <Card className="flex flex-col gap-0 py-0 shadow-none lg:col-span-7">
                        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b px-4 py-3 [.border-b]:pb-3">
                            <div className="flex items-center gap-2">
                                <CardTitle className="text-sm font-semibold">
                                    Antrean {isStockOut ? 'Barang Keluar' : 'Barang Masuk'}
                                </CardTitle>
                                <Badge variant="secondary" className="h-5 rounded-md px-1.5 text-[10px] tabular-nums">
                                    {queue.length} item
                                </Badge>
                            </div>
                            {queue.length > 0 && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 rounded-md px-2 text-[11px] text-muted-foreground hover:text-destructive"
                                    onClick={() => {
                                        setQueue([]);
                                        setUsedAi(false);
                                    }}
                                >
                                    Kosongkan
                                </Button>
                            )}
                        </CardHeader>

                        <CardContent className="flex-1 p-4">
                            {queue.length === 0 ? (
                                <TenantEmptyState
                                    icon={PackagePlus}
                                    title="Antrean masih kosong"
                                    description={
                                        isStockOut
                                            ? 'Scan foto atau pilih produk secara manual untuk mencatat barang keluar di luar PO.'
                                            : 'Scan foto atau pilih produk secara manual untuk mencatat restok barang masuk.'
                                    }
                                />
                            ) : (
                                <div className="space-y-2.5">
                                    {queue.map((item, idx) => {
                                        const isOver =
                                            isStockOut &&
                                            item.current_stock !== null &&
                                            item.qty > item.current_stock;
                                        const nextStock =
                                            item.current_stock !== null
                                                ? isStockOut
                                                    ? item.current_stock - item.qty
                                                    : item.current_stock + item.qty
                                                : null;

                                        return (
                                            <div
                                                key={item.key}
                                                className={cn(
                                                    'space-y-2.5 rounded-xl border p-3',
                                                    isOver
                                                        ? 'border-destructive/50 bg-destructive/5'
                                                        : 'bg-muted/20',
                                                )}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            {item.from_ai && (
                                                                <Badge className="h-4.5 rounded bg-primary/15 px-1.5 text-[10px] text-primary">
                                                                    AI
                                                                </Badge>
                                                            )}
                                                            {item.is_new && (
                                                                <Badge
                                                                    variant="secondary"
                                                                    className="h-4.5 rounded bg-amber-500/15 px-1.5 text-[10px] text-amber-700 dark:text-amber-300"
                                                                >
                                                                    Produk Baru
                                                                </Badge>
                                                            )}
                                                            <span className="truncate text-xs font-semibold">
                                                                {item.is_new ? 'Input Produk Baru' : item.name}
                                                            </span>
                                                        </div>
                                                        {item.current_stock !== null && nextStock !== null && (
                                                            <p
                                                                className={cn(
                                                                    'mt-1 text-[11px] tabular-nums',
                                                                    isOver
                                                                        ? 'font-semibold text-destructive'
                                                                        : 'text-muted-foreground',
                                                                )}
                                                            >
                                                                {isOver && (
                                                                    <AlertTriangle className="mr-1 inline size-3" />
                                                                )}
                                                                Stok: {formatNumber(item.current_stock)} →{' '}
                                                                <strong className={isOver ? 'text-destructive' : 'text-foreground'}>
                                                                    {formatNumber(nextStock)}
                                                                </strong>{' '}
                                                                {item.suggested_unit}
                                                                {isOver ? ' (melebihi stok!)' : ''}
                                                            </p>
                                                        )}
                                                        {item.reason && (
                                                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                                {item.reason}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-7 shrink-0 text-destructive hover:bg-destructive/10"
                                                        onClick={() =>
                                                            setQueue((prev) => prev.filter((_, i) => i !== idx))
                                                        }
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>

                                                {item.is_new && (
                                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                                                        <div className="space-y-1 sm:col-span-2">
                                                            <Label className="text-[10px]">Nama Produk</Label>
                                                            <Input
                                                                value={item.name}
                                                                onChange={(e) =>
                                                                    setQueue((prev) =>
                                                                        prev.map((q, i) =>
                                                                            i === idx ? { ...q, name: e.target.value } : q,
                                                                        ),
                                                                    )
                                                                }
                                                                className="h-9 rounded-lg bg-background text-xs"
                                                            />
                                                        </div>
                                                        <div className="space-y-1">
                                                            <Label className="text-[10px]">Satuan</Label>
                                                            <Combobox
                                                                options={unitOptions}
                                                                value={item.suggested_unit}
                                                                onValueChange={(v) =>
                                                                    setQueue((prev) =>
                                                                        prev.map((q, i) =>
                                                                            i === idx ? { ...q, suggested_unit: v } : q,
                                                                        ),
                                                                    )
                                                                }
                                                                placeholder="Satuan"
                                                                className="h-9 rounded-lg bg-background text-xs"
                                                            />
                                                        </div>
                                                        <div className="space-y-1">
                                                            <Label className="text-[10px]">Kategori</Label>
                                                            <Combobox
                                                                options={categoryOptions}
                                                                value={item.suggested_category}
                                                                onValueChange={(v) =>
                                                                    setQueue((prev) =>
                                                                        prev.map((q, i) =>
                                                                            i === idx
                                                                                ? { ...q, suggested_category: v }
                                                                                : q,
                                                                        ),
                                                                    )
                                                                }
                                                                placeholder="Kategori"
                                                                className="h-9 rounded-lg bg-background text-xs"
                                                            />
                                                        </div>
                                                        <div className="space-y-1 sm:col-span-2">
                                                            <Label className="text-[10px]">Harga Grosir (Rp)</Label>
                                                            <CurrencyInput
                                                                value={item.price}
                                                                onValueChange={(raw) =>
                                                                    setQueue((prev) =>
                                                                        prev.map((q, i) =>
                                                                            i === idx ? { ...q, price: raw } : q,
                                                                        ),
                                                                    )
                                                                }
                                                                className="h-9 rounded-lg bg-background text-xs"
                                                            />
                                                        </div>
                                                    </div>
                                                )}

                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex items-center gap-1">
                                                        {[5, 10, 25].map((add) => (
                                                            <Button
                                                                key={add}
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                className="h-7 rounded-md bg-background px-2 text-[10px] font-semibold"
                                                                onClick={() =>
                                                                    setQueue((prev) =>
                                                                        prev.map((q, i) =>
                                                                            i === idx ? { ...q, qty: q.qty + add } : q,
                                                                        ),
                                                                    )
                                                                }
                                                            >
                                                                +{add}
                                                            </Button>
                                                        ))}
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="icon"
                                                            className="size-8 rounded-lg bg-background"
                                                            onClick={() =>
                                                                setQueue((prev) =>
                                                                    prev.map((q, i) =>
                                                                        i === idx
                                                                            ? { ...q, qty: Math.max(1, q.qty - 1) }
                                                                            : q,
                                                                    ),
                                                                )
                                                            }
                                                        >
                                                            <Minus className="size-3.5" />
                                                        </Button>
                                                        <Input
                                                            type="number"
                                                            min={1}
                                                            value={item.qty}
                                                            onChange={(e) =>
                                                                setQueue((prev) =>
                                                                    prev.map((q, i) =>
                                                                        i === idx
                                                                            ? {
                                                                                  ...q,
                                                                                  qty: Math.max(
                                                                                      1,
                                                                                      Number.parseInt(
                                                                                          e.target.value || '1',
                                                                                          10,
                                                                                      ) || 1,
                                                                                  ),
                                                                              }
                                                                            : q,
                                                                    ),
                                                                )
                                                            }
                                                            className="h-8 w-16 rounded-lg bg-background text-center text-xs font-bold tabular-nums"
                                                        />
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="icon"
                                                            className="size-8 rounded-lg bg-background"
                                                            onClick={() =>
                                                                setQueue((prev) =>
                                                                    prev.map((q, i) =>
                                                                        i === idx ? { ...q, qty: q.qty + 1 } : q,
                                                                    ),
                                                                )
                                                            }
                                                        >
                                                            <Plus className="size-3.5" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>

                        {queue.length > 0 && (
                            <div className="flex flex-col gap-2.5 border-t bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="text-xs">
                                    <span className="text-muted-foreground">Total: </span>
                                    <strong className="tabular-nums">{queue.length} item</strong>
                                    <span className="text-muted-foreground"> · </span>
                                    <strong className="text-primary tabular-nums">
                                        {formatNumber(totalQueueQty)} unit
                                    </strong>
                                </div>
                                <Button
                                    type="button"
                                    disabled={submitting || hasOverStockError}
                                    onClick={submitQueue}
                                    className="h-10 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                                            Menyimpan...
                                        </>
                                    ) : isStockOut ? (
                                        'Simpan Barang Keluar'
                                    ) : (
                                        'Simpan Barang Masuk'
                                    )}
                                </Button>
                            </div>
                        )}
                    </Card>
                </div>

                {/* Recent AI Scans */}
                {recentScans.length > 0 && (
                    <Card className="gap-0 overflow-hidden py-0 shadow-none">
                        <CardHeader className="border-b px-4 py-3 [.border-b]:pb-3">
                            <CardTitle className="text-sm font-semibold">Riwayat Scan AI Terakhir</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="hidden md:block">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="px-4 text-xs">Status</TableHead>
                                            <TableHead className="text-xs">Hasil Deteksi</TableHead>
                                            <TableHead className="text-xs">Provider</TableHead>
                                            <TableHead className="text-right text-xs">Waktu Proses</TableHead>
                                            <TableHead className="px-4 text-right text-xs">Tanggal</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {recentScans.map((scan) => (
                                            <TableRow key={scan.id}>
                                                <TableCell className="px-4">
                                                    {scan.status === 'success' ? (
                                                        <Badge className="gap-1 bg-primary/15 text-[10px] text-primary">
                                                            <CheckCircle2 className="size-3" />
                                                            Berhasil
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="destructive" className="gap-1 text-[10px]">
                                                            <XCircle className="size-3" />
                                                            Gagal
                                                        </Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-xs font-medium">
                                                    {scan.status === 'success'
                                                        ? `${scan.detected_count} barang terdeteksi`
                                                        : scan.error_message || 'Gagal menganalisis foto'}
                                                </TableCell>
                                                <TableCell className="text-xs text-muted-foreground">
                                                    {scan.provider}
                                                </TableCell>
                                                <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                                                    {scan.processing_ms ? `${scan.processing_ms} ms` : '-'}
                                                </TableCell>
                                                <TableCell className="px-4 text-right text-xs text-muted-foreground tabular-nums">
                                                    {scan.created_at ? formatDateTime(scan.created_at) : '-'}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                            <div className="divide-y md:hidden">
                                {recentScans.map((scan) => (
                                    <div key={scan.id} className="flex items-center justify-between gap-2 p-3.5 text-xs">
                                        <div className="flex min-w-0 items-center gap-2">
                                            {scan.status === 'success' ? (
                                                <CheckCircle2 className="size-4 shrink-0 text-primary" />
                                            ) : (
                                                <XCircle className="size-4 shrink-0 text-destructive" />
                                            )}
                                            <div className="min-w-0">
                                                <p className="truncate font-medium">
                                                    {scan.status === 'success'
                                                        ? `${scan.detected_count} barang terdeteksi`
                                                        : 'Gagal scan'}
                                                </p>
                                                <p className="text-[10px] text-muted-foreground">
                                                    {scan.provider}
                                                    {scan.processing_ms ? ` · ${scan.processing_ms} ms` : ''}
                                                    {scan.created_at ? ` · ${formatDateTime(scan.created_at)}` : ''}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </>
    );
}
