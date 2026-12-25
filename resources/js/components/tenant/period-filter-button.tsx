import { Calendar as CalendarIcon, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

export type PeriodPreset = 'all' | 'today' | 'week' | 'month' | 'year' | 'custom';

type Props = {
    period: string;
    from: string;
    to: string;
    onApply: (next: { period: PeriodPreset; from?: string; to?: string }) => void;
    variant?: 'default' | 'onTeal';
    includeAll?: boolean;
};

const presets: Array<{ value: Exclude<PeriodPreset, 'custom'>; label: string }> = [
    { value: 'today', label: 'Hari Ini' },
    { value: 'week', label: 'Minggu Ini' },
    { value: 'month', label: 'Bulan Ini' },
    { value: 'year', label: 'Tahun Ini' },
];

function toDate(value: string): Date | undefined {
    if (!value) return undefined;
    const [y, m, d] = value.split('-').map(Number);
    if (!y || !m || !d) return undefined;
    return new Date(y, m - 1, d);
}

function toIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function formatShort(value: string): string {
    const dt = toDate(value);
    if (!dt) return value;
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
    }).format(dt);
}

export function PeriodFilterButton({
    period,
    from,
    to,
    onApply,
    variant = 'default',
    includeAll = false,
}: Props) {
    const [open, setOpen] = useState(false);
    const [range, setRange] = useState<DateRange | undefined>(() => ({
        from: toDate(from),
        to: toDate(to),
    }));

    const activeLabel =
        period === 'all'
            ? 'Semua Waktu'
            : period === 'custom'
              ? `${formatShort(from)} – ${formatShort(to)}`
              : (presets.find((p) => p.value === period)?.label ?? 'Hari Ini');

    const selectPreset = (preset: Exclude<PeriodPreset, 'custom'>) => {
        setOpen(false);
        onApply({ period: preset });
    };

    const applyCustomRange = () => {
        if (!range?.from) return;
        const start = toIsoDate(range.from);
        const end = toIsoDate(range.to ?? range.from);
        setOpen(false);
        onApply({ period: 'custom', from: start, to: end });
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    size="sm"
                    variant={variant === 'onTeal' ? 'ghost' : 'outline'}
                    className={cn(
                        'h-9 gap-1.5 rounded-xl px-3 text-xs font-medium',
                        variant === 'onTeal'
                            ? 'bg-white/15 text-white hover:bg-white/25 hover:text-white'
                            : 'bg-background',
                    )}
                >
                    <CalendarIcon className="size-3.5" />
                    <span className="truncate">{activeLabel}</span>
                    <ChevronDown className="size-3.5 opacity-75" />
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-auto p-3">
                <div className="space-y-3">
                    {includeAll && (
                        <Button
                            type="button"
                            size="sm"
                            variant={period === 'all' ? 'default' : 'outline'}
                            className={cn(
                                'h-8 w-full rounded-lg text-xs',
                                period === 'all' &&
                                    'bg-primary text-primary-foreground hover:bg-primary/90',
                            )}
                            onClick={() => selectPreset('all')}
                        >
                            Semua Waktu
                        </Button>
                    )}
                    <div className="grid grid-cols-2 gap-1.5">
                        {presets.map((item) => (
                            <Button
                                key={item.value}
                                type="button"
                                size="sm"
                                variant={period === item.value ? 'default' : 'outline'}
                                className={cn(
                                    'h-8 rounded-lg text-xs',
                                    period === item.value &&
                                        'bg-primary text-primary-foreground hover:bg-primary/90',
                                )}
                                onClick={() => selectPreset(item.value)}
                            >
                                {item.label}
                            </Button>
                        ))}
                    </div>

                    <Separator />

                    <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">
                            Pilih Rentang Tanggal
                        </p>
                        <Calendar
                            mode="range"
                            selected={range}
                            onSelect={setRange}
                            numberOfMonths={1}
                            className="rounded-lg border p-2"
                        />
                        <Button
                            type="button"
                            size="sm"
                            disabled={!range?.from}
                            className="h-9 w-full rounded-lg bg-primary text-xs text-primary-foreground hover:bg-primary/90"
                            onClick={applyCustomRange}
                        >
                            Terapkan Rentang
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
