import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Camera,
    CheckCircle2,
    History,
    ImagePlus,
    Loader2,
    Lock,
    Minus,
    PackageMinus,
    PackagePlus,
    Pause,
    Play,
    Plus,
    RefreshCw,
    Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { CurrencyInput } from '@/components/currency-input';
import { DataTable } from '@/components/data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Drawer,
    DrawerContent,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
    formatDateTime,
    formatNumber,
    getMovementTypeLabel,
} from '@/lib/format';
import type { SubscriptionSummary } from '@/types/auth';

type ProductItem = {
    id: number;
    name: string;
    sku: string | null;
    unit: string;
    stock: number;
    cost_price: number;
};

type MovementRow = {
    id: number;
    product_name: string;
    unit: string;
    type: string;
    qty_change: number;
    stock_before: number;
    stock_after: number;
    notes: string | null;
    created_at: string;
};

type DraftLine = {
    key: string;
    product_id: string;
    is_new?: boolean;
    suggested_name?: string;
    suggested_unit?: string;
    selling_price?: string;
    qty: string;
    unit_cost: string;
    confidence?: number;
    source: 'ai' | 'manual';
};

type ScanShot = {
    id: string;
    thumbUrl: string;
    status: 'scanning' | 'done' | 'empty' | 'error';
    detectedCount: number;
};

type DetectedApiItem = {
    product_id: number | null;
    is_new?: boolean;
    suggested_name?: string | null;
    suggested_unit?: string | null;
    name?: string;
    unit?: string;
    qty: number;
    confidence: number;
};

type Props = {
    products: ProductItem[];
    recentMovements: MovementRow[];
    initialMode: 'stock_in' | 'stock_out';
    preselectedProductId: number | null;
};

export default function TenantStockIndex({
    products,
    recentMovements,
    initialMode,
    preselectedProductId,
}: Props) {
    const { props } = usePage<{ subscription: SubscriptionSummary | null }>();
    const subscription = props.subscription;
    const hasAiAccess = subscription?.has_ai_access ?? false;

    const fileInputRef = useRef<HTMLInputElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const diffCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const lastFrameSigRef = useRef<Uint8Array | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const [mode, setMode] = useState<'stock_in' | 'stock_out'>(initialMode);
    const [costMethod, setCostMethod] = useState<'keep' | 'average' | 'last'>('average');
    const [notes, setNotes] = useState('');
    const [scanning, setScanning] = useState(false);
    const [usedAi, setUsedAi] = useState(false);
    const [batchShots, setBatchShots] = useState<ScanShot[]>([]);

    const [cameraOpen, setCameraOpen] = useState(false);
    const [cameraReady, setCameraReady] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
    const [autoScan, setAutoScan] = useState(true);
    const [scanIntervalSec, setScanIntervalSec] = useState<number>(5);
    const [countdown, setCountdown] = useState<number>(5);
    const [lastScanMessage, setLastScanMessage] = useState<string | null>(null);

    const [lines, setLines] = useState<DraftLine[]>(() => {
        if (preselectedProductId) {
            const p = products.find((item) => item.id === preselectedProductId);
            if (p) {
                return [
                    {
                        key: `init-${p.id}`,
                        product_id: String(p.id),
                        qty: '1',
                        unit_cost: String(p.cost_price),
                        source: 'manual',
                    },
                ];
            }
        }
        return [];
    });

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setCameraReady(false);
    }, []);

    const startCamera = useCallback(
        async (facing: 'environment' | 'user') => {
            stopCamera();
            setCameraError(null);
            setCameraReady(false);

            if (!navigator.mediaDevices?.getUserMedia) {
                setCameraError(
                    'Browser tidak mendukung akses kamera langsung. Gunakan tombol Upload / Galeri.',
                );
                return;
            }

            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: { ideal: facing },
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                    },
                    audio: false,
                });
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play();
                }
                setCameraReady(true);
            } catch {
                setCameraError(
                    'Tidak dapat mengakses kamera. Izinkan akses kamera di browser atau gunakan Upload / Galeri.',
                );
            }
        },
        [stopCamera],
    );

    useEffect(() => {
        if (cameraOpen) {
            void startCamera(facingMode);
        } else {
            stopCamera();
        }
        return () => stopCamera();
    }, [cameraOpen, facingMode, startCamera, stopCamera]);

    const mergeDetectedIntoQueue = useCallback(
        (detected: DetectedApiItem[]) => {
            setLines((prev) => {
                const next = [...prev];
                for (const item of detected) {
                    const qtyToAdd = Math.max(1, Number(item.qty ?? 1));
                    const isNew = Boolean(item.is_new) || item.product_id === null;

                    if (isNew) {
                        const rawName = (item.suggested_name ?? item.name ?? 'Barang Baru').trim();
                        const normName = rawName.toLowerCase();
                        const unit = (item.suggested_unit ?? item.unit ?? 'pcs').trim() || 'pcs';
                        const existingIdx = next.findIndex(
                            (l) => l.is_new && (l.suggested_name ?? '').trim().toLowerCase() === normName,
                        );

                        if (existingIdx >= 0) {
                            const existing = next[existingIdx];
                            next[existingIdx] = {
                                ...existing,
                                qty: String(Number(existing.qty || 0) + qtyToAdd),
                                confidence: Math.max(existing.confidence ?? 0, item.confidence ?? 0),
                            };
                        } else {
                            next.unshift({
                                key: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                product_id: '',
                                is_new: true,
                                suggested_name: rawName,
                                suggested_unit: unit,
                                selling_price: '0',
                                qty: String(qtyToAdd),
                                unit_cost: '0',
                                confidence: item.confidence,
                                source: 'ai',
                            });
                        }
                        continue;
                    }

                    const prodId = String(item.product_id);
                    const existingIndex = next.findIndex((l) => !l.is_new && l.product_id === prodId);

                    if (existingIndex >= 0) {
                        const existing = next[existingIndex];
                        const mergedQty = Number(existing.qty || 0) + qtyToAdd;
                        next[existingIndex] = {
                            ...existing,
                            qty: String(mergedQty),
                            confidence: Math.max(existing.confidence ?? 0, item.confidence ?? 0),
                            source: 'ai',
                        };
                    } else {
                        const p = products.find((prod) => prod.id === item.product_id);
                        next.unshift({
                            key: `ai-${Date.now()}-${item.product_id}-${Math.random().toString(36).slice(2, 6)}`,
                            product_id: prodId,
                            is_new: false,
                            qty: String(qtyToAdd),
                            unit_cost: String(p?.cost_price ?? 0),
                            confidence: item.confidence,
                            source: 'ai',
                        });
                    }
                }
                return next;
            });
        },
        [products],
    );

    const analyzeBlob = useCallback(
        async (file: File | Blob, thumbUrl: string) => {
            const shotId = `shot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            setBatchShots((prev) => [
                { id: shotId, thumbUrl, status: 'scanning', detectedCount: 0 },
                ...prev.slice(0, 9),
            ]);
            setScanning(true);

            try {
                const fd = new FormData();
                fd.append('mode', mode);
                fd.append(
                    'image',
                    file instanceof File
                        ? file
                        : new File([file], `scan-${Date.now()}.jpg`, { type: 'image/jpeg' }),
                );

                const csrf =
                    document
                        .querySelector<HTMLMetaElement>('meta[name="csrf-token"]')
                        ?.getAttribute('content') ?? '';

                const res = await fetch('/tenant/stock/analyze', {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': csrf,
                    },
                    body: fd,
                });

                const json = await res.json();
                if (!res.ok) {
                    const msg = json.message ?? 'Gagal menganalisis foto.';
                    setBatchShots((prev) =>
                        prev.map((s) => (s.id === shotId ? { ...s, status: 'error' } : s)),
                    );
                    setLastScanMessage(msg);
                    toast.error(msg);
                    return;
                }

                const detected: DetectedApiItem[] = Array.isArray(json.items) ? json.items : [];
                if (detected.length === 0) {
                    const msg = 'Tidak ada barang terdeteksi. Tunjukkan kemasan produk lebih dekat.';
                    setBatchShots((prev) => prev.filter((s) => s.id !== shotId));
                    setLastScanMessage(msg);
                    return;
                }

                setUsedAi(true);
                mergeDetectedIntoQueue(detected);
                const msg = `+${detected.length} jenis barang ditambahkan ke antrean`;
                setBatchShots((prev) =>
                    prev.map((s) =>
                        s.id === shotId
                            ? { ...s, status: 'done', detectedCount: detected.length }
                            : s,
                    ),
                );
                setLastScanMessage(msg);
                toast.success(msg);
            } catch {
                const msg = 'Koneksi gagal saat menghubungi AI.';
                setBatchShots((prev) =>
                    prev.map((s) => (s.id === shotId ? { ...s, status: 'error' } : s)),
                );
                setLastScanMessage(msg);
                toast.error(msg);
            } finally {
                setScanning(false);
            }
        },
        [mergeDetectedIntoQueue, mode],
    );

    const getFrameSignature = (video: HTMLVideoElement): Uint8Array | null => {
        if (!diffCanvasRef.current) {
            diffCanvasRef.current = document.createElement('canvas');
            diffCanvasRef.current.width = 32;
            diffCanvasRef.current.height = 24;
        }
        const dc = diffCanvasRef.current;
        const dctx = dc.getContext('2d', { willReadFrequently: true });
        if (!dctx) return null;
        dctx.drawImage(video, 0, 0, 32, 24);
        const data = dctx.getImageData(0, 0, 32, 24).data;
        const sig = new Uint8Array(32 * 24);
        for (let i = 0; i < sig.length; i++) {
            const p = i * 4;
            sig[i] = Math.round(data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114);
        }
        return sig;
    };

    const detectFacePresent = async (video: HTMLVideoElement): Promise<boolean> => {
        const FaceDetectorCtor = (
            window as unknown as {
                FaceDetector?: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => {
                    detect: (source: HTMLVideoElement) => Promise<unknown[]>;
                };
            }
        ).FaceDetector;
        if (!FaceDetectorCtor) return false;
        try {
            const detector = new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 1 });
            const faces = await detector.detect(video);
            return Array.isArray(faces) && faces.length > 0;
        } catch {
            return false;
        }
    };

    const captureAndScan = useCallback(
        async (isAuto = false) => {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            if (!video || !canvas || !cameraReady || scanning) return;

            if (isAuto) {
                const hasFace = await detectFacePresent(video);
                if (hasFace) {
                    setLastScanMessage('Wajah/orang terdeteksi — scan dilewati. Arahkan ke barang.');
                    setCountdown(scanIntervalSec);
                    return;
                }

                const sig = getFrameSignature(video);
                if (sig && lastFrameSigRef.current) {
                    let diffSum = 0;
                    for (let i = 0; i < sig.length; i++) {
                        diffSum += Math.abs(sig[i] - lastFrameSigRef.current[i]);
                    }
                    const avgDiff = diffSum / sig.length;
                    if (avgDiff < 10) {
                        setLastScanMessage('Menunggu barang baru di depan kamera...');
                        setCountdown(scanIntervalSec);
                        return;
                    }
                }
                if (sig) {
                    lastFrameSigRef.current = sig;
                }
            } else {
                const sig = getFrameSignature(video);
                if (sig) {
                    lastFrameSigRef.current = sig;
                }
            }

            const w = video.videoWidth || 1280;
            const h = video.videoHeight || 720;
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.drawImage(video, 0, 0, w, h);

            canvas.toBlob(
                (blob) => {
                    if (!blob) return;
                    const thumbUrl = URL.createObjectURL(blob);
                    void analyzeBlob(blob, thumbUrl);
                },
                'image/jpeg',
                0.85,
            );
            setCountdown(scanIntervalSec);
        },
        [analyzeBlob, cameraReady, scanIntervalSec, scanning],
    );

    useEffect(() => {
        if (!cameraOpen || !cameraReady || !autoScan || scanning || cameraError) {
            return;
        }
        setCountdown(scanIntervalSec);
        const tick = window.setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    window.clearInterval(tick);
                    void captureAndScan(true);
                    return scanIntervalSec;
                }
                return prev - 1;
            });
        }, 1000);
        return () => window.clearInterval(tick);
    }, [autoScan, cameraError, cameraOpen, cameraReady, captureAndScan, scanIntervalSec, scanning]);

    const handleFilesSelected = async (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        const files = Array.from(fileList);
        for (const file of files) {
            const thumbUrl = URL.createObjectURL(file);
            await analyzeBlob(file, thumbUrl);
        }
    };

    const addManualLine = () => {
        const first = products[0];
        if (!first) {
            toast.error('Tambahkan produk barang terlebih dahulu di menu Produk.');
            return;
        }
        setLines((prev) => [
            ...prev,
            {
                key: `m-${Date.now()}-${prev.length}`,
                product_id: String(first.id),
                qty: '1',
                unit_cost: String(first.cost_price),
                source: 'manual',
            },
        ]);
    };

    const stepQty = (key: string, delta: number) => {
        setLines((prev) =>
            prev.map((item) => {
                if (item.key !== key) return item;
                const next = Math.max(1, Number(item.qty || 0) + delta);
                return { ...item, qty: String(next) };
            }),
        );
    };

    const totalQueueQty = lines.reduce((sum, l) => sum + Number(l.qty || 0), 0);

    const historyColumns = useMemo<ColumnDef<MovementRow>[]>(
        () => [
            {
                accessorKey: 'product_name',
                header: 'Produk',
                cell: ({ row }) => (
                    <div>
                        <p className="text-xs font-semibold">{row.original.product_name}</p>
                        {row.original.notes && (
                            <p className="max-w-[260px] truncate text-[11px] text-muted-foreground">
                                {row.original.notes}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'type',
                header: 'Jenis Mutasi',
                cell: ({ row }) => (
                    <Badge variant="outline" className="h-5 rounded-md px-2 text-[10px] font-medium">
                        {getMovementTypeLabel(row.original.type)}
                    </Badge>
                ),
            },
            {
                accessorKey: 'qty_change',
                header: 'Perubahan',
                cell: ({ row }) => {
                    const m = row.original;
                    return (
                        <Badge
                            variant={m.qty_change >= 0 ? 'secondary' : 'destructive'}
                            className={
                                m.qty_change >= 0
                                    ? 'h-5 rounded-md bg-primary/15 px-2 text-[10px] text-primary '
                                    : 'h-5 rounded-md px-2 text-[10px]'
                            }
                        >
                            {m.qty_change > 0 ? `+${m.qty_change}` : m.qty_change} {m.unit}
                        </Badge>
                    );
                },
            },
            {
                id: 'stock_delta',
                header: 'Stok Sebelum → Sesudah',
                accessorFn: (m) => m.stock_after,
                cell: ({ row }) => (
                    <span className="text-xs tabular-nums text-muted-foreground">
                        {formatNumber(row.original.stock_before)} →{' '}
                        <span className="font-semibold text-foreground">
                            {formatNumber(row.original.stock_after)} {row.original.unit}
                        </span>
                    </span>
                ),
            },
            {
                accessorKey: 'created_at',
                header: 'Waktu',
                cell: ({ row }) => (
                    <span className="text-xs text-muted-foreground">
                        {formatDateTime(row.original.created_at)}
                    </span>
                ),
            },
        ],
        [],
    );

    const submitStock = () => {
        if (lines.length === 0) {
            toast.error('Tambahkan minimal 1 barang terlebih dahulu.');
            return;
        }
        router.post(
            '/tenant/stock',
            {
                mode,
                used_ai: usedAi,
                cost_method: costMethod,
                notes,
                items: lines.map((l) => ({
                    product_id: l.is_new ? null : Number(l.product_id),
                    is_new: Boolean(l.is_new),
                    suggested_name: l.is_new ? l.suggested_name : null,
                    suggested_unit: l.is_new ? l.suggested_unit : null,
                    selling_price: l.is_new ? Number(l.selling_price || 0) : null,
                    qty: Number(l.qty || 1),
                    unit_cost: Number(l.unit_cost || 0),
                })),
            },
            {
                onSuccess: () => {
                    setLines([]);
                    setNotes('');
                    setUsedAi(false);
                    setBatchShots([]);
                    setLastScanMessage(null);
                },
            },
        );
    };

    return (
        <>
            <Head title="Barang Masuk / Keluar & AI Scan" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Camera}
                    title="Stok & AI Scan"
                    description="Scan batch barang pakai kamera AI, lalu atur jumlah stok di antrean."
                />

                <Tabs defaultValue="input" className="space-y-3.5">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <TabsList className="grid h-10 w-full grid-cols-2 rounded-xl sm:w-72">
                            <TabsTrigger value="input" className="rounded-lg text-xs">
                                Catat Stok ({lines.length})
                            </TabsTrigger>
                            <TabsTrigger value="history" className="rounded-lg text-xs">
                                Riwayat ({recentMovements.length})
                            </TabsTrigger>
                        </TabsList>

                        {/* Compact Mode Switch */}
                        <div className="grid grid-cols-2 gap-1.5 rounded-xl border bg-card p-1 sm:w-auto">
                            <Button
                                size="sm"
                                variant={mode === 'stock_in' ? 'default' : 'ghost'}
                                className={`h-8 gap-1.5 rounded-lg px-3.5 text-xs ${
                                    mode === 'stock_in'
                                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                        : 'text-muted-foreground'
                                }`}
                                onClick={() => setMode('stock_in')}
                            >
                                <PackagePlus className="size-3.5" />
                                Barang Masuk
                            </Button>
                            <Button
                                size="sm"
                                variant={mode === 'stock_out' ? 'destructive' : 'ghost'}
                                className={`h-8 gap-1.5 rounded-lg px-3.5 text-xs ${
                                    mode === 'stock_out' ? '' : 'text-muted-foreground'
                                }`}
                                onClick={() => setMode('stock_out')}
                            >
                                <PackageMinus className="size-3.5" />
                                Barang Keluar
                            </Button>
                        </div>
                    </div>

                    <TabsContent value="input" className="mt-0">
                        <div className="space-y-3.5 lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-4 lg:space-y-0 xl:grid-cols-[390px_minmax(0,1fr)]">
                            {/* Left Column: AI Camera + Save Panel */}
                            <div className="space-y-3.5 lg:sticky lg:top-[4.25rem]">
                                <Card className="gap-0 overflow-hidden py-0 shadow-none">
                                    <CardContent className="space-y-3 p-3.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                                    {hasAiAccess ? (
                                                        <Camera className="size-4" />
                                                    ) : (
                                                        <Lock className="size-4" />
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold">AI Camera Batch Scan</p>
                                                    <p className="text-[11px] text-muted-foreground">
                                                        {hasAiAccess
                                                            ? 'Auto-scan barang atau upload batch foto'
                                                            : 'Aktifkan paket Pro AI / Unlimited'}
                                                    </p>
                                                </div>
                                            </div>
                                            <Badge
                                                variant={hasAiAccess ? 'secondary' : 'secondary'}
                                                className={
                                                    hasAiAccess
                                                        ? 'h-5 bg-primary/15 px-2 text-[10px] text-primary '
                                                        : 'h-5 px-2 text-[10px]'
                                                }
                                            >
                                                {hasAiAccess
                                                    ? subscription?.is_unlimited_ai
                                                        ? 'Unlimited'
                                                        : `Sisa ${subscription?.ai_quota_remaining}`
                                                    : 'Terkunci'}
                                            </Badge>
                                        </div>

                                        {hasAiAccess ? (
                                            <>
                                                <input
                                                    ref={fileInputRef}
                                                    type="file"
                                                    accept="image/*"
                                                    multiple
                                                    capture="environment"
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        void handleFilesSelected(e.target.files);
                                                        e.target.value = '';
                                                    }}
                                                />
                                                <div className="flex flex-col gap-2">
                                                    <Button
                                                        type="button"
                                                        className="h-10 w-full gap-2 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:text-sm"
                                                        disabled={scanning}
                                                        onClick={() => {
                                                            setLastScanMessage(null);
                                                            setCameraOpen(true);
                                                        }}
                                                    >
                                                        <Camera className="size-4" />
                                                        Buka Kamera Scan
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        className="h-9 w-full gap-1.5 rounded-lg text-xs"
                                                        disabled={scanning}
                                                        onClick={() => fileInputRef.current?.click()}
                                                    >
                                                        {scanning ? (
                                                            <Loader2 className="size-4 animate-spin" />
                                                        ) : (
                                                            <ImagePlus className="size-4" />
                                                        )}
                                                        Upload / Pilih Galeri
                                                    </Button>
                                                </div>

                                                {batchShots.length > 0 && (
                                                    <div className="space-y-1.5 border-t pt-2.5">
                                                        <p className="text-[11px] font-medium text-muted-foreground">
                                                            Hasil foto sesi ini ({batchShots.length})
                                                        </p>
                                                        <div className="flex gap-2 overflow-x-auto pb-1">
                                                            {batchShots.map((shot) => (
                                                                <div
                                                                    key={shot.id}
                                                                    className="relative size-12 shrink-0 overflow-hidden rounded-lg border bg-muted"
                                                                >
                                                                    <img
                                                                        src={shot.thumbUrl}
                                                                        alt="Hasil scan"
                                                                        className="size-full object-cover"
                                                                    />
                                                                    <span className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-black/65 py-0.5 text-[10px] font-semibold text-white">
                                                                        {shot.status === 'scanning' ? (
                                                                            <Loader2 className="size-3 animate-spin" />
                                                                        ) : shot.status === 'done' ? (
                                                                            `+${shot.detectedCount}`
                                                                        ) : shot.status === 'empty' ? (
                                                                            '0'
                                                                        ) : (
                                                                            '!'
                                                                        )}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <Button asChild className="h-10 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90">
                                                <Link href="/tenant/subscription">
                                                    Upgrade Paket AI
                                                </Link>
                                            </Button>
                                        )}
                                    </CardContent>
                                </Card>

                                {/* Save & Summary Panel (desktop left column) */}
                                <Card className="hidden gap-0 overflow-hidden py-0 shadow-none lg:block">
                                    <div className="border-b px-3.5 py-2.5">
                                        <p className="text-sm font-semibold">Ringkasan & Simpan</p>
                                    </div>
                                    <div className="space-y-3 p-3.5">
                                        <div className="grid grid-cols-2 gap-2 rounded-lg border bg-muted/25 p-2.5 text-xs">
                                            <div>
                                                <p className="text-[11px] text-muted-foreground">Jenis Barang</p>
                                                <p className="text-sm font-bold">{lines.length}</p>
                                            </div>
                                            <div>
                                                <p className="text-[11px] text-muted-foreground">Total Qty</p>
                                                <p className="text-sm font-bold text-primary">
                                                    {formatNumber(totalQueueQty)}
                                                </p>
                                            </div>
                                        </div>

                                        {mode === 'stock_in' && (
                                            <div className="space-y-1.5">
                                                <Label className="text-xs">Metode Update HPP</Label>
                                                <Select
                                                    value={costMethod}
                                                    onValueChange={(v) =>
                                                        setCostMethod(v as 'keep' | 'average' | 'last')
                                                    }
                                                >
                                                    <SelectTrigger className="h-9 rounded-lg text-xs">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="average">
                                                            Rata-rata Tertimbang
                                                        </SelectItem>
                                                        <SelectItem value="last">
                                                            Harga Beli Terbaru
                                                        </SelectItem>
                                                        <SelectItem value="keep">
                                                            Jangan Ubah HPP
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}

                                        <div className="space-y-1.5">
                                            <Label className="text-xs">Catatan (Opsional)</Label>
                                            <Textarea
                                                value={notes}
                                                onChange={(e) => setNotes(e.target.value)}
                                                placeholder={
                                                    mode === 'stock_in'
                                                        ? 'Misal: Kulakan dari CV Sumber Pangan'
                                                        : 'Misal: Barang rusak / pemakaian internal'
                                                }
                                                rows={2}
                                                className="rounded-lg text-xs"
                                            />
                                        </div>

                                        <Button
                                            className={`h-10 w-full rounded-lg text-xs font-semibold text-white ${
                                                mode === 'stock_in'
                                                    ? 'bg-primary hover:bg-primary/90'
                                                    : 'bg-destructive hover:bg-destructive/90'
                                            }`}
                                            disabled={lines.length === 0}
                                            onClick={submitStock}
                                        >
                                            <CheckCircle2 className="mr-1.5 size-4" />
                                            Simpan {lines.length} Barang {mode === 'stock_in' ? 'Masuk' : 'Keluar'}
                                        </Button>
                                    </div>
                                </Card>
                            </div>

                            {/* Right Column: Antrean Barang */}
                            <Card className="min-w-0 gap-0 overflow-hidden py-0 shadow-none">
                                <CardHeader className="flex flex-row items-center justify-between gap-2 border-b px-3.5 py-3 [.border-b]:pb-3">
                                    <div>
                                        <CardTitle className="text-sm font-semibold">
                                            Antrean Barang ({lines.length})
                                        </CardTitle>
                                        <p className="text-[11px] text-muted-foreground">
                                            {lines.length > 0
                                                ? `Total ${formatNumber(totalQueueQty)} qty siap ${mode === 'stock_in' ? 'masuk' : 'keluar'}`
                                                : 'Hasil scan AI dan input manual akan terkumpul di sini'}
                                        </p>
                                    </div>
                                    <div className="flex gap-1.5">
                                        {lines.length > 0 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 rounded-lg px-2 text-xs text-destructive hover:text-destructive"
                                                onClick={() => {
                                                    setLines([]);
                                                    setUsedAi(false);
                                                }}
                                            >
                                                Kosongkan
                                            </Button>
                                        )}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-8 rounded-lg text-xs"
                                            onClick={addManualLine}
                                        >
                                            <Plus className="mr-1 size-3.5" />
                                            Manual
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0">
                                    {lines.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center gap-2 px-4 py-14 text-center lg:py-20">
                                            <div className="flex size-12 items-center justify-center rounded-xl bg-muted/60 text-muted-foreground">
                                                <PackagePlus className="size-6" />
                                            </div>
                                            <p className="text-sm font-semibold">Antrean barang masih kosong</p>
                                            <p className="max-w-sm text-xs text-muted-foreground">
                                                Buka Kamera Scan untuk mengenali banyak barang sekaligus secara otomatis, atau tambahkan manual.
                                            </p>
                                            <div className="mt-1 flex gap-2">
                                                {hasAiAccess && (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        className="h-9 rounded-lg bg-primary text-xs text-primary-foreground hover:bg-primary/90"
                                                        onClick={() => {
                                                            setLastScanMessage(null);
                                                            setCameraOpen(true);
                                                        }}
                                                    >
                                                        <Camera className="mr-1.5 size-3.5" />
                                                        Mulai Scan AI
                                                    </Button>
                                                )}
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-9 rounded-lg text-xs"
                                                    onClick={addManualLine}
                                                >
                                                    <Plus className="mr-1.5 size-3.5" />
                                                    Tambah Manual
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="divide-y">
                                        {lines.map((line) => {
                                            const selectedProduct = !line.is_new
                                                ? products.find((p) => String(p.id) === line.product_id)
                                                : undefined;
                                            const qtyNum = Number(line.qty || 0);
                                            const stockBefore = selectedProduct?.stock ?? 0;
                                            const stockAfter =
                                                mode === 'stock_in'
                                                    ? stockBefore + qtyNum
                                                    : stockBefore - qtyNum;

                                            return (
                                                <div key={line.key} className="space-y-2.5 p-3.5">
                                                    {line.is_new ? (
                                                        <div className="space-y-2">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <div className="flex items-center gap-1.5">
                                                                    <Badge className="bg-amber-500/15 text-[10px] text-amber-700 hover:bg-amber-500/15 dark:text-amber-300">
                                                                        Barang Baru
                                                                    </Badge>
                                                                    <Badge variant="secondary" className="text-[10px]">
                                                                        AI {Math.round((line.confidence ?? 0) * 100)}%
                                                                    </Badge>
                                                                </div>
                                                                <div className="flex items-center gap-1">
                                                                    {products.length > 0 && (
                                                                        <Button
                                                                            type="button"
                                                                            size="sm"
                                                                            variant="ghost"
                                                                            className="h-7 rounded-md px-2 text-[11px] text-primary"
                                                                            onClick={() =>
                                                                                setLines((prev) =>
                                                                                    prev.map((i) =>
                                                                                        i.key === line.key
                                                                                            ? {
                                                                                                  ...i,
                                                                                                  is_new: false,
                                                                                                  product_id: String(products[0].id),
                                                                                                  unit_cost: String(products[0].cost_price),
                                                                                              }
                                                                                            : i,
                                                                                    ),
                                                                                )
                                                                            }
                                                                        >
                                                                            Pilih Katalog
                                                                        </Button>
                                                                    )}
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        className="size-8 shrink-0 rounded-lg text-destructive"
                                                                        onClick={() =>
                                                                            setLines((prev) =>
                                                                                prev.filter((i) => i.key !== line.key),
                                                                            )
                                                                        }
                                                                    >
                                                                        <Trash2 className="size-3.5" />
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                            <div className="grid grid-cols-3 gap-2">
                                                                <div className="col-span-2 space-y-1">
                                                                    <Label className="text-[11px] text-muted-foreground">
                                                                        Nama Barang Baru
                                                                    </Label>
                                                                    <Input
                                                                        value={line.suggested_name ?? ''}
                                                                        onChange={(e) =>
                                                                            setLines((prev) =>
                                                                                prev.map((i) =>
                                                                                    i.key === line.key
                                                                                        ? { ...i, suggested_name: e.target.value }
                                                                                        : i,
                                                                                ),
                                                                            )
                                                                        }
                                                                        className="h-9 rounded-lg text-xs sm:text-sm"
                                                                    />
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-[11px] text-muted-foreground">
                                                                        Satuan
                                                                    </Label>
                                                                    <Input
                                                                        value={line.suggested_unit ?? 'pcs'}
                                                                        onChange={(e) =>
                                                                            setLines((prev) =>
                                                                                prev.map((i) =>
                                                                                    i.key === line.key
                                                                                        ? { ...i, suggested_unit: e.target.value }
                                                                                        : i,
                                                                                ),
                                                                            )
                                                                        }
                                                                        className="h-9 rounded-lg text-xs sm:text-sm"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-2">
                                                            <Select
                                                                value={line.product_id}
                                                                onValueChange={(value) => {
                                                                    const p = products.find(
                                                                        (item) => String(item.id) === value,
                                                                    );
                                                                    setLines((prev) =>
                                                                        prev.map((i) =>
                                                                            i.key === line.key
                                                                                ? {
                                                                                      ...i,
                                                                                      product_id: value,
                                                                                      unit_cost: String(p?.cost_price ?? 0),
                                                                                  }
                                                                                : i,
                                                                        ),
                                                                    );
                                                                }}
                                                            >
                                                                <SelectTrigger className="h-9 flex-1 rounded-lg bg-background text-xs sm:text-sm">
                                                                    <SelectValue placeholder="Pilih barang..." />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    {products.map((p) => (
                                                                        <SelectItem key={p.id} value={String(p.id)}>
                                                                            {p.name} ({formatNumber(p.stock)} {p.unit})
                                                                        </SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                            <Badge
                                                                variant={line.source === 'ai' ? 'default' : 'secondary'}
                                                                className="shrink-0 text-[10px]"
                                                            >
                                                                {line.source === 'ai'
                                                                    ? `AI ${Math.round((line.confidence ?? 0) * 100)}%`
                                                                    : 'Manual'}
                                                            </Badge>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-8 shrink-0 rounded-lg text-destructive"
                                                                onClick={() =>
                                                                    setLines((prev) =>
                                                                        prev.filter((i) => i.key !== line.key),
                                                                    )
                                                                }
                                                            >
                                                                <Trash2 className="size-3.5" />
                                                            </Button>
                                                        </div>
                                                    )}

                                                    <div className="flex flex-wrap items-end justify-between gap-2.5">
                                                        <div className="space-y-1">
                                                            <Label className="text-[11px] text-muted-foreground">
                                                                Qty {mode === 'stock_in' ? 'Masuk' : 'Keluar'}
                                                            </Label>
                                                            <div className="flex items-center gap-1">
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    size="icon"
                                                                    className="size-9 rounded-lg"
                                                                    aria-label="Kurangi jumlah"
                                                                    onClick={() => stepQty(line.key, -1)}
                                                                >
                                                                    <Minus className="size-3.5" />
                                                                </Button>
                                                                <Input
                                                                    type="number"
                                                                    min={1}
                                                                    value={line.qty}
                                                                    onChange={(e) =>
                                                                        setLines((prev) =>
                                                                            prev.map((i) =>
                                                                                i.key === line.key
                                                                                    ? { ...i, qty: e.target.value }
                                                                                    : i,
                                                                            ),
                                                                        )
                                                                    }
                                                                    className="h-9 w-16 rounded-lg bg-background text-center text-sm font-semibold"
                                                                />
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    size="icon"
                                                                    className="size-9 rounded-lg"
                                                                    aria-label="Tambah jumlah"
                                                                    onClick={() => stepQty(line.key, 1)}
                                                                >
                                                                    <Plus className="size-3.5" />
                                                                </Button>
                                                            </div>
                                                        </div>

                                                        {(mode === 'stock_in' || line.is_new) && (
                                                            <div className="min-w-[100px] flex-1 space-y-1">
                                                                <Label className="text-[11px] text-muted-foreground">
                                                                    Harga Beli
                                                                </Label>
                                                                <CurrencyInput
                                                                    value={line.unit_cost}
                                                                    onValueChange={(raw) =>
                                                                        setLines((prev) =>
                                                                            prev.map((i) =>
                                                                                i.key === line.key
                                                                                    ? { ...i, unit_cost: raw }
                                                                                    : i,
                                                                            ),
                                                                        )
                                                                    }
                                                                    className="h-9 rounded-lg bg-background text-sm"
                                                                />
                                                            </div>
                                                        )}

                                                        {line.is_new && (
                                                            <div className="min-w-[100px] flex-1 space-y-1">
                                                                <Label className="text-[11px] text-muted-foreground">
                                                                    Harga Jual
                                                                </Label>
                                                                <CurrencyInput
                                                                    value={line.selling_price ?? '0'}
                                                                    onValueChange={(raw) =>
                                                                        setLines((prev) =>
                                                                            prev.map((i) =>
                                                                                i.key === line.key
                                                                                    ? { ...i, selling_price: raw }
                                                                                    : i,
                                                                            ),
                                                                        )
                                                                    }
                                                                    className="h-9 rounded-lg bg-background text-sm"
                                                                />
                                                            </div>
                                                        )}
                                                    </div>

                                                    {selectedProduct ? (
                                                        <p className="text-[11px] text-muted-foreground">
                                                            Estimasi stok:{' '}
                                                            <span className="font-medium text-foreground">
                                                                {formatNumber(stockBefore)} →{' '}
                                                                <span
                                                                    className={
                                                                        stockAfter < 0
                                                                            ? 'text-destructive'
                                                                            : 'text-primary '
                                                                    }
                                                                >
                                                                    {formatNumber(stockAfter)} {selectedProduct.unit}
                                                                </span>
                                                            </span>
                                                        </p>
                                                    ) : line.is_new ? (
                                                        <p className="text-[11px] text-amber-600 dark:text-amber-400">
                                                            Akan otomatis didaftarkan ke katalog saat disimpan.
                                                        </p>
                                                    ) : null}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                    <div className="space-y-3 border-t p-3.5 lg:hidden">
                                        {mode === 'stock_in' && (
                                            <div className="space-y-1">
                                                <Label className="text-xs">Metode Update HPP</Label>
                                                <Select
                                                    value={costMethod}
                                                    onValueChange={(v) =>
                                                        setCostMethod(v as 'keep' | 'average' | 'last')
                                                    }
                                                >
                                                    <SelectTrigger className="h-10 rounded-lg">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="average">
                                                            Rata-rata Tertimbang (Weighted Average)
                                                        </SelectItem>
                                                        <SelectItem value="last">
                                                            Gunakan Harga Beli Terbaru
                                                        </SelectItem>
                                                        <SelectItem value="keep">
                                                            Jangan Ubah HPP
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}

                                        <div className="space-y-1">
                                            <Label className="text-xs">Catatan (Opsional)</Label>
                                            <Textarea
                                                value={notes}
                                                onChange={(e) => setNotes(e.target.value)}
                                                placeholder={
                                                    mode === 'stock_in'
                                                        ? 'Misal: Kulakan dari CV Sumber Pangan'
                                                        : 'Misal: Barang rusak / pemakaian internal'
                                                }
                                                rows={2}
                                                className="rounded-lg"
                                            />
                                        </div>

                                        <Button
                                            className={`h-11 w-full rounded-lg text-white ${
                                                mode === 'stock_in'
                                                    ? 'bg-primary hover:bg-primary/90'
                                                    : 'bg-destructive hover:bg-destructive/90'
                                            }`}
                                            disabled={lines.length === 0}
                                            onClick={submitStock}
                                        >
                                            <CheckCircle2 className="mr-1.5 size-4" />
                                            Simpan {lines.length} Barang{' '}
                                            {mode === 'stock_in' ? 'Masuk' : 'Keluar'} (
                                            {formatNumber(totalQueueQty)} qty)
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    <TabsContent value="history" className="mt-0">
                        <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                            <DataTable
                                columns={historyColumns}
                                data={recentMovements}
                                searchPlaceholder="Cari produk, catatan, atau mutasi..."
                                emptyMessage="Belum ada riwayat mutasi stok."
                                pageSize={10}
                            />
                        </div>

                        <div className="md:hidden">
                            {recentMovements.length === 0 ? (
                                <TenantEmptyState
                                    icon={History}
                                    title="Belum ada riwayat mutasi stok"
                                    description="Setiap barang masuk, keluar, penjualan, dan opname akan tercatat di sini."
                                />
                            ) : (
                                <div className="divide-y overflow-hidden rounded-xl border bg-card">
                                    {recentMovements.map((m) => (
                                        <div
                                            key={m.id}
                                            className="flex items-center justify-between gap-2 px-3.5 py-3 text-sm"
                                        >
                                            <div className="min-w-0 space-y-0.5">
                                                <p className="truncate font-semibold">{m.product_name}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {getMovementTypeLabel(m.type)} · {formatDateTime(m.created_at)}
                                                </p>
                                                {m.notes && (
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {m.notes}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <Badge
                                                    variant={m.qty_change >= 0 ? 'default' : 'destructive'}
                                                >
                                                    {m.qty_change > 0 ? `+${m.qty_change}` : m.qty_change}{' '}
                                                    {m.unit}
                                                </Badge>
                                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                    {formatNumber(m.stock_before)} → {formatNumber(m.stock_after)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </div>

            {/* Live Camera Batch Scanner Drawer */}
            <Drawer open={cameraOpen} onOpenChange={setCameraOpen}>
                <DrawerContent className="max-h-[94vh] md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-4xl md:rounded-2xl md:border">
                    <DrawerHeader className="pb-2 text-left md:border-b md:px-5 md:py-3.5">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <DrawerTitle className="text-base">
                                    Kamera Scan Batch ({mode === 'stock_in' ? 'Barang Masuk' : 'Barang Keluar'})
                                </DrawerTitle>
                                <p className="text-xs text-muted-foreground">
                                    Arahkan ke beberapa barang lalu jepret. Bisa scan berkali-kali.
                                </p>
                            </div>
                            <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                className="size-9 shrink-0 rounded-lg"
                                aria-label="Ganti kamera"
                                onClick={() =>
                                    setFacingMode((prev) =>
                                        prev === 'environment' ? 'user' : 'environment',
                                    )
                                }
                            >
                                <RefreshCw className="size-4" />
                            </Button>
                        </div>
                    </DrawerHeader>

                    <div className="grid gap-3 overflow-y-auto px-4 pb-2 md:grid-cols-12 md:gap-4 md:p-5">
                        {/* Camera Viewport */}
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border bg-black md:col-span-7 md:max-h-[420px]">
                            <video
                                ref={videoRef}
                                playsInline
                                muted
                                autoPlay
                                className="size-full object-cover"
                            />
                            <canvas ref={canvasRef} className="hidden" />

                            <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                                <Badge className="bg-black/70 text-[11px] text-white hover:bg-black/70">
                                    Antrean: {lines.length} ({formatNumber(totalQueueQty)} qty)
                                </Badge>
                                <Badge
                                    className={`text-[11px] text-white ${
                                        autoScan
                                            ? 'bg-primary/90 hover:bg-primary/90/90'
                                            : 'bg-black/70 hover:bg-black/70'
                                    }`}
                                >
                                    {autoScan
                                        ? scanning
                                            ? 'Scanning...'
                                            : `Auto ${countdown}d`
                                        : 'Auto OFF'}
                                </Badge>
                            </div>

                            {!cameraReady && !cameraError && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/80 text-white">
                                    <Loader2 className="size-6 animate-spin" />
                                    <p className="text-xs">Membuka kamera...</p>
                                </div>
                            )}

                            {cameraError && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/90 px-6 text-center text-white">
                                    <Camera className="size-8 opacity-75" />
                                    <p className="text-xs leading-relaxed text-white/85">
                                        {cameraError}
                                    </p>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="secondary"
                                        className="rounded-lg text-xs"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <ImagePlus className="mr-1.5 size-4" />
                                        Pilih Foto / Galeri
                                    </Button>
                                </div>
                            )}

                            {scanning && (
                                <div className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-lg bg-black/75 px-3 py-2 text-xs text-white">
                                    <Loader2 className="size-4 animate-spin text-primary" />
                                    AI sedang mengenali barang...
                                </div>
                            )}
                        </div>

                        {/* Side Controls Panel on Desktop */}
                        <div className="flex flex-col justify-between gap-3 md:col-span-5">
                            <div className="space-y-3">
                                <div className="hidden rounded-xl border bg-muted/25 p-3 md:block">
                                    <p className="text-[11px] text-muted-foreground">
                                        Antrean Saat Ini
                                    </p>
                                    <p className="mt-0.5 text-lg font-bold tabular-nums">
                                        {lines.length} barang{' '}
                                        <span className="text-xs font-normal text-muted-foreground">
                                            ({formatNumber(totalQueueQty)} qty)
                                        </span>
                                    </p>
                                </div>

                                <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-[11px]">
                                    <span className="text-muted-foreground">Jeda Auto-Scan</span>
                                    <div className="flex gap-1">
                                        {[3, 5, 8, 10].map((sec) => (
                                            <Button
                                                key={sec}
                                                type="button"
                                                size="sm"
                                                variant={scanIntervalSec === sec ? 'default' : 'ghost'}
                                                className={`h-6 rounded-md px-2 text-[11px] ${
                                                    scanIntervalSec === sec
                                                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                                        : ''
                                                }`}
                                                onClick={() => {
                                                    setScanIntervalSec(sec);
                                                    setCountdown(sec);
                                                }}
                                            >
                                                {sec}d
                                            </Button>
                                        ))}
                                    </div>
                                </div>

                                {lastScanMessage && !scanning && (
                                    <p className="rounded-lg bg-muted px-3 py-2 text-xs font-medium">
                                        {lastScanMessage}
                                    </p>
                                )}

                                {batchShots.length > 0 && (
                                    <div className="space-y-1.5">
                                        <p className="hidden text-[11px] font-medium text-muted-foreground md:block">
                                            Hasil Jepretan ({batchShots.length})
                                        </p>
                                        <div className="flex gap-2 overflow-x-auto pb-1 md:grid md:max-h-36 md:grid-cols-4 md:overflow-y-auto">
                                            {batchShots.map((shot) => (
                                                <div
                                                    key={shot.id}
                                                    className="relative size-12 shrink-0 overflow-hidden rounded-lg border bg-muted md:aspect-square md:size-auto"
                                                >
                                                    <img
                                                        src={shot.thumbUrl}
                                                        alt="Jepretan"
                                                        className="size-full object-cover"
                                                    />
                                                    <span className="absolute inset-x-0 bottom-0 bg-black/65 text-center text-[10px] font-semibold text-white">
                                                        {shot.status === 'scanning'
                                                            ? '...'
                                                            : shot.status === 'done'
                                                              ? `+${shot.detectedCount}`
                                                              : shot.status === 'empty'
                                                                ? '0'
                                                                : '!'}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Desktop Action Buttons */}
                            <div className="hidden flex-col gap-2 pt-2 md:flex">
                                <div className="grid grid-cols-2 gap-2">
                                    <Button
                                        type="button"
                                        variant={autoScan ? 'default' : 'outline'}
                                        className={`h-10 gap-1.5 rounded-xl text-xs ${
                                            autoScan ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''
                                        }`}
                                        onClick={() => setAutoScan((prev) => !prev)}
                                    >
                                        {autoScan ? (
                                            <>
                                                <Pause className="size-3.5" />
                                                Pause
                                            </>
                                        ) : (
                                            <>
                                                <Play className="size-3.5" />
                                                Auto
                                            </>
                                        )}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="h-10 gap-1.5 rounded-xl text-xs"
                                        disabled={!cameraReady || scanning}
                                        onClick={() => void captureAndScan(false)}
                                    >
                                        {scanning ? (
                                            <Loader2 className="size-3.5 animate-spin" />
                                        ) : (
                                            <Camera className="size-3.5" />
                                        )}
                                        Jepret
                                    </Button>
                                </div>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    className="h-10 w-full rounded-xl text-xs font-semibold"
                                    onClick={() => setCameraOpen(false)}
                                >
                                    Selesai & Tinjau Antrean ({lines.length})
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Mobile Action Footer */}
                    <DrawerFooter className="grid grid-cols-3 gap-2 pt-2 md:hidden">
                        <Button
                            type="button"
                            variant={autoScan ? 'default' : 'outline'}
                            className={`h-11 gap-1.5 rounded-xl text-xs ${
                                autoScan ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''
                            }`}
                            onClick={() => setAutoScan((prev) => !prev)}
                        >
                            {autoScan ? (
                                <>
                                    <Pause className="size-3.5" />
                                    Pause
                                </>
                            ) : (
                                <>
                                    <Play className="size-3.5" />
                                    Auto
                                </>
                            )}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            className="h-11 gap-1.5 rounded-xl text-xs"
                            disabled={!cameraReady || scanning}
                            onClick={() => void captureAndScan(false)}
                        >
                            {scanning ? (
                                <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                                <Camera className="size-3.5" />
                            )}
                            Jepret
                        </Button>
                        <Button
                            type="button"
                            variant="secondary"
                            className="h-11 rounded-xl text-xs font-semibold"
                            onClick={() => setCameraOpen(false)}
                        >
                            Selesai ({lines.length})
                        </Button>
                    </DrawerFooter>
                </DrawerContent>
            </Drawer>
        </>
    );
}
