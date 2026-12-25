<?php

namespace App\Services;

use App\Models\SupplierProfile;
use App\Models\SupplierShippingRate;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

class ShippingCalculatorService
{
    public const BASE_FEE = 10000;

    public const INCLUDED_KM = 2.0;

    public const PER_KM_RATE = 2500;

    /**
     * Calculate shipping distance and cost between supplier and tenant coordinates.
     * Uses open-source OSRM routing API (no API key required) with Haversine fallback.
     *
     * @return array{
     *     distance_km: float|null,
     *     duration_min: int|null,
     *     shipping_cost: float,
     *     method: string,
     *     source: 'osrm'|'haversine'|'flat',
     *     breakdown: string
     * }
     */
    public function calculate(
        ?float $fromLat,
        ?float $fromLng,
        ?float $toLat,
        ?float $toLng,
        ?SupplierProfile $supplier = null,
    ): array {
        if ($fromLat === null || $fromLng === null || $toLat === null || $toLng === null) {
            return [
                'distance_km' => null,
                'duration_min' => null,
                'shipping_cost' => self::BASE_FEE,
                'method' => 'Tarif Dasar (Koordinat belum lengkap)',
                'source' => 'flat',
                'breakdown' => 'Koordinat toko/supplier belum diatur — menggunakan tarif dasar Rp 10.000.',
            ];
        }

        $route = $this->fetchOsrmRoute($fromLat, $fromLng, $toLat, $toLng);

        if ($route !== null) {
            $distanceKm = $route['distance_km'];
            $durationMin = $route['duration_min'];
            $source = 'osrm';
            $method = 'OSRM Kurir Grosir';
        } else {
            $straightKm = $this->haversineKm($fromLat, $fromLng, $toLat, $toLng);
            // Multiply by 1.25 to approximate road distance from straight-line distance
            $distanceKm = round($straightKm * 1.25, 2);
            $durationMin = max(5, (int) round($distanceKm * 2.5));
            $source = 'haversine';
            $method = 'Estimasi Jarak (Fallback)';
        }

        // Check custom supplier shipping rate tiers first
        if ($supplier !== null) {
            $rates = $supplier->relationLoaded('shippingRates')
                ? $supplier->shippingRates
                : $supplier->shippingRates()->get();

            if ($rates->isNotEmpty()) {
                /** @var SupplierShippingRate|null $matched */
                $matched = $rates->first(function (SupplierShippingRate $rate) use ($distanceKm): bool {
                    $meetsMin = $distanceKm >= (float) $rate->min_km;
                    $meetsMax = $rate->max_km === null || $distanceKm <= (float) $rate->max_km;

                    return $meetsMin && $meetsMax;
                });

                if ($matched === null) {
                    $matched = $rates->sortByDesc('min_km')->first();
                }

                if ($matched !== null) {
                    $price = (float) $matched->price;
                    $tierText = $matched->label
                        ? "{$matched->label} ({$matched->rangeLabel()})"
                        : "Rentang {$matched->rangeLabel()}";

                    return [
                        'distance_km' => $distanceKm,
                        'duration_min' => $durationMin,
                        'shipping_cost' => $price,
                        'method' => $price === 0.0 ? 'Gratis Ongkir (Tarif Supplier)' : 'Tarif Supplier',
                        'source' => $source,
                        'breakdown' => $price === 0.0
                            ? "Gratis ongkir · {$tierText}"
                            : "Tarif supplier · {$tierText}",
                    ];
                }
            }
        }

        $cost = $this->costForDistance($distanceKm);
        $extraKm = max(0, $distanceKm - self::INCLUDED_KM);
        $breakdown = $extraKm > 0
            ? sprintf(
                'Dasar Rp %s (%.0f km pertama) + %.2f km × Rp %s/km',
                number_format(self::BASE_FEE, 0, ',', '.'),
                self::INCLUDED_KM,
                $extraKm,
                number_format(self::PER_KM_RATE, 0, ',', '.'),
            )
            : sprintf(
                'Tarif dasar Rp %s (jarak ≤ %.0f km)',
                number_format(self::BASE_FEE, 0, ',', '.'),
                self::INCLUDED_KM,
            );

        return [
            'distance_km' => $distanceKm,
            'duration_min' => $durationMin,
            'shipping_cost' => $cost,
            'method' => $method,
            'source' => $source,
            'breakdown' => $breakdown,
        ];
    }

    public function costForDistance(float $distanceKm): float
    {
        if ($distanceKm <= self::INCLUDED_KM) {
            return (float) self::BASE_FEE;
        }

        $extraKm = $distanceKm - self::INCLUDED_KM;
        $raw = self::BASE_FEE + ($extraKm * self::PER_KM_RATE);

        // Round up to nearest Rp 1.000
        return (float) (ceil($raw / 1000) * 1000);
    }

    /**
     * @return array{distance_km: float, duration_min: int}|null
     */
    private function fetchOsrmRoute(float $fromLat, float $fromLng, float $toLat, float $toLng): ?array
    {
        $cacheKey = sprintf(
            'osrm_route_%s_%s_%s_%s',
            round($fromLat, 4),
            round($fromLng, 4),
            round($toLat, 4),
            round($toLng, 4),
        );

        return Cache::remember($cacheKey, now()->addHours(12), function () use ($fromLat, $fromLng, $toLat, $toLng): ?array {
            $url = sprintf(
                'https://router.project-osrm.org/route/v1/driving/%F,%F;%F,%F?overview=false',
                $fromLng,
                $fromLat,
                $toLng,
                $toLat,
            );

            try {
                $response = Http::timeout(3)
                    ->withUserAgent('AI-POS-SaaS/1.0')
                    ->get($url);

                if (! $response->successful()) {
                    return null;
                }

                $data = $response->json();
                $route = $data['routes'][0] ?? null;

                if (! is_array($route) || ! isset($route['distance'])) {
                    return null;
                }

                $distanceKm = round(((float) $route['distance']) / 1000, 2);
                $durationMin = max(1, (int) round(((float) ($route['duration'] ?? 0)) / 60));

                return [
                    'distance_km' => $distanceKm,
                    'duration_min' => $durationMin,
                ];
            } catch (Throwable) {
                return null;
            }
        });
    }

    private function haversineKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earthRadiusKm = 6371.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return $earthRadiusKm * $c;
    }
}
