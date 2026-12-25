import { Head, router } from '@inertiajs/react';
import {
    CheckCircle2,
    CreditCard,
    Landmark,
    QrCode,
    RotateCcw,
    Save,
    Search,
    Store,
    Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type MethodRow = {
    id: number;
    code: string;
    name: string;
    group: string;
    fee_type: 'fixed' | 'percent';
    fee_value: number;
    is_active: boolean;
    sort_order: number;
    paid_count: number;
    paid_total: number;
    paid_admin_fee: number;
};

type Props = {
    methods: MethodRow[];
    summary: {
        total: number;
        active: number;
        inactive: number;
        va_count: number;
        qris_count: number;
        ewallet_count: number;
        cstore_count: number;
        total_admin_collected: number;
    };
};

type Draft = {
    fee_type: 'fixed' | 'percent';
    fee_value: string;
    is_active: boolean;
};

const groupMeta: Record<string, { label: string; icon: typeof Landmark }> = {
    va: { label: 'Virtual Account', icon: Landmark },
    qris: { label: 'QRIS', icon: QrCode },
    ewallet: { label: 'E-Wallet', icon: Wallet },
    cstore: { label: 'Gerai Retail', icon: Store },
};

export default function AdminPaymentMethodsIndex({ methods, summary }: Props) {
    const [groupFilter, setGroupFilter] = useState<string>('all');
    const [search, setSearch] = useState('');
    const [savingId, setSavingId] = useState<number | null>(null);
    const [drafts, setDrafts] = useState<Record<number, Draft>>(() => {
        const init: Record<number, Draft> = {};
        methods.forEach((m) => {
            init[m.id] = {
                fee_type: m.fee_type,
                fee_value: String(m.fee_value),
                is_active: m.is_active,
            };
        });
        return init;
    });

    const filteredMethods = useMemo(() => {
        const q = search.trim().toLowerCase();
        return methods.filter((m) => {
            if (groupFilter !== 'all' && m.group !== groupFilter) return false;
            if (q && !m.name.toLowerCase().includes(q) && !m.code.toLowerCase().includes(q)) {
                return false;
            }
            return true;
        });
    }, [methods, groupFilter, search]);

    const isDirty = (m: MethodRow) => {
        const d = drafts[m.id];
        if (!d) return false;
        return (
            d.fee_type !== m.fee_type ||
            Number(d.fee_value || 0) !== Number(m.fee_value) ||
            d.is_active !== m.is_active
        );
    };

    const resetDraft = (m: MethodRow) => {
        setDrafts((prev) => ({
            ...prev,
            [m.id]: {
                fee_type: m.fee_type,
                fee_value: String(m.fee_value),
                is_active: m.is_active,
            },
        }));
    };

    const saveMethod = (m: MethodRow) => {
        const d = drafts[m.id];
        if (!d) return;
        setSavingId(m.id);
        router.put(
            `/admin/payment-methods/${m.id}`,
            {
                fee_type: d.fee_type,
                fee_value: Number(d.fee_value || 0),
                is_active: d.is_active,
            },
            {
                preserveScroll: true,
                onFinish: () => setSavingId(null),
            },
        );
    };

    const liveActiveCount = methods.filter((m) => drafts[m.id]?.is_active ?? m.is_active).length;

    return (
        <>
            <Head title="Metode Pembayaran" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={CreditCard}
                    title="Metode Pembayaran & Biaya Admin"
                    description="Kelola channel pembayaran Midtrans Core API yang aktif dan skema biaya admin langganan."
                />

                {/* 5-Column KPI Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <CreditCard className="size-3.5 text-primary" />
                            Total Channel
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.total)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                            {summary.inactive} nonaktif
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <CheckCircle2 className="size-3.5 text-primary" />
                            Channel Aktif
                        </p>
                        <p className="mt-1 text-xl font-bold text-primary tabular-nums">
                            {formatNumber(liveActiveCount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Tersedia di checkout</p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Landmark className="size-3.5 text-primary" />
                            Virtual Account
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.va_count)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Transfer bank otomatis</p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <QrCode className="size-3.5 text-primary" />
                            QRIS & E-Wallet
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.qris_count + summary.ewallet_count)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                            {summary.qris_count} QRIS · {summary.ewallet_count} E-Wallet
                        </p>
                    </div>
                    <div className="col-span-2 bg-primary/5 px-4 py-3 sm:col-span-1">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Wallet className="size-3.5 text-primary" />
                            Biaya Admin Terkumpul
                        </p>
                        <p className="mt-1 text-xl font-bold text-primary tabular-nums">
                            {formatRupiah(summary.total_admin_collected)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Dari invoice lunas</p>
                    </div>
                </div>

                {/* Table Card */}
                <div className="overflow-hidden rounded-xl border bg-card">
                    <div className="flex flex-col gap-3 border-b bg-muted/20 p-3 lg:flex-row lg:items-center lg:justify-between">
                        <Tabs value={groupFilter} onValueChange={setGroupFilter}>
                            <TabsList className="h-auto w-fit flex-wrap gap-1 rounded-xl bg-muted/60 p-1">
                                <TabsTrigger
                                    value="all"
                                    className="gap-1.5 rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    Semua
                                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                        {summary.total}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger
                                    value="va"
                                    className="gap-1.5 rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    VA
                                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                        {summary.va_count}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger
                                    value="qris"
                                    className="gap-1.5 rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    QRIS
                                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                        {summary.qris_count}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger
                                    value="ewallet"
                                    className="gap-1.5 rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    E-Wallet
                                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                        {summary.ewallet_count}
                                    </Badge>
                                </TabsTrigger>
                                <TabsTrigger
                                    value="cstore"
                                    className="gap-1.5 rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    Retail
                                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                        {summary.cstore_count}
                                    </Badge>
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>

                        <div className="relative w-full lg:max-w-xs">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama atau kode channel..."
                                className="h-9 rounded-lg pl-8 text-xs"
                            />
                        </div>
                    </div>

                    {filteredMethods.length > 0 ? (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="text-xs">Channel</TableHead>
                                        <TableHead className="text-xs">Grup</TableHead>
                                        <TableHead className="text-xs">Transaksi Lunas</TableHead>
                                        <TableHead className="text-xs">Tipe & Nilai Fee</TableHead>
                                        <TableHead className="text-xs">Simulasi (Rp 100.000)</TableHead>
                                        <TableHead className="text-xs">Status</TableHead>
                                        <TableHead className="text-right text-xs">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredMethods.map((m) => {
                                        const d = drafts[m.id] ?? {
                                            fee_type: m.fee_type,
                                            fee_value: String(m.fee_value),
                                            is_active: m.is_active,
                                        };
                                        const meta = groupMeta[m.group] ?? {
                                            label: m.group,
                                            icon: CreditCard,
                                        };
                                        const GroupIcon = meta.icon;
                                        const dirty = isDirty(m);
                                        const feeNum = Number(d.fee_value || 0);
                                        const simulatedFee =
                                            d.fee_type === 'percent'
                                                ? Math.round((100000 * feeNum) / 100)
                                                : Math.round(feeNum);

                                        return (
                                            <TableRow
                                                key={m.id}
                                                className={cn(dirty && 'bg-primary/5')}
                                            >
                                                <TableCell>
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted/40">
                                                            <GroupIcon className="size-4 text-primary" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-semibold">
                                                                {m.name}
                                                            </p>
                                                            <p className="font-mono text-[10px] text-muted-foreground">
                                                                {m.code}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge
                                                        variant="outline"
                                                        className="h-5 rounded-md border-border bg-muted/40 px-2 text-[10px] font-medium"
                                                    >
                                                        {meta.label}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="tabular-nums">
                                                    <p className="text-xs font-semibold">
                                                        {formatNumber(m.paid_count)} trx
                                                    </p>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {formatRupiah(m.paid_total)}
                                                    </p>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1.5">
                                                        <Select
                                                            value={d.fee_type}
                                                            onValueChange={(v) =>
                                                                setDrafts((prev) => ({
                                                                    ...prev,
                                                                    [m.id]: {
                                                                        ...prev[m.id],
                                                                        fee_type: v as
                                                                            | 'fixed'
                                                                            | 'percent',
                                                                    },
                                                                }))
                                                            }
                                                        >
                                                            <SelectTrigger className="h-8 w-28 rounded-lg text-xs">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="fixed">
                                                                    Rp Tetap
                                                                </SelectItem>
                                                                <SelectItem value="percent">
                                                                    Persen %
                                                                </SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                        <Input
                                                            type="number"
                                                            step="0.1"
                                                            min={0}
                                                            value={d.fee_value}
                                                            onChange={(e) =>
                                                                setDrafts((prev) => ({
                                                                    ...prev,
                                                                    [m.id]: {
                                                                        ...prev[m.id],
                                                                        fee_value: e.target.value,
                                                                    },
                                                                }))
                                                            }
                                                            className="h-8 w-24 rounded-lg text-xs tabular-nums"
                                                        />
                                                    </div>
                                                </TableCell>
                                                <TableCell className="tabular-nums">
                                                    <span className="text-xs font-semibold text-primary">
                                                        {formatRupiah(simulatedFee)}
                                                    </span>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        Total {formatRupiah(100000 + simulatedFee)}
                                                    </p>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Switch
                                                            checked={d.is_active}
                                                            onCheckedChange={(checked) =>
                                                                setDrafts((prev) => ({
                                                                    ...prev,
                                                                    [m.id]: {
                                                                        ...prev[m.id],
                                                                        is_active: checked,
                                                                    },
                                                                }))
                                                            }
                                                        />
                                                        <span className="text-[11px] font-medium text-muted-foreground">
                                                            {d.is_active ? 'Aktif' : 'Off'}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {dirty && (
                                                            <Button
                                                                size="icon"
                                                                variant="ghost"
                                                                className="size-8 rounded-lg"
                                                                title="Batalkan perubahan"
                                                                onClick={() => resetDraft(m)}
                                                            >
                                                                <RotateCcw className="size-3.5" />
                                                            </Button>
                                                        )}
                                                        <Button
                                                            size="sm"
                                                            disabled={!dirty || savingId === m.id}
                                                            variant={dirty ? 'default' : 'outline'}
                                                            className="h-8 gap-1 rounded-lg px-3 text-xs font-semibold"
                                                            onClick={() => saveMethod(m)}
                                                        >
                                                            <Save className="size-3.5" />
                                                            {savingId === m.id
                                                                ? 'Menyimpan...'
                                                                : 'Simpan'}
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    ) : (
                        <TenantEmptyState
                            icon={CreditCard}
                            title="Channel tidak ditemukan"
                            description="Coba ubah tab grup atau kata kunci pencarian."
                        />
                    )}
                </div>
            </div>
        </>
    );
}
