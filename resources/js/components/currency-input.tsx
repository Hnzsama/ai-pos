import * as React from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type CurrencyInputProps = Omit<
    React.ComponentProps<typeof Input>,
    'type' | 'value' | 'onChange' | 'inputMode'
> & {
    value: string | number;
    onValueChange: (rawValue: string) => void;
    allowEmpty?: boolean;
};

const idFormatter = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
});

function formatDigits(value: string | number, allowEmpty: boolean): string {
    const raw = String(value ?? '').replace(/\D+/g, '');
    if (raw === '') {
        return allowEmpty ? '' : '0';
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
        return allowEmpty ? '' : '0';
    }
    return idFormatter.format(parsed);
}

export function CurrencyInput({
    value,
    onValueChange,
    allowEmpty = false,
    className,
    placeholder = '0',
    ...props
}: CurrencyInputProps) {
    const displayValue = formatDigits(value, allowEmpty);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const digits = e.target.value.replace(/\D+/g, '');
        if (digits === '') {
            onValueChange(allowEmpty ? '' : '0');
            return;
        }
        onValueChange(String(Number(digits)));
    };

    return (
        <Input
            {...props}
            type="text"
            inputMode="numeric"
            value={displayValue}
            onChange={handleChange}
            placeholder={placeholder}
            className={cn('tabular-nums', className)}
        />
    );
}
