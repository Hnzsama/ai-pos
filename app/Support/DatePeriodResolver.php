<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DatePeriodResolver
{
    /**
     * Resolve a period preset and optional custom date range from a request.
     *
     * @return array{period: string, from: Carbon|null, to: Carbon|null, from_date: string, to_date: string}
     */
    public static function resolve(Request $request, string $default = 'month'): array
    {
        $period = (string) $request->query('period', $default);
        $allowed = ['all', 'today', 'week', 'month', 'year', 'custom'];

        if (! in_array($period, $allowed, true)) {
            $period = $default;
        }

        if ($period === 'all') {
            return [
                'period' => 'all',
                'from' => null,
                'to' => null,
                'from_date' => '',
                'to_date' => '',
            ];
        }

        $now = now();

        if ($period === 'custom') {
            $fromRaw = (string) $request->query('from', '');
            $toRaw = (string) $request->query('to', '');
            $from = $fromRaw !== '' ? Carbon::parse($fromRaw)->startOfDay() : $now->copy()->startOfMonth();
            $to = $toRaw !== '' ? Carbon::parse($toRaw)->endOfDay() : $from->copy()->endOfDay();

            if ($to->lt($from)) {
                [$from, $to] = [$to->copy()->startOfDay(), $from->copy()->endOfDay()];
            }

            return [
                'period' => 'custom',
                'from' => $from,
                'to' => $to,
                'from_date' => $from->toDateString(),
                'to_date' => $to->toDateString(),
            ];
        }

        [$from, $to] = match ($period) {
            'today' => [$now->copy()->startOfDay(), $now->copy()->endOfDay()],
            'week' => [$now->copy()->startOfWeek(), $now->copy()->endOfWeek()],
            'year' => [$now->copy()->startOfYear(), $now->copy()->endOfYear()],
            default => [$now->copy()->startOfMonth(), $now->copy()->endOfMonth()],
        };

        return [
            'period' => $period,
            'from' => $from,
            'to' => $to,
            'from_date' => $from->toDateString(),
            'to_date' => $to->toDateString(),
        ];
    }
}
