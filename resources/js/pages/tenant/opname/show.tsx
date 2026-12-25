import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Save } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatNumber, formatRupiah } from '@/lib/format';

type OpnameItem = {
    id: number;
    product_id: number;
    product_name: string;
    unit: string;
    system_stock: number;
    physical_stock: number;
    difference: number;
    unit_cost: number;
    difference_value: number;
    reason: string | null;
};

type Props = {
    opname: {
        id: number;
        code: string;
        category_name: string;
        status: 'draft' | 'finalized';
        notes: string | null;
        total_difference_value: number;
        items: OpnameItem[];
    };
};

export default function TenantOpnameShow({ opname }: Props) {
    const [items, setItems] = useState<OpnameItem[]>(opname.items);
    const isDraft = opname.status === 'draft';

    const updateItem = (id: number, field: 'physical_stock' | 'reason', value: string) => {
        setItems((prev) =>
            prev.map((item) => {
                if (item.id !== id) return item;
                if (field === 'physical_stock') {
                    const phys = Number(value || 0);
                    const diff = phys - item.system_stock;
                    return {
                        ...item,
                        physical_stock: phys,
                        difference: diff,
                        difference_value: diff * item.unit_cost,
                    };
                }
                return { ...item, reason: value };
            }),
        );
    };

    const totalDiff = items.reduce((acc, item) => acc + item.difference_value, 0);

    const saveDraft = () => {
        router.put(`/tenant/opname/${opname.id}`, {
            notes: opname.notes,
            items: items.map((i) => ({
                id: i.id,
                physical_stock: i.physical_stock,
                reason: i.reason ?? '',
            })),
        });
    };

    const finalize = () => {
        router.put(
            `/tenant/opname/${opname.id}`,
            {
                notes: opname.notes,
                items: items.map((i) => ({
                    id: i.id,
                    physical_stock: i.physical_stock,
                    reason: i.reason ?? '',
                })),
            },
            {
                onSuccess: () => {
                    router.post(`/tenant/opname/${opname.id}/finalize`);
                },
            },
        );
    };

    return (
        <>
            <Head title={`Opname ${opname.code}`} />
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <Button asChild variant="outline" size="icon" className="size-10">
                            <Link href="/tenant/opname">
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-lg font-bold sm:text-xl">{opname.code}</h1>
                                <Badge variant={isDraft ? 'secondary' : 'default'}>
                                    {isDraft ? 'Draft' : 'Final'}
                                </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {opname.category_name} · Total Selisih: {formatRupiah(totalDiff)}
                            </p>
                        </div>
                    </div>
                    {isDraft && (
                        <div className="flex w-full gap-2 sm:w-auto">
                            <Button variant="outline" className="h-11 flex-1 sm:flex-none" onClick={saveDraft}>
                                <Save className="mr-1.5 size-4" />
                                Simpan Draft
                            </Button>
                            <Button className="h-11 flex-1 sm:flex-none" onClick={finalize}>
                                <CheckCircle2 className="mr-1.5 size-4" />
                                Finalize
                            </Button>
                        </div>
                    )}
                </div>

                <div className="divide-y overflow-hidden rounded-xl border bg-card">
                    {items.map((item) => (
                        <div key={item.id} className="space-y-2.5 p-3.5">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold">{item.product_name}</p>
                                    <p className="text-xs text-muted-foreground">
                                        Sistem: {formatNumber(item.system_stock)} {item.unit} · HPP {formatRupiah(item.unit_cost)}
                                    </p>
                                </div>
                                <Badge
                                    variant={
                                        item.difference === 0
                                            ? 'outline'
                                            : item.difference > 0
                                              ? 'default'
                                              : 'destructive'
                                    }
                                    className="shrink-0 text-[10px]"
                                >
                                    {item.difference > 0 ? `+${item.difference}` : item.difference} {item.unit}
                                </Badge>
                            </div>
                            <div className="grid gap-2.5 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">Stok Fisik</Label>
                                    <Input
                                        type="number"
                                        disabled={!isDraft}
                                        value={item.physical_stock}
                                        onChange={(e) =>
                                            updateItem(item.id, 'physical_stock', e.target.value)
                                        }
                                        className="h-9 rounded-lg text-sm"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[11px] text-muted-foreground">Alasan Selisih</Label>
                                    <Input
                                        disabled={!isDraft}
                                        value={item.reason ?? ''}
                                        onChange={(e) =>
                                            updateItem(item.id, 'reason', e.target.value)
                                        }
                                        placeholder="Rusak / hilang / salah hitung..."
                                        className="h-9 rounded-lg text-sm"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}
