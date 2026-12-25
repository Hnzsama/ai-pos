import { Head, Link, router, usePage } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Ban,
    ChevronRight,
    Eye,
    LayoutGrid,
    List,
    MessageCircle,
    Minus,
    Package,
    Pencil,
    Plus,
    Printer,
    ReceiptText,
    RotateCcw,
    Search,
    ShoppingCart,
    Trash2,
    Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CurrencyInput } from '@/components/currency-input';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import {
    PeriodFilterButton,
    type PeriodPreset,
} from '@/components/tenant/period-filter-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
    buildWhatsAppUrl,
    formatDateTime,
    formatNumber,
    formatRupiah,
    getPaymentMethodLabel,
} from '@/lib/format';
import type { TenantSummary } from '@/types/auth';

type ProductUnitOption = {
    id: number;
    unit: string;
    conversion_qty: number;
    selling_price: number;
    sku: string | null;
};

type ProductItem = {
    id: number;
    category_id: number | null;
    category_name: string | null;
    type: 'product' | 'service';
    name: string;
    sku: string | null;
    unit: string;
    cost_price: number;
    selling_price: number;
    stock: number;
    image_url: string | null;
    extra_units?: ProductUnitOption[];
};

type CartItem = {
    product: ProductItem;
    selectedUnit: ProductUnitOption | null;
    qty: number;
    discount_type: 'fixed' | 'percent';
    discount_value: number;
};

type TransactionRow = {
    id: number;
    invoice_number: string;
    cashier_name: string | null;
    customer_name: string | null;
    customer_phone: string | null;
    subtotal: number;
    discount_type: 'fixed' | 'percent';
    discount_value: number;
    discount_amount: number;
    tax_rate: number;
    tax_amount: number;
    total_amount: number;
    total_cost: number;
    gross_profit: number;
    payment_method: string;
    amount_paid: number;
    change_amount: number;
    status: 'completed' | 'void';
    void_reason: string | null;
    voider_name: string | null;
    voided_at: string | null;
    notes: string | null;
    created_at: string;
    items_count: number;
    items_qty: number;
    items: Array<{
        id: number;
        product_name: string;
        product_type: 'product' | 'service';
        qty: number;
        unit: string;
        unit_cost: number;
        unit_price: number;
        discount_amount: number;
        subtotal: number;
        margin_amount: number;
    }>;
};

type HistorySummary = {
    total_count: number;
    completed_count: number;
    void_count: number;
    total_revenue: number;
    total_gross_profit: number;
    total_items_qty: number;
};

type HistoryFilters = {
    period: string;
    from: string;
    to: string;
    search: string;
    status: string;
    payment_method: string;
};

type Props = {
    products: ProductItem[];
    categories: Array<{ id: number; name: string }>;
    recentTransactions: TransactionRow[];
    historySummary: HistorySummary;
    historyFilters: HistoryFilters;
    activeTab: 'kasir' | 'riwayat';
    defaultTaxRate: number;
    lastTransactionId?: number | null;
};

export default function TenantPosIndex({
    products,
    categories,
    recentTransactions,
    historySummary,
    historyFilters,
    activeTab: initialTab,
    defaultTaxRate,
    lastTransactionId,
}: Props) {
    const { props } = usePage<{ tenant: TenantSummary | null }>();
    const tenant = props.tenant;

    const [activeTab, setActiveTab] = useState<'kasir' | 'riwayat'>(initialTab);
    const [search, setSearch] = useState('');
    const [selectedCat, setSelectedCat] = useState('all');
    const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [cartOpen, setCartOpen] = useState(false);

    const [historySearch, setHistorySearch] = useState(historyFilters.search);

    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
    const [discountValue, setDiscountValue] = useState('0');
    const [taxRate, setTaxRate] = useState(String(defaultTaxRate));
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'qris' | 'debit'>('cash');
    const [amountPaid, setAmountPaid] = useState('');

    const [detailTarget, setDetailTarget] = useState<TransactionRow | null>(null);
    const [editMetaTarget, setEditMetaTarget] = useState<TransactionRow | null>(null);
    const [editMetaForm, setEditMetaForm] = useState({
        customer_name: '',
        customer_phone: '',
        notes: '',
    });
    const [receiptTarget, setReceiptTarget] = useState<TransactionRow | null>(null);
    const [voidTarget, setVoidTarget] = useState<TransactionRow | null>(null);
    const [voidReason, setVoidReason] = useState('');

    const applyHistoryFilters = (overrides: Partial<HistoryFilters>) => {
        const next: Record<string, string> = {
            tab: 'riwayat',
            period: overrides.period ?? historyFilters.period,
            status: overrides.status ?? historyFilters.status,
            payment_method: overrides.payment_method ?? historyFilters.payment_method,
            search: overrides.search ?? historySearch.trim(),
        };
        if (next.period === 'custom') {
            next.from = overrides.from ?? historyFilters.from;
            next.to = overrides.to ?? historyFilters.to;
        }
        if (next.search === '') {
            delete next.search;
        }
        if (next.status === 'all') {
            delete next.status;
        }
        if (next.payment_method === 'all') {
            delete next.payment_method;
        }
        router.get('/tenant/pos', next, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handlePeriodApply = (next: { period: PeriodPreset; from?: string; to?: string }) => {
        applyHistoryFilters({
            period: next.period,
            from: next.from,
            to: next.to,
        });
    };

    const hasActiveHistoryFilter =
        historyFilters.search !== '' ||
        historyFilters.status !== 'all' ||
        historyFilters.payment_method !== 'all' ||
        historyFilters.period !== 'month';

    const resetHistoryFilters = () => {
        setHistorySearch('');
        router.get(
            '/tenant/pos',
            { tab: 'riwayat', period: 'month' },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const formatItemsPreview = (items: TransactionRow['items']): string => {
        if (items.length === 0) return 'Tidak ada item';
        const shown = items
            .slice(0, 2)
            .map((item) => `${item.product_name} ×${formatNumber(item.qty)}`)
            .join(', ');
        const remaining = items.length - 2;
        return remaining > 0 ? `${shown} +${remaining} lainnya` : shown;
    };

    const overallMarginPercent =
        historySummary.total_revenue > 0
            ? Math.round((historySummary.total_gross_profit / historySummary.total_revenue) * 100)
            : 0;

    const historyColumns = useMemo<ColumnDef<TransactionRow>[]>(
        () => [
            {
                accessorKey: 'invoice_number',
                header: 'Invoice & Waktu',
                cell: ({ row }) => {
                    const trx = row.original;
                    return (
                        <button
                            type="button"
                            className="text-left hover:underline"
                            onClick={() => setDetailTarget(trx)}
                        >
                            <p className="font-mono text-xs font-bold">{trx.invoice_number}</p>
                            <p className="text-[11px] font-normal text-muted-foreground">
                                {formatDateTime(trx.created_at)}
                            </p>
                        </button>
                    );
                },
            },
            {
                accessorKey: 'customer_name',
                header: 'Pelanggan & Kasir',
                cell: ({ row }) => {
                    const trx = row.original;
                    return (
                        <div>
                            <p className="text-xs font-medium">
                                {trx.customer_name ?? 'Pelanggan Umum'}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                Kasir: {trx.cashier_name ?? '-'}
                            </p>
                        </div>
                    );
                },
            },
            {
                id: 'items_preview',
                header: 'Item Dibeli',
                accessorFn: (trx) => trx.items.map((i) => i.product_name).join(' '),
                cell: ({ row }) => {
                    const trx = row.original;
                    return (
                        <div className="max-w-[260px]">
                            <p className="truncate text-xs">{formatItemsPreview(trx.items)}</p>
                            <p className="text-[11px] text-muted-foreground">
                                {trx.items_count} item · {formatNumber(trx.items_qty)} qty
                                {trx.discount_amount > 0
                                    ? ` · Diskon -${formatRupiah(trx.discount_amount)}`
                                    : ''}
                            </p>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'payment_method',
                header: 'Metode',
                cell: ({ row }) => (
                    <Badge variant="outline" className="h-5 rounded-md px-2 text-[10px] font-medium">
                        {getPaymentMethodLabel(row.original.payment_method)}
                    </Badge>
                ),
            },
            {
                accessorKey: 'total_amount',
                header: 'Total',
                cell: ({ row }) => {
                    const trx = row.original;
                    const isVoid = trx.status === 'void';
                    return (
                        <div className="text-right tabular-nums">
                            <p
                                className={`text-xs font-bold ${
                                    isVoid
                                        ? 'text-muted-foreground line-through'
                                        : 'text-primary '
                                }`}
                            >
                                {formatRupiah(trx.total_amount)}
                            </p>
                            {!isVoid ? (
                                <p className="text-[11px] text-muted-foreground">
                                    Laba {formatRupiah(trx.gross_profit)}
                                </p>
                            ) : (
                                <p className="truncate text-[10px] text-destructive">
                                    {trx.void_reason ?? 'Dibatalkan'}
                                </p>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => {
                    const isVoid = row.original.status === 'void';
                    return (
                        <Badge
                            variant={isVoid ? 'destructive' : 'secondary'}
                            className={
                                isVoid
                                    ? 'h-5 rounded-md px-2 text-[10px]'
                                    : 'h-5 rounded-md bg-primary/15 px-2 text-[10px] text-primary '
                            }
                        >
                            {isVoid ? 'Void' : 'Selesai'}
                        </Badge>
                    );
                },
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => {
                    const trx = row.original;
                    const isVoid = trx.status === 'void';
                    return (
                        <div className="flex items-center justify-end gap-1">
                            <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Detail ${trx.invoice_number}`}
                                title="Lihat Detail"
                                className="size-7 rounded-md"
                                onClick={() => setDetailTarget(trx)}
                            >
                                <Eye className="size-3.5" />
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 rounded-md px-2 text-[11px]"
                                onClick={() => setReceiptTarget(trx)}
                            >
                                <Printer className="mr-1 size-3" />
                                Struk
                            </Button>
                            {!isVoid && (
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    aria-label={`Void ${trx.invoice_number}`}
                                    title="Void Transaksi"
                                    className="size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => {
                                        setVoidTarget(trx);
                                        setVoidReason('');
                                    }}
                                >
                                    <Ban className="size-3.5" />
                                </Button>
                            )}
                        </div>
                    );
                },
            },
        ],
        [],
    );

    const filtered = products.filter((p) => {
        const matchCat = selectedCat === 'all' || String(p.category_id) === selectedCat;
        const q = search.trim().toLowerCase();
        const matchQ =
            q === '' ||
            p.name.toLowerCase().includes(q) ||
            (p.sku ?? '').toLowerCase().includes(q);
        return matchCat && matchQ;
    });

    const getItemUnitPrice = (item: CartItem) =>
        item.selectedUnit ? item.selectedUnit.selling_price : item.product.selling_price;

    const getItemConversion = (item: CartItem) =>
        item.selectedUnit ? Math.max(0.01, item.selectedUnit.conversion_qty) : 1;

    const getCartQty = (productId: number) =>
        cart.find((i) => i.product.id === productId)?.qty ?? 0;

    const addToCart = (product: ProductItem) => {
        setCart((prev) => {
            const existing = prev.find((i) => i.product.id === product.id);
            if (existing) {
                const conv = getItemConversion(existing);
                if (product.type === 'product' && (existing.qty + 1) * conv > product.stock) {
                    toast.error(`Stok ${product.name} hanya tersisa ${product.stock} ${product.unit}.`);
                    return prev;
                }
                return prev.map((i) =>
                    i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i,
                );
            }
            if (product.type === 'product' && product.stock <= 0) {
                toast.error(`Stok ${product.name} habis.`);
                return prev;
            }
            return [
                ...prev,
                { product, selectedUnit: null, qty: 1, discount_type: 'fixed', discount_value: 0 },
            ];
        });
    };

    const changeCartUnit = (productId: number, unitOption: ProductUnitOption | null) => {
        setCart((prev) =>
            prev.map((i) => {
                if (i.product.id !== productId) return i;
                const conv = unitOption ? Math.max(0.01, unitOption.conversion_qty) : 1;
                if (i.product.type === 'product' && i.qty * conv > i.product.stock) {
                    const maxQty = Math.floor(i.product.stock / conv);
                    if (maxQty < 1) {
                        toast.error(
                            `Stok ${i.product.name} (${i.product.stock} ${i.product.unit}) tidak cukup untuk 1 ${unitOption?.unit ?? i.product.unit}.`,
                        );
                        return i;
                    }
                    return { ...i, selectedUnit: unitOption, qty: maxQty };
                }
                return { ...i, selectedUnit: unitOption };
            }),
        );
    };

    const updateQty = (productId: number, delta: number) => {
        setCart((prev) =>
            prev
                .map((i) => {
                    if (i.product.id !== productId) return i;
                    const next = i.qty + delta;
                    if (next <= 0) return null;
                    const conv = getItemConversion(i);
                    if (i.product.type === 'product' && next * conv > i.product.stock) {
                        toast.error(
                            `Stok ${i.product.name} tersisa ${i.product.stock} ${i.product.unit}.`,
                        );
                        return i;
                    }
                    return { ...i, qty: next };
                })
                .filter(Boolean) as CartItem[],
        );
    };

    const subtotal = cart.reduce(
        (sum, item) => sum + getItemUnitPrice(item) * item.qty,
        0,
    );
    const discVal = Number(discountValue || 0);
    const discountAmount =
        discountType === 'percent'
            ? (subtotal * Math.min(100, discVal)) / 100
            : Math.min(subtotal, discVal);
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const taxAmount = (afterDiscount * Number(taxRate || 0)) / 100;
    const totalAmount = afterDiscount + taxAmount;
    const paidNum = paymentMethod === 'cash' ? Number(amountPaid || 0) : totalAmount;
    const changeAmount = Math.max(0, paidNum - totalAmount);
    const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

    const checkout = () => {
        if (cart.length === 0) return;
        router.post(
            '/tenant/pos',
            {
                items: cart.map((i) => ({
                    product_id: i.product.id,
                    product_unit_id: i.selectedUnit?.id ?? null,
                    qty: i.qty,
                    discount_type: i.discount_type,
                    discount_value: i.discount_value,
                })),
                customer_name: customerName || null,
                customer_phone: customerPhone || null,
                discount_type: discountType,
                discount_value: discVal,
                tax_rate: Number(taxRate || 0),
                payment_method: paymentMethod,
                amount_paid: paidNum,
            },
            {
                onSuccess: (page) => {
                    setCart([]);
                    setCartOpen(false);
                    setCustomerName('');
                    setCustomerPhone('');
                    setDiscountValue('0');
                    setAmountPaid('');
                    const nextProps = page.props as {
                        lastTransactionId?: number | null;
                        recentTransactions?: TransactionRow[];
                    };
                    const txId = nextProps.lastTransactionId;
                    if (txId && nextProps.recentTransactions) {
                        const created = nextProps.recentTransactions.find((t) => t.id === txId);
                        if (created) {
                            setReceiptTarget(created);
                        }
                    }
                },
            },
        );
    };

    const renderCheckoutForm = (isMobileDrawer = false) => (
        <div className={isMobileDrawer ? 'space-y-3.5 overflow-y-auto px-4 pb-4' : 'space-y-3'}>
            {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-10 text-center">
                    <ShoppingCart className="size-7 text-muted-foreground/60" />
                    <p className="text-xs font-medium">Keranjang masih kosong</p>
                    <p className="max-w-[200px] text-[11px] text-muted-foreground">
                        Klik produk di sebelah kiri untuk menambahkan ke transaksi.
                    </p>
                </div>
            ) : (
                <div className={isMobileDrawer ? 'space-y-2' : 'max-h-[260px] space-y-2 overflow-y-auto pr-1'}>
                    {cart.map((item) => {
                        const unitPrice = getItemUnitPrice(item);
                        const activeUnitLabel = item.selectedUnit ? item.selectedUnit.unit : item.product.unit;
                        const extraUnits = item.product.extra_units ?? [];
                        const totalBaseQty = Number(
                            (item.qty * getItemConversion(item)).toFixed(2),
                        );

                        return (
                        <div
                            key={item.product.id}
                            className="space-y-1.5 rounded-lg border bg-muted/25 p-2.5"
                        >
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold sm:text-[13px]">
                                    {item.product.name}
                                </p>
                                <p className="text-[11px] text-muted-foreground tabular-nums">
                                    {item.selectedUnit ? (
                                        <>
                                            {formatRupiah(unitPrice)} × {item.qty}{' '}
                                            {activeUnitLabel === item.product.unit
                                                ? `(setara ${totalBaseQty} ${item.product.unit})`
                                                : `${activeUnitLabel} (potong ${totalBaseQty} ${item.product.unit})`}
                                        </>
                                    ) : (
                                        <>
                                            {formatRupiah(unitPrice)} × {item.qty} {activeUnitLabel}
                                        </>
                                    )}{' '}
                                    ={' '}
                                    <span className="font-semibold text-primary">
                                        {formatRupiah(unitPrice * item.qty)}
                                    </span>
                                </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="outline"
                                    className="size-7 rounded-md"
                                    onClick={() => updateQty(item.product.id, -1)}
                                >
                                    <Minus className="size-3" />
                                </Button>
                                <span className="w-5 text-center text-xs font-bold tabular-nums">
                                    {item.qty}
                                </span>
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="outline"
                                    className="size-7 rounded-md"
                                    onClick={() => updateQty(item.product.id, 1)}
                                >
                                    <Plus className="size-3" />
                                </Button>
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    className="size-7 text-destructive"
                                    onClick={() =>
                                        setCart((prev) =>
                                            prev.filter((i) => i.product.id !== item.product.id),
                                        )
                                    }
                                >
                                    <Trash2 className="size-3" />
                                </Button>
                            </div>
                        </div>

                        {extraUnits.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={item.selectedUnit === null ? 'default' : 'outline'}
                                    className="h-6 rounded-md px-2 text-[10px]"
                                    onClick={() => changeCartUnit(item.product.id, null)}
                                >
                                    {item.product.unit}
                                </Button>
                                {extraUnits.map((eu) => (
                                    <Button
                                        key={eu.id}
                                        type="button"
                                        size="sm"
                                        variant={item.selectedUnit?.id === eu.id ? 'default' : 'outline'}
                                        className="h-6 rounded-md px-2 text-[10px]"
                                        onClick={() => changeCartUnit(item.product.id, eu)}
                                    >
                                        {eu.unit} (×{eu.conversion_qty})
                                    </Button>
                                ))}
                            </div>
                        )}
                        </div>
                        );
                    })}
                </div>
            )}

            <Separator />

            <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Nama Pelanggan</Label>
                    <Input
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Umum"
                        className="h-9 rounded-lg text-xs"
                    />
                </div>
                <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">No. WA</Label>
                    <Input
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="0812..."
                        className="h-9 rounded-lg text-xs"
                    />
                </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Tipe</Label>
                    <Select
                        value={discountType}
                        onValueChange={(v) => setDiscountType(v as 'fixed' | 'percent')}
                    >
                        <SelectTrigger className="h-9 rounded-lg text-xs">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="fixed">Rp</SelectItem>
                            <SelectItem value="percent">%</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Diskon</Label>
                    {discountType === 'fixed' ? (
                        <CurrencyInput
                            value={discountValue}
                            onValueChange={(raw) => setDiscountValue(raw)}
                            className="h-9 rounded-lg text-xs"
                        />
                    ) : (
                        <Input
                            type="number"
                            value={discountValue}
                            onChange={(e) => setDiscountValue(e.target.value)}
                            className="h-9 rounded-lg text-xs"
                        />
                    )}
                </div>
                <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Pajak %</Label>
                    <Input
                        type="number"
                        value={taxRate}
                        onChange={(e) => setTaxRate(e.target.value)}
                        className="h-9 rounded-lg text-xs"
                    />
                </div>
            </div>

            <div className="space-y-1.5">
                <Label className="text-[11px] text-muted-foreground">Metode Bayar</Label>
                <div className="grid grid-cols-4 gap-1.5">
                    {(
                        [
                            { value: 'cash', label: 'Tunai' },
                            { value: 'qris', label: 'QRIS' },
                            { value: 'transfer', label: 'Transfer' },
                            { value: 'debit', label: 'Debit' },
                        ] as const
                    ).map((m) => (
                        <Button
                            key={m.value}
                            type="button"
                            size="sm"
                            variant={paymentMethod === m.value ? 'default' : 'outline'}
                            className={`h-8 rounded-lg px-1 text-[11px] ${
                                paymentMethod === m.value
                                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                    : ''
                            }`}
                            onClick={() => setPaymentMethod(m.value)}
                        >
                            {m.label}
                        </Button>
                    ))}
                </div>
            </div>

            {paymentMethod === 'cash' && (
                <div className="space-y-1.5">
                    <Label className="text-[11px] text-muted-foreground">Uang Diterima</Label>
                    <CurrencyInput
                        value={amountPaid}
                        allowEmpty
                        onValueChange={(raw) => setAmountPaid(raw)}
                        placeholder={Math.ceil(totalAmount).toLocaleString('id-ID')}
                        className="h-9 rounded-lg text-sm font-semibold"
                    />
                    {totalAmount > 0 && (
                        <div className="flex flex-wrap gap-1">
                            {[
                                { label: 'Pas', val: Math.ceil(totalAmount) },
                                { label: '+10rb', val: Math.ceil(totalAmount / 10000) * 10000 + (totalAmount % 10000 === 0 ? 10000 : 0) },
                                { label: '50rb', val: 50000 },
                                { label: '100rb', val: 100000 },
                            ].map((preset) => (
                                <Button
                                    key={preset.label}
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    className="h-6 rounded-md px-2 text-[10px]"
                                    onClick={() => setAmountPaid(String(preset.val))}
                                >
                                    {preset.label}
                                </Button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <div className="space-y-1 rounded-xl border bg-muted/30 p-3 text-xs tabular-nums">
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal ({cartCount} item)</span>
                    <span>{formatRupiah(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                    <div className="flex justify-between text-primary">
                        <span>Diskon</span>
                        <span>-{formatRupiah(discountAmount)}</span>
                    </div>
                )}
                {taxAmount > 0 && (
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Pajak ({taxRate}%)</span>
                        <span>{formatRupiah(taxAmount)}</span>
                    </div>
                )}
                <Separator className="my-1" />
                <div className="flex justify-between text-sm font-bold">
                    <span>Total</span>
                    <span className="text-primary">
                        {formatRupiah(totalAmount)}
                    </span>
                </div>
                {paymentMethod === 'cash' && totalAmount > 0 && (
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                        <span>Kembalian</span>
                        <span className="font-semibold text-foreground">
                            {formatRupiah(changeAmount)}
                        </span>
                    </div>
                )}
            </div>

            <Button
                className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                disabled={cart.length === 0}
                onClick={checkout}
            >
                {cart.length > 0
                    ? `Bayar ${formatRupiah(totalAmount)}`
                    : 'Selesaikan Pembayaran'}
            </Button>
        </div>
    );

    return (
        <>
            <Head title="Kasir POS" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={ShoppingCart}
                    title="Kasir POS"
                    description="Pilih produk atau jasa untuk memproses transaksi."
                />

                <Tabs
                    value={activeTab}
                    onValueChange={(v) => setActiveTab(v as 'kasir' | 'riwayat')}
                >
                    <TabsList className="grid h-10 w-full grid-cols-2 rounded-xl lg:w-72">
                        <TabsTrigger value="kasir" className="rounded-lg text-xs">
                            Kasir ({products.length})
                        </TabsTrigger>
                        <TabsTrigger value="riwayat" className="rounded-lg text-xs">
                            Riwayat ({historySummary.total_count})
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="kasir" className="mt-3.5">
                        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
                            {/* Left Column: Catalog */}
                            <div className="min-w-0 space-y-3">
                                <div className="space-y-2">
                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                                            <Input
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                                placeholder="Cari produk, jasa, atau SKU..."
                                                className="h-9 rounded-lg bg-background pl-9 text-xs sm:text-sm"
                                            />
                                        </div>
                                        <div className="flex shrink-0 rounded-lg border bg-background p-0.5">
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                                                className="size-8 rounded-md"
                                                aria-label="Tampilan List"
                                                onClick={() => setViewMode('list')}
                                            >
                                                <List className="size-4" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                                                className="size-8 rounded-md"
                                                aria-label="Tampilan Grid"
                                                onClick={() => setViewMode('grid')}
                                            >
                                                <LayoutGrid className="size-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    {/* 1-Click Category Chips */}
                                    <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={selectedCat === 'all' ? 'default' : 'outline'}
                                            className={`h-7 shrink-0 rounded-full px-3 text-[11px] ${
                                                selectedCat === 'all'
                                                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                                    : 'bg-background'
                                            }`}
                                            onClick={() => setSelectedCat('all')}
                                        >
                                            Semua
                                        </Button>
                                        {categories.map((c) => (
                                            <Button
                                                key={c.id}
                                                type="button"
                                                size="sm"
                                                variant={selectedCat === String(c.id) ? 'default' : 'outline'}
                                                className={`h-7 shrink-0 rounded-full px-3 text-[11px] ${
                                                    selectedCat === String(c.id)
                                                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                                        : 'bg-background'
                                                }`}
                                                onClick={() => setSelectedCat(String(c.id))}
                                            >
                                                {c.name}
                                            </Button>
                                        ))}
                                    </div>
                                </div>

                                {filtered.length === 0 ? (
                                    <TenantEmptyState
                                        icon={Package}
                                        title="Belum ada produk tersedia"
                                        description="Tambahkan produk atau jasa terlebih dahulu agar bisa dijual di Kasir POS."
                                        action={
                                            <Button asChild size="sm" className="h-9 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90">
                                                <Link href="/tenant/products">Tambah Produk / Jasa</Link>
                                            </Button>
                                        }
                                    />
                                ) : viewMode === 'list' ? (
                                    <div className="divide-y overflow-hidden rounded-xl border bg-card">
                                        {filtered.map((product) => {
                                            const inCart = getCartQty(product.id);
                                            const isOut = product.type === 'product' && product.stock <= 0;
                                            return (
                                                <div
                                                    key={product.id}
                                                    className={`flex cursor-pointer items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-muted/40 active:bg-muted/60 ${
                                                        inCart > 0 ? 'bg-primary/10 ' : ''
                                                    } ${isOut ? 'opacity-55' : ''}`}
                                                    onClick={() => addToCart(product)}
                                                >
                                                    <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted/70">
                                                        {product.image_url ? (
                                                            <img
                                                                src={product.image_url}
                                                                alt={product.name}
                                                                className="size-full object-cover"
                                                            />
                                                        ) : product.type === 'service' ? (
                                                            <Wrench className="size-4 text-primary" />
                                                        ) : (
                                                            <span className="text-xs font-bold text-muted-foreground">
                                                                {product.name.slice(0, 2).toUpperCase()}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-semibold leading-snug">
                                                            {product.name}
                                                        </p>
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            {product.type === 'service'
                                                                ? 'Jasa'
                                                                : isOut
                                                                  ? 'Stok habis'
                                                                  : `Stok ${formatNumber(product.stock)} ${product.unit}`}
                                                            {product.sku ? ` · ${product.sku}` : ''}
                                                        </p>
                                                    </div>
                                                    <div className="flex shrink-0 items-center gap-2.5">
                                                        <span className="text-sm font-bold text-primary tabular-nums">
                                                            {formatRupiah(product.selling_price)}
                                                        </span>
                                                        {inCart > 0 ? (
                                                            <Badge className="h-6 min-w-6 justify-center rounded-md bg-primary px-1.5 text-[11px] text-primary-foreground">
                                                                {inCart}
                                                            </Badge>
                                                        ) : (
                                                            <span className="flex size-7 items-center justify-center rounded-lg border bg-background text-muted-foreground">
                                                                <Plus className="size-3.5" />
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                                        {filtered.map((product) => {
                                            const inCart = getCartQty(product.id);
                                            const isOut = product.type === 'product' && product.stock <= 0;
                                            return (
                                                <Card
                                                    key={product.id}
                                                    className={`cursor-pointer gap-0 overflow-hidden py-0 shadow-none transition-colors hover:border-primary/50 active:scale-[0.98] ${
                                                        inCart > 0
                                                            ? 'border-primary ring-1 ring-primary/25'
                                                            : ''
                                                    } ${isOut ? 'opacity-55' : ''}`}
                                                    onClick={() => addToCart(product)}
                                                >
                                                    <CardContent className="flex h-full flex-col gap-2 p-3">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted/70">
                                                                {product.image_url ? (
                                                                    <img
                                                                        src={product.image_url}
                                                                        alt={product.name}
                                                                        className="size-full object-cover"
                                                                    />
                                                                ) : product.type === 'service' ? (
                                                                    <Wrench className="size-4 text-primary" />
                                                                ) : (
                                                                    <span className="text-[11px] font-bold text-muted-foreground">
                                                                        {product.name.slice(0, 2).toUpperCase()}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {inCart > 0 ? (
                                                                <Badge className="h-5 rounded-md bg-primary px-1.5 text-[10px] text-primary-foreground">
                                                                    {inCart}×
                                                                </Badge>
                                                            ) : isOut ? (
                                                                <Badge variant="destructive" className="h-5 rounded-md px-1.5 text-[10px]">
                                                                    Habis
                                                                </Badge>
                                                            ) : null}
                                                        </div>
                                                        <div className="flex-1 space-y-0.5">
                                                            <p className="line-clamp-2 text-xs font-semibold leading-snug sm:text-sm">
                                                                {product.name}
                                                            </p>
                                                            <p className="text-sm font-bold text-primary tabular-nums">
                                                                {formatRupiah(product.selling_price)}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center justify-between pt-0.5 text-[11px] text-muted-foreground">
                                                            <span>
                                                                {product.type === 'service'
                                                                    ? 'Jasa'
                                                                    : `Stok ${formatNumber(product.stock)} ${product.unit}`}
                                                            </span>
                                                            <span className="flex size-6 items-center justify-center rounded-md border bg-background text-muted-foreground">
                                                                <Plus className="size-3.5" />
                                                            </span>
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Right Column: Sticky Desktop Checkout Panel */}
                            <Card className="hidden gap-0 overflow-hidden py-0 shadow-none lg:sticky lg:top-[4.25rem] lg:block">
                                <div className="flex items-center justify-between border-b px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        <ShoppingCart className="size-4 text-primary" />
                                        <h2 className="text-sm font-bold">Keranjang</h2>
                                        {cartCount > 0 && (
                                            <Badge className="h-5 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground hover:bg-primary/90">
                                                {cartCount}
                                            </Badge>
                                        )}
                                    </div>
                                    {cart.length > 0 && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                                            onClick={() => setCart([])}
                                        >
                                            Kosongkan
                                        </Button>
                                    )}
                                </div>
                                <div className="p-3.5">{renderCheckoutForm(false)}</div>
                            </Card>
                        </div>
                    </TabsContent>

                    <TabsContent value="riwayat" className="mt-3.5 space-y-3">
                        {/* Mobile Filter Bar (desktop filters live inside DataTable toolbar) */}
                        <div className="flex flex-col gap-2 rounded-xl border bg-card p-2.5 md:hidden">
                            <form
                                className="flex flex-1 gap-2"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyHistoryFilters({ search: historySearch.trim() });
                                }}
                            >
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                                    <Input
                                        value={historySearch}
                                        onChange={(e) => setHistorySearch(e.target.value)}
                                        placeholder="Cari invoice, pelanggan, atau produk..."
                                        className="h-9 rounded-lg bg-background pl-9 text-xs"
                                    />
                                </div>
                                <Button
                                    type="submit"
                                    size="sm"
                                    className="h-9 shrink-0 rounded-lg bg-primary px-3.5 text-xs text-primary-foreground hover:bg-primary/90"
                                >
                                    Cari
                                </Button>
                            </form>

                            <div className="flex flex-wrap items-center gap-2">
                                <PeriodFilterButton
                                    period={historyFilters.period}
                                    from={historyFilters.from}
                                    to={historyFilters.to}
                                    onApply={handlePeriodApply}
                                />
                                <Select
                                    value={historyFilters.status}
                                    onValueChange={(v) => applyHistoryFilters({ status: v })}
                                >
                                    <SelectTrigger className="h-8 w-auto min-w-[105px] rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Status</SelectItem>
                                        <SelectItem value="completed">Selesai</SelectItem>
                                        <SelectItem value="void">Void</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Select
                                    value={historyFilters.payment_method}
                                    onValueChange={(v) => applyHistoryFilters({ payment_method: v })}
                                >
                                    <SelectTrigger className="h-8 w-auto min-w-[115px] rounded-lg bg-background text-xs">
                                        <SelectValue placeholder="Metode" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Metode</SelectItem>
                                        <SelectItem value="cash">Tunai</SelectItem>
                                        <SelectItem value="qris">QRIS</SelectItem>
                                        <SelectItem value="transfer">Transfer</SelectItem>
                                        <SelectItem value="debit">Kartu Debit</SelectItem>
                                    </SelectContent>
                                </Select>
                                {hasActiveHistoryFilter && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className="h-8 gap-1 rounded-lg px-2 text-xs text-muted-foreground hover:text-foreground"
                                        onClick={resetHistoryFilters}
                                    >
                                        <RotateCcw className="size-3.5" />
                                        Reset
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Compact Summary Strip */}
                        <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                            <div className="p-3">
                                <p className="text-[11px] text-muted-foreground">Transaksi</p>
                                <p className="mt-0.5 text-sm font-bold">
                                    {formatNumber(historySummary.completed_count)}{' '}
                                    <span className="text-[11px] font-normal text-muted-foreground">
                                        selesai
                                    </span>
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    {formatNumber(historySummary.total_items_qty)} qty terjual
                                </p>
                            </div>
                            <div className="p-3">
                                <p className="text-[11px] text-muted-foreground">Omzet</p>
                                <p className="mt-0.5 text-sm font-bold text-primary">
                                    {formatRupiah(historySummary.total_revenue)}
                                </p>
                                <p className="text-[11px] text-muted-foreground">Di luar void</p>
                            </div>
                            <div className="p-3">
                                <p className="text-[11px] text-muted-foreground">Laba Kotor</p>
                                <p className="mt-0.5 text-sm font-bold">
                                    {formatRupiah(historySummary.total_gross_profit)}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    Margin {overallMarginPercent}%
                                </p>
                            </div>
                            <div className="p-3">
                                <p className="text-[11px] text-muted-foreground">Dibatalkan</p>
                                <p
                                    className={`mt-0.5 text-sm font-bold ${
                                        historySummary.void_count > 0 ? 'text-destructive' : ''
                                    }`}
                                >
                                    {formatNumber(historySummary.void_count)}{' '}
                                    <span className="text-[11px] font-normal text-muted-foreground">
                                        void
                                    </span>
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    Total {formatNumber(historySummary.total_count)} data
                                </p>
                            </div>
                        </div>

                        {/* Desktop DataTable */}
                        <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                            <DataTable
                                columns={historyColumns}
                                data={recentTransactions}
                                searchPlaceholder="Filter cepat invoice, pelanggan, atau produk..."
                                emptyMessage="Tidak ada transaksi ditemukan pada filter ini."
                                pageSize={10}
                                toolbar={
                                    <>
                                        <PeriodFilterButton
                                            period={historyFilters.period}
                                            from={historyFilters.from}
                                            to={historyFilters.to}
                                            onApply={handlePeriodApply}
                                        />
                                        <Select
                                            value={historyFilters.status}
                                            onValueChange={(v) => applyHistoryFilters({ status: v })}
                                        >
                                            <SelectTrigger className="h-8 w-auto min-w-[105px] rounded-lg bg-background text-xs">
                                                <SelectValue placeholder="Status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Semua Status</SelectItem>
                                                <SelectItem value="completed">Selesai</SelectItem>
                                                <SelectItem value="void">Void</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <Select
                                            value={historyFilters.payment_method}
                                            onValueChange={(v) => applyHistoryFilters({ payment_method: v })}
                                        >
                                            <SelectTrigger className="h-8 w-auto min-w-[115px] rounded-lg bg-background text-xs">
                                                <SelectValue placeholder="Metode" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Semua Metode</SelectItem>
                                                <SelectItem value="cash">Tunai</SelectItem>
                                                <SelectItem value="qris">QRIS</SelectItem>
                                                <SelectItem value="transfer">Transfer</SelectItem>
                                                <SelectItem value="debit">Kartu Debit</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        {hasActiveHistoryFilter && (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                className="h-8 gap-1 rounded-lg px-2 text-xs text-muted-foreground hover:text-foreground"
                                                onClick={resetHistoryFilters}
                                            >
                                                <RotateCcw className="size-3.5" />
                                                Reset
                                            </Button>
                                        )}
                                    </>
                                }
                            />
                        </div>

                        {/* Mobile Compact List */}
                        {recentTransactions.length === 0 ? (
                            <div className="md:hidden">
                                <TenantEmptyState
                                    icon={ReceiptText}
                                    title="Tidak ada transaksi ditemukan"
                                    description={
                                        hasActiveHistoryFilter
                                            ? 'Coba ubah filter tanggal, status, atau kata kunci pencarian.'
                                            : 'Transaksi yang selesai di kasir akan muncul di sini.'
                                    }
                                    action={
                                        hasActiveHistoryFilter ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-9 rounded-lg"
                                                onClick={resetHistoryFilters}
                                            >
                                                Reset Filter
                                            </Button>
                                        ) : undefined
                                    }
                                />
                            </div>
                        ) : (
                            <div className="divide-y overflow-hidden rounded-xl border bg-card md:hidden">
                                {recentTransactions.map((trx) => {
                                    const isVoid = trx.status === 'void';
                                    return (
                                        <div
                                            key={trx.id}
                                            className="cursor-pointer px-3.5 py-3 transition-colors hover:bg-muted/40"
                                            onClick={() => setDetailTarget(trx)}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0 flex-1 space-y-1">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <p className="font-mono text-xs font-bold sm:text-sm">
                                                            {trx.invoice_number}
                                                        </p>
                                                        <Badge
                                                            variant={isVoid ? 'destructive' : 'secondary'}
                                                            className={
                                                                isVoid
                                                                    ? 'h-5 rounded-md px-1.5 text-[10px]'
                                                                    : 'h-5 rounded-md bg-primary/10 px-1.5 text-[10px] text-primary  '
                                                            }
                                                        >
                                                            {isVoid ? 'Void' : 'Selesai'}
                                                        </Badge>
                                                        <Badge
                                                            variant="outline"
                                                            className="h-5 rounded-md px-1.5 text-[10px] font-normal"
                                                        >
                                                            {getPaymentMethodLabel(trx.payment_method)}
                                                        </Badge>
                                                    </div>

                                                    <p className="text-xs text-muted-foreground">
                                                        {formatDateTime(trx.created_at)}
                                                        {' · '}
                                                        {trx.customer_name ?? 'Pelanggan Umum'}
                                                        {trx.cashier_name ? ` · Kasir ${trx.cashier_name}` : ''}
                                                    </p>

                                                    <p className="truncate text-xs text-foreground/85">
                                                        <span className="font-medium text-muted-foreground">
                                                            {trx.items_count} item ({formatNumber(trx.items_qty)} qty):
                                                        </span>{' '}
                                                        {formatItemsPreview(trx.items)}
                                                    </p>

                                                    {trx.discount_amount > 0 && (
                                                        <p className="text-[11px] text-primary">
                                                            Diskon -{formatRupiah(trx.discount_amount)}
                                                            {trx.tax_amount > 0
                                                                ? ` · Pajak ${formatRupiah(trx.tax_amount)}`
                                                                : ''}
                                                        </p>
                                                    )}

                                                    {isVoid && trx.void_reason && (
                                                        <p className="text-[11px] text-destructive">
                                                            Alasan void: {trx.void_reason}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="shrink-0 text-right">
                                                    <p
                                                        className={`text-sm font-bold sm:text-base ${
                                                            isVoid
                                                                ? 'text-muted-foreground line-through'
                                                                : 'text-primary '
                                                        }`}
                                                    >
                                                        {formatRupiah(trx.total_amount)}
                                                    </p>
                                                    {!isVoid && (
                                                        <p className="text-[11px] text-muted-foreground">
                                                            Laba {formatRupiah(trx.gross_profit)}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <div
                                                className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-8 gap-1 rounded-lg px-2 text-xs text-muted-foreground hover:text-foreground"
                                                    onClick={() => setDetailTarget(trx)}
                                                >
                                                    Detail
                                                    <ChevronRight className="size-3.5" />
                                                </Button>
                                                <div className="flex gap-1.5">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-8 rounded-lg px-2.5 text-xs"
                                                        onClick={() => setReceiptTarget(trx)}
                                                    >
                                                        <Printer className="mr-1 size-3.5" />
                                                        Struk
                                                    </Button>
                                                    {!isVoid && (
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            className="h-8 rounded-lg px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                            onClick={() => {
                                                                setVoidTarget(trx);
                                                                setVoidReason('');
                                                            }}
                                                        >
                                                            <Ban className="mr-1 size-3.5" />
                                                            Void
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </div>

            {/* Floating Cart Bar (Mobile only; desktop has sticky right panel) */}
            {cart.length > 0 && activeTab === 'kasir' && (
                <div className="fixed inset-x-3 bottom-20 z-20 lg:hidden">
                    <Button
                        className="h-14 w-full justify-between rounded-2xl bg-primary px-4 text-primary-foreground shadow-xl hover:bg-primary/90"
                        onClick={() => {
                            if (!amountPaid) setAmountPaid(String(Math.ceil(totalAmount)));
                            setCartOpen(true);
                        }}
                    >
                        <span className="flex items-center gap-2.5">
                            <span className="flex size-8 items-center justify-center rounded-xl bg-white/15">
                                <ShoppingCart className="size-4" />
                            </span>
                            <span className="text-sm font-semibold">{cartCount} item</span>
                        </span>
                        <span className="text-base font-bold">
                            {formatRupiah(totalAmount)} → Bayar
                        </span>
                    </Button>
                </div>
            )}

            {/* Mobile Checkout Drawer */}
            <Drawer open={cartOpen} onOpenChange={setCartOpen}>
                <DrawerContent className="max-h-[92vh]">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>Keranjang & Pembayaran</DrawerTitle>
                    </DrawerHeader>
                    {renderCheckoutForm(true)}
                </DrawerContent>
            </Drawer>

            {/* Transaction Detail Drawer */}
            <Drawer
                open={detailTarget !== null}
                onOpenChange={(open) => !open && setDetailTarget(null)}
            >
                <DrawerContent className="max-h-[92vh]">
                    <DrawerHeader className="text-left">
                        <div className="flex items-center justify-between gap-2">
                            <DrawerTitle className="font-mono text-base">
                                {detailTarget?.invoice_number}
                            </DrawerTitle>
                            {detailTarget && (
                                <Badge
                                    variant={detailTarget.status === 'void' ? 'destructive' : 'secondary'}
                                    className={
                                        detailTarget.status === 'void'
                                            ? 'text-[10px]'
                                            : 'bg-primary/10 text-[10px] text-primary  '
                                    }
                                >
                                    {detailTarget.status === 'void' ? 'VOID' : 'Selesai'}
                                </Badge>
                            )}
                        </div>
                        {detailTarget && (
                            <p className="text-xs text-muted-foreground">
                                {formatDateTime(detailTarget.created_at)}
                            </p>
                        )}
                    </DrawerHeader>

                    {detailTarget && (
                        <div className="space-y-4 overflow-y-auto px-4 pb-4">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border bg-muted/25 p-3 text-xs">
                                <div>
                                    <p className="text-muted-foreground">Kasir</p>
                                    <p className="font-medium">{detailTarget.cashier_name ?? '-'}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Metode Bayar</p>
                                    <p className="font-medium">
                                        {getPaymentMethodLabel(detailTarget.payment_method)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Pelanggan</p>
                                    <p className="font-medium">
                                        {detailTarget.customer_name ?? 'Pelanggan Umum'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">No. WhatsApp</p>
                                    <p className="font-medium">{detailTarget.customer_phone ?? '-'}</p>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <p className="text-xs font-semibold text-muted-foreground">
                                    Rincian Item ({detailTarget.items_count} item ·{' '}
                                    {formatNumber(detailTarget.items_qty)} qty)
                                </p>
                                <div className="divide-y overflow-hidden rounded-xl border bg-card">
                                    {detailTarget.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-start justify-between gap-3 px-3 py-2.5 text-xs"
                                        >
                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                <p className="font-semibold">{item.product_name}</p>
                                                <p className="text-muted-foreground">
                                                    {formatNumber(item.qty)} {item.unit} ×{' '}
                                                    {formatRupiah(item.unit_price)}
                                                    {item.discount_amount > 0
                                                        ? ` · Diskon -${formatRupiah(item.discount_amount)}`
                                                        : ''}
                                                </p>
                                                {detailTarget.status === 'completed' && (
                                                    <p className="text-[11px] text-primary">
                                                        Margin {formatRupiah(item.margin_amount)}
                                                    </p>
                                                )}
                                            </div>
                                            <p className="shrink-0 font-semibold">
                                                {formatRupiah(item.subtotal)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5 rounded-xl border bg-muted/25 p-3.5 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span>{formatRupiah(detailTarget.subtotal)}</span>
                                </div>
                                {detailTarget.discount_amount > 0 && (
                                    <div className="flex justify-between text-primary">
                                        <span>
                                            Diskon
                                            {detailTarget.discount_type === 'percent'
                                                ? ` (${detailTarget.discount_value}%)`
                                                : ''}
                                        </span>
                                        <span>-{formatRupiah(detailTarget.discount_amount)}</span>
                                    </div>
                                )}
                                {detailTarget.tax_amount > 0 && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            Pajak ({detailTarget.tax_rate}%)
                                        </span>
                                        <span>{formatRupiah(detailTarget.tax_amount)}</span>
                                    </div>
                                )}
                                <Separator />
                                <div className="flex justify-between pt-0.5 text-sm font-bold">
                                    <span>Total</span>
                                    <span className="text-primary">
                                        {formatRupiah(detailTarget.total_amount)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Dibayar</span>
                                    <span>{formatRupiah(detailTarget.amount_paid)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Kembalian</span>
                                    <span>{formatRupiah(detailTarget.change_amount)}</span>
                                </div>
                                {detailTarget.status === 'completed' && (
                                    <>
                                        <Separator />
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">Total HPP</span>
                                            <span>{formatRupiah(detailTarget.total_cost)}</span>
                                        </div>
                                        <div className="flex justify-between font-semibold">
                                            <span>Laba Kotor</span>
                                            <span className="text-primary">
                                                {formatRupiah(detailTarget.gross_profit)}
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>

                            {detailTarget.notes && (
                                <div className="rounded-xl border bg-muted/20 p-3 text-xs">
                                    <p className="font-medium text-muted-foreground">Catatan</p>
                                    <p className="mt-0.5">{detailTarget.notes}</p>
                                </div>
                            )}

                            {detailTarget.status === 'void' && (
                                <div className="space-y-1 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                                    <p className="font-semibold">Transaksi Dibatalkan (Void)</p>
                                    <p>Alasan: {detailTarget.void_reason ?? '-'}</p>
                                    {detailTarget.voider_name && (
                                        <p>Oleh: {detailTarget.voider_name}</p>
                                    )}
                                    {detailTarget.voided_at && (
                                        <p>Waktu: {formatDateTime(detailTarget.voided_at)}</p>
                                    )}
                                </div>
                            )}

                            <DrawerFooter className="flex-row flex-wrap gap-2 px-0">
                                <Button
                                    variant="outline"
                                    className="h-10 flex-1 rounded-xl"
                                    onClick={() => {
                                        const target = detailTarget;
                                        setDetailTarget(null);
                                        setEditMetaTarget(target);
                                        setEditMetaForm({
                                            customer_name: target.customer_name ?? '',
                                            customer_phone: target.customer_phone ?? '',
                                            notes: target.notes ?? '',
                                        });
                                    }}
                                >
                                    <Pencil className="mr-1.5 size-4" />
                                    Edit Info
                                </Button>
                                <Button
                                    variant="outline"
                                    className="h-10 flex-1 rounded-xl"
                                    onClick={() => {
                                        const target = detailTarget;
                                        setDetailTarget(null);
                                        setReceiptTarget(target);
                                    }}
                                >
                                    <Printer className="mr-1.5 size-4" />
                                    Struk
                                </Button>
                                <Button
                                    asChild
                                    className="h-10 flex-1 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                                >
                                    <a
                                        href={buildWhatsAppUrl(
                                            detailTarget.customer_phone ?? '',
                                            `Struk ${tenant?.name ?? ''}\nNo: ${detailTarget.invoice_number}\nTotal: ${formatRupiah(detailTarget.total_amount)}\nTerima kasih telah berbelanja!`,
                                        )}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <MessageCircle className="mr-1.5 size-4" />
                                        Kirim WA
                                    </a>
                                </Button>
                                {detailTarget.status === 'completed' && (
                                    <Button
                                        variant="destructive"
                                        className="h-10 rounded-xl px-4"
                                        onClick={() => {
                                            const target = detailTarget;
                                            setDetailTarget(null);
                                            setVoidTarget(target);
                                            setVoidReason('');
                                        }}
                                    >
                                        <Ban className="mr-1 size-4" />
                                        Void
                                    </Button>
                                )}
                            </DrawerFooter>
                        </div>
                    )}
                </DrawerContent>
            </Drawer>

            {/* Edit Transaction Metadata Dialog */}
            <Dialog
                open={editMetaTarget !== null}
                onOpenChange={(open) => !open && setEditMetaTarget(null)}
            >
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>
                            Edit Info {editMetaTarget?.invoice_number}
                        </DialogTitle>
                    </DialogHeader>
                    <form
                        className="space-y-3"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!editMetaTarget) return;
                            router.put(
                                `/tenant/pos/${editMetaTarget.id}`,
                                {
                                    customer_name: editMetaForm.customer_name || null,
                                    customer_phone: editMetaForm.customer_phone || null,
                                    notes: editMetaForm.notes || null,
                                },
                                { onSuccess: () => setEditMetaTarget(null) },
                            );
                        }}
                    >
                        <p className="text-xs text-muted-foreground">
                            Item dan nominal dikunci demi akurasi stok & laporan. Gunakan{' '}
                            <span className="font-semibold text-destructive">Void</span> jika salah input barang atau harga.
                        </p>
                        <div className="space-y-1">
                            <Label className="text-xs">Nama Pelanggan</Label>
                            <Input
                                value={editMetaForm.customer_name}
                                onChange={(e) =>
                                    setEditMetaForm({ ...editMetaForm, customer_name: e.target.value })
                                }
                                placeholder="Pelanggan Umum"
                                className="h-10 rounded-xl"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">No. WhatsApp Pelanggan</Label>
                            <Input
                                value={editMetaForm.customer_phone}
                                onChange={(e) =>
                                    setEditMetaForm({ ...editMetaForm, customer_phone: e.target.value })
                                }
                                placeholder="0812..."
                                className="h-10 rounded-xl"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Catatan Transaksi</Label>
                            <Textarea
                                value={editMetaForm.notes}
                                onChange={(e) =>
                                    setEditMetaForm({ ...editMetaForm, notes: e.target.value })
                                }
                                rows={2}
                                className="rounded-xl"
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditMetaTarget(null)}
                            >
                                Batal
                            </Button>
                            <Button type="submit">Simpan</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Digital Receipt Dialog */}
            <Dialog
                open={receiptTarget !== null}
                onOpenChange={(open) => !open && setReceiptTarget(null)}
            >
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle className="text-center">{tenant?.name ?? 'Struk Digital'}</DialogTitle>
                    </DialogHeader>
                    {receiptTarget && (
                        <div className="space-y-3 font-mono text-xs">
                            <div className="text-center text-muted-foreground">
                                <p>{tenant?.address}</p>
                                <p>{receiptTarget.invoice_number}</p>
                                <p>{formatDateTime(receiptTarget.created_at)}</p>
                                {receiptTarget.cashier_name && (
                                    <p>Kasir: {receiptTarget.cashier_name}</p>
                                )}
                                {receiptTarget.customer_name && (
                                    <p>Pelanggan: {receiptTarget.customer_name}</p>
                                )}
                            </div>
                            <Separator />
                            <div className="space-y-1.5">
                                {receiptTarget.items.map((item) => (
                                    <div key={item.id} className="flex justify-between gap-2">
                                        <span>
                                            {item.product_name} ×{formatNumber(item.qty)}
                                        </span>
                                        <span>{formatRupiah(item.subtotal)}</span>
                                    </div>
                                ))}
                            </div>
                            <Separator />
                            <div className="space-y-1">
                                <div className="flex justify-between">
                                    <span>Subtotal</span>
                                    <span>{formatRupiah(receiptTarget.subtotal)}</span>
                                </div>
                                {receiptTarget.discount_amount > 0 && (
                                    <div className="flex justify-between">
                                        <span>Diskon</span>
                                        <span>-{formatRupiah(receiptTarget.discount_amount)}</span>
                                    </div>
                                )}
                                {receiptTarget.tax_amount > 0 && (
                                    <div className="flex justify-between">
                                        <span>Pajak ({receiptTarget.tax_rate}%)</span>
                                        <span>{formatRupiah(receiptTarget.tax_amount)}</span>
                                    </div>
                                )}
                                <Separator />
                                <div className="flex justify-between">
                                    <span>Total</span>
                                    <span className="font-bold">{formatRupiah(receiptTarget.total_amount)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Bayar ({getPaymentMethodLabel(receiptTarget.payment_method)})</span>
                                    <span>{formatRupiah(receiptTarget.amount_paid)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Kembali</span>
                                    <span>{formatRupiah(receiptTarget.change_amount)}</span>
                                </div>
                            </div>
                            <p className="pt-2 text-center text-muted-foreground">
                                {tenant?.receipt_footer ?? 'Terima kasih atas kunjungan Anda!'}
                            </p>
                        </div>
                    )}
                    <DialogFooter className="flex-col gap-2 sm:flex-row">
                        {receiptTarget && (
                            <Button asChild variant="outline" className="flex-1 rounded-xl">
                                <a href={`/tenant/pos/${receiptTarget.id}/receipt`}>
                                    <Printer className="mr-1.5 size-4" />
                                    Unduh Struk PDF
                                </a>
                            </Button>
                        )}
                        {receiptTarget && (
                            <Button
                                asChild
                                className="flex-1 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                <a
                                    href={buildWhatsAppUrl(
                                        receiptTarget.customer_phone ?? '',
                                        `Struk ${tenant?.name ?? ''}\nNo: ${receiptTarget.invoice_number}\nTotal: ${formatRupiah(receiptTarget.total_amount)}\nTerima kasih telah berbelanja!`,
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <MessageCircle className="mr-1.5 size-4" />
                                    Kirim WA
                                </a>
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Void Dialog */}
            <Dialog
                open={voidTarget !== null}
                onOpenChange={(open) => !open && setVoidTarget(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Batalkan Transaksi {voidTarget?.invoice_number}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2">
                        <Label>Alasan Pembatalan (Wajib)</Label>
                        <Textarea
                            value={voidReason}
                            onChange={(e) => setVoidReason(e.target.value)}
                            placeholder="Misal: Salah input qty, pelanggan batal..."
                            rows={3}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setVoidTarget(null)}>
                            Batal
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                if (!voidTarget) return;
                                router.post(
                                    `/tenant/pos/${voidTarget.id}/void`,
                                    { void_reason: voidReason },
                                    { onSuccess: () => setVoidTarget(null) },
                                );
                            }}
                        >
                            Void & Kembalikan Stok
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
