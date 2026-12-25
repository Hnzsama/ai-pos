import { Head, Link, router } from '@inertiajs/react';
import {
    CheckCircle2,
    CreditCard,
    Landmark,
    Lock,
    QrCode,
    RotateCcw,
    Save,
    Search,
    Settings,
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
};

type Props = {
    midtransConfigured: boolean;
    midtransIsProduction: boolean;
    methods: MethodRow[];
    summary: {
        total: number;
        active: number;
        va_count: number;
        qris_count: number;
        ewallet_count: number;
        cstore_count: number;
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

export default function SupplierPaymentMethodsIndex({
    midtransConfigured,
    midtransIsProduction,
    methods,
    summary,
}: Props) {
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
            `/supplier/payment-methods/${m.id}`,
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

    if (!midtransConfigured) {
        return (
            <>
                <Head title="Metode Pembayaran" />
                <div className="space-y-4">
                    <TenantPageHeader
                        icon={Wallet}
                        title="Metode Pembayaran"
                        description="Kelola channel pembayaran non-tunai (QRIS, Virtual Account, E-Wallet) untuk pesanan toko."
                    />
                    <div className="rounded-xl border border-dashed bg-card p-8 text-center">
                        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                            <Lock className="size-6" />
                        </div>
                        <h2 className="mt-4 text-base font-bold">
                            Midtrans Belum Dikonfigurasi
                        </h2>
                        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
                            Menu metode pembayaran non-tunai hanya aktif setelah Anda mengaktifkan
                            Midtrans, mengisi Server Key &amp; Client Key, serta mengatur Payment
                            Notification URL (webhook) di Profil Supplier.
                        </p>
                        <Button
                            asChild
                            size="sm"
                            className="mt-5 h-9 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            <Link href="/supplier/settings/profile">
                                <Settings className="size-3.5" />
                                Atur Midtrans di Profil Supplier
                            </Link>
                        </Button>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Metode Pembayaran" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={Wallet}
                    title="Metode Pembayaran"
                    description="Atur channel pembayaran Midtrans yang aktif dan biaya admin untuk pembelian toko."
                    action={
                        <Badge
                            variant="outline"
                            className="h-7 gap-1.5 rounded-lg border-primary/30 bg-primary/10 px-2.5 text-[11px] font-semibold text-primary"
                        >
                            <CheckCircle2 className="size-3.5" />
                            Midtrans {midtransIsProduction ? 'Production' : 'Sandbox'}
                        </Badge>
                    }
                />

                {/* 4-Column KPI Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card lg:grid-cols-4 lg:divide-y-0">
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <CreditCard className="size-3.5 text-primary" />
                            Total Channel
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.total)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <CheckCircle2 className="size-3.5 text-primary" />
                            Aktif
                        </p>
                        <p className="mt-1 text-xl font-bold text-primary tabular-nums">
                            {formatNumber(liveActiveCount)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Landmark className="size-3.5 text-primary" />
                            Virtual Account
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.va_count)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <QrCode className="size-3.5 text-primary" />
                            QRIS &amp; E-Wallet
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.qris_count + summary.ewallet_count)}
                        </p>
                    </div>
                </div>

                {/* Table Card */}
                <div className="overflow-hidden rounded-xl border bg-card">
                    <div className="flex flex-col gap-3 border-b bg-muted/20 p-3 lg:flex-row lg:items-center lg:justify-between">
                        <Tabs value={groupFilter} onValueChange={setGroupFilter}>
                            <TabsList className="h-auto w-fit flex-wrap gap-1 rounded-xl bg-muted/60 p-1">
                                <TabsTrigger
                                    value="all"
                                    className="rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    Semua ({summary.total})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="va"
                                    className="rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    VA ({summary.va_count})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="qris"
                                    className="rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    QRIS ({summary.qris_count})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="ewallet"
                                    className="rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    E-Wallet ({summary.ewallet_count})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="cstore"
                                    className="rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    Retail ({summary.cstore_count})
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>

                        <div className="relative w-full lg:max-w-xs">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari channel..."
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
                                        <TableHead className="text-xs">Tipe &amp; Nilai Fee</TableHead>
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
                                            <TableRow key={m.id} className={cn(dirty && 'bg-primary/5')}>
                                                <TableCell>
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted/40">
                                                            <GroupIcon className="size-4 text-primary" />
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-semibold">{m.name}</p>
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
                                                <TableCell>
                                                    <div className="flex items-center gap-1.5">
                                                        <Select
                                                            value={d.fee_type}
                                                            onValueChange={(v) =>
                                                                setDrafts((prev) => ({
                                                                    ...prev,
                                                                    [m.id]: {
                                                                        ...prev[m.id],
                                                                        fee_type: v as 'fixed' | 'percent',
                                                                    },
                                                                }))
                                                            }
                                                        >
                                                            <SelectTrigger className="h-8 w-28 rounded-lg text-xs">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="fixed">Rp Tetap</SelectItem>
                                                                <SelectItem value="percent">Persen %</SelectItem>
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
                                                            {savingId === m.id ? 'Menyimpan...' : 'Simpan'}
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
