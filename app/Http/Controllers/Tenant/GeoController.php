<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class GeoController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $query = trim((string) $request->query('q', ''));
        if (mb_strlen($query) < 3) {
            return response()->json([]);
        }

        try {
            $response = Http::withHeaders([
                'User-Agent' => 'AI-POS-SaaS/1.0 (https://localhost)',
                'Accept-Language' => 'id,en',
            ])
                ->connectTimeout(5)
                ->timeout(8)
                ->get('https://nominatim.openstreetmap.org/search', [
                    'format' => 'json',
                    'limit' => 5,
                    'countrycodes' => 'id',
                    'q' => $query,
                ])
                ->throw()
                ->json();

            return response()->json(is_array($response) ? $response : []);
        } catch (ConnectionException|RequestException) {
            return response()->json([
                'message' => 'Gagal mencari alamat dari layanan peta.',
            ], 502);
        }
    }

    public function locate(): JsonResponse
    {
        try {
            $response = Http::connectTimeout(4)
                ->timeout(6)
                ->get('https://ipwho.is/')
                ->throw()
                ->json();

            if (
                is_array($response)
                && ($response['success'] ?? true) !== false
                && isset($response['latitude'], $response['longitude'])
            ) {
                return response()->json([
                    'latitude' => (float) $response['latitude'],
                    'longitude' => (float) $response['longitude'],
                    'city' => is_string($response['city'] ?? null) ? $response['city'] : null,
                ]);
            }
        } catch (ConnectionException|RequestException) {
            // Fall through to secondary provider.
        }

        try {
            $fallback = Http::connectTimeout(4)
                ->timeout(6)
                ->get('https://ipapi.co/json/')
                ->throw()
                ->json();

            if (is_array($fallback) && isset($fallback['latitude'], $fallback['longitude'])) {
                return response()->json([
                    'latitude' => (float) $fallback['latitude'],
                    'longitude' => (float) $fallback['longitude'],
                    'city' => is_string($fallback['city'] ?? null) ? $fallback['city'] : null,
                ]);
            }
        } catch (ConnectionException|RequestException) {
            // Both providers failed.
        }

        return response()->json([
            'message' => 'Lokasi jaringan tidak dapat dideteksi. Gunakan pencarian alamat.',
        ], 502);
    }
}
