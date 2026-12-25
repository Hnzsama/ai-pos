<?php

namespace App\Services;

use App\Ai\Exceptions\AiRequestException;
use App\Models\AiScanLog;
use App\Models\Product;
use App\Models\SupplierProduct;
use App\Models\SupplierProfile;
use App\Models\Tenant;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;

class AiVisionService
{
    public function provider(): string
    {
        $provider = config('ai.vision_provider', 'llamafile');

        return is_string($provider) && in_array($provider, ['llamafile', 'gemini', 'openai'], true)
            ? $provider
            : 'llamafile';
    }

    /**
     * Analyze a stock photo against the tenant's product catalog.
     *
     * @param  list<Product>  $catalogProducts
     * @return list<array{product_id: int|null, name: string, unit: string, qty: float, confidence: float, reason: string, is_new: bool, suggested_name: string|null, suggested_unit: string|null}>
     */
    public function recognizeStockImage(
        Tenant $tenant,
        int $userId,
        string $mode,
        string $imageBinary,
        string $mimeType,
        iterable $catalogProducts,
        ?string $storedImagePath = null,
    ): array {
        $startedAt = microtime(true);
        $provider = $this->provider();
        $catalog = [];

        foreach ($catalogProducts as $product) {
            if ($product->isProduct() && $product->is_active) {
                $catalog[] = [
                    'id' => $product->id,
                    'name' => $product->name,
                    'sku' => $product->sku,
                    'unit' => $product->unit,
                ];
            }
        }

        if ($catalog === []) {
            throw new AiRequestException('Belum ada produk barang aktif di katalog toko Anda untuk dicocokkan.');
        }

        $prompt = $this->buildPrompt($mode, $catalog);
        $base64Image = base64_encode($imageBinary);

        try {
            $rawText = match ($provider) {
                'gemini' => $this->callGemini($prompt, $base64Image, $mimeType),
                'openai' => $this->callOpenAi($prompt, $base64Image, $mimeType),
                default => $this->callLlamafile($prompt, $base64Image, $mimeType),
            };

            $detected = $this->parseDetectedItems($rawText, $catalog);
            $processingMs = (int) round((microtime(true) - $startedAt) * 1000);

            AiScanLog::withoutGlobalScopes()->create([
                'tenant_id' => $tenant->id,
                'user_id' => $userId,
                'mode' => $mode,
                'provider' => $provider,
                'image_path' => $storedImagePath,
                'detected_items' => $detected,
                'status' => AiScanLog::STATUS_SUCCESS,
                'processing_ms' => $processingMs,
            ]);

            return $detected;
        } catch (AiRequestException|ConnectionException|RequestException $exception) {
            $processingMs = (int) round((microtime(true) - $startedAt) * 1000);

            AiScanLog::withoutGlobalScopes()->create([
                'tenant_id' => $tenant->id,
                'user_id' => $userId,
                'mode' => $mode,
                'provider' => $provider,
                'image_path' => $storedImagePath,
                'detected_items' => [],
                'status' => AiScanLog::STATUS_FAILED,
                'error_message' => $exception->getMessage(),
                'processing_ms' => $processingMs,
            ]);

            throw new AiRequestException(
                'Gagal menganalisis gambar dengan AI ('.$provider.'): '.$exception->getMessage(),
                (int) $exception->getCode(),
                $exception,
            );
        }
    }

    /**
     * Analyze a stock-in photo against the supplier's wholesale product catalog.
     *
     * @param  iterable<SupplierProduct>  $catalogProducts
     * @return list<array{product_id: int|null, name: string, unit: string, qty: float, confidence: float, reason: string, is_new: bool, suggested_name: string|null, suggested_unit: string|null}>
     */
    public function recognizeSupplierStockImage(
        SupplierProfile $supplierProfile,
        int $userId,
        string $imageBinary,
        string $mimeType,
        iterable $catalogProducts,
        ?string $storedImagePath = null,
        string $mode = 'stock_in',
    ): array {
        $resolvedMode = $mode === 'stock_out' ? 'stock_out' : 'stock_in';
        $startedAt = microtime(true);
        $provider = $this->provider();
        $catalog = [];

        foreach ($catalogProducts as $product) {
            if ($product->is_active) {
                $catalog[] = [
                    'id' => $product->id,
                    'name' => $product->name,
                    'sku' => $product->sku,
                    'unit' => $product->unit,
                ];
            }
        }

        if ($catalog === []) {
            throw new AiRequestException('Belum ada produk aktif di katalog grosir Anda untuk dicocokkan.');
        }

        $prompt = $this->buildPrompt($resolvedMode, $catalog);
        $base64Image = base64_encode($imageBinary);

        try {
            $rawText = match ($provider) {
                'gemini' => $this->callGemini($prompt, $base64Image, $mimeType),
                'openai' => $this->callOpenAi($prompt, $base64Image, $mimeType),
                default => $this->callLlamafile($prompt, $base64Image, $mimeType),
            };

            $detected = $this->parseDetectedItems($rawText, $catalog);
            $processingMs = (int) round((microtime(true) - $startedAt) * 1000);

            AiScanLog::withoutGlobalScopes()->create([
                'tenant_id' => null,
                'supplier_profile_id' => $supplierProfile->id,
                'user_id' => $userId,
                'mode' => $resolvedMode,
                'provider' => $provider,
                'image_path' => $storedImagePath,
                'detected_items' => $detected,
                'status' => AiScanLog::STATUS_SUCCESS,
                'processing_ms' => $processingMs,
            ]);

            return $detected;
        } catch (AiRequestException|ConnectionException|RequestException $exception) {
            $processingMs = (int) round((microtime(true) - $startedAt) * 1000);

            AiScanLog::withoutGlobalScopes()->create([
                'tenant_id' => null,
                'supplier_profile_id' => $supplierProfile->id,
                'user_id' => $userId,
                'mode' => $resolvedMode,
                'provider' => $provider,
                'image_path' => $storedImagePath,
                'detected_items' => [],
                'status' => AiScanLog::STATUS_FAILED,
                'error_message' => $exception->getMessage(),
                'processing_ms' => $processingMs,
            ]);

            throw new AiRequestException(
                'Gagal menganalisis gambar dengan AI ('.$provider.'): '.$exception->getMessage(),
                (int) $exception->getCode(),
                $exception,
            );
        }
    }

    /**
     * @param  list<array{id: int, name: string, sku: string|null, unit: string}>  $catalog
     */
    private function buildPrompt(string $mode, array $catalog): string
    {
        $actionLabel = $mode === 'stock_out' ? 'barang keluar' : 'barang masuk';

        return <<<PROMPT
Anda adalah sistem OCR & pengenalan produk retail Indonesia untuk foto {$actionLabel}.
Baca merek dan nama produk yang TERTULIS JELAS pada kemasan barang di foto.

Balas HANYA dalam format JSON array valid tanpa markdown fence maupun teks tambahan:
[
  {"name": "Nama Merek & Produk yang Terbaca", "unit": "bungkus", "qty": 1, "confidence": 0.9, "reason": "Merek terbaca jelas di kemasan"}
]

Aturan ketat:
- Hanya laporkan produk/barang retail yang benar-benar terlihat jelas di foto.
- Tulis `name` sesuai merek/teks yang tertulis di kemasan (contoh singkat: jenis + merek).
- Jangan anggap wajah, orang, tangan, baju, atau latar belakang ruangan sebagai produk.
- `unit`: satuan wajar (`pcs`, `bungkus`, `botol`, `kaleng`, `kotak`, `sak`, `kg`).
- `qty`: angka positif perkiraan jumlah barang yang terlihat (minimal 1).
- `confidence`: antara 0.0 sampai 1.0.
- Jika tidak ada produk/barang terlihat jelas, balas `[]`.
PROMPT;
    }

    private function callGemini(string $prompt, string $base64Image, string $mimeType): string
    {
        $apiKey = config('ai.gemini.api_key');
        if (! is_string($apiKey) || $apiKey === '') {
            throw new AiRequestException('GEMINI_API_KEY belum dikonfigurasi di server.');
        }

        $model = is_string(config('ai.gemini.model')) ? config('ai.gemini.model') : 'gemini-2.0-flash';
        $baseUrl = rtrim(is_string(config('ai.gemini.base_url')) ? config('ai.gemini.base_url') : 'https://generativelanguage.googleapis.com/v1beta', '/');
        $timeout = is_numeric(config('ai.timeout')) ? (int) config('ai.timeout') : 120;

        $response = Http::baseUrl($baseUrl)
            ->connectTimeout(5)
            ->timeout($timeout)
            ->post("/models/{$model}:generateContent?key={$apiKey}", [
                'contents' => [
                    [
                        'parts' => [
                            ['text' => $prompt],
                            [
                                'inline_data' => [
                                    'mime_type' => $mimeType,
                                    'data' => $base64Image,
                                ],
                            ],
                        ],
                    ],
                ],
                'generationConfig' => [
                    'temperature' => 0.1,
                    'responseMimeType' => 'application/json',
                ],
            ])
            ->throw()
            ->json();

        $text = $response['candidates'][0]['content']['parts'][0]['text'] ?? null;
        if (! is_string($text)) {
            throw new AiRequestException('Respons Gemini Vision tidak valid.');
        }

        return $text;
    }

    private function callOpenAi(string $prompt, string $base64Image, string $mimeType): string
    {
        $apiKey = config('ai.openai.api_key');
        if (! is_string($apiKey) || $apiKey === '') {
            throw new AiRequestException('OPENAI_API_KEY belum dikonfigurasi di server.');
        }

        $model = is_string(config('ai.openai.model')) ? config('ai.openai.model') : 'gpt-4o-mini';
        $baseUrl = rtrim(is_string(config('ai.openai.base_url')) ? config('ai.openai.base_url') : 'https://api.openai.com/v1', '/');

        return $this->callOpenAiCompatible($baseUrl, $model, $apiKey, $prompt, $base64Image, $mimeType);
    }

    private function callLlamafile(string $prompt, string $base64Image, string $mimeType): string
    {
        $baseUrl = rtrim(is_string(config('ai.base_url')) ? config('ai.base_url') : 'http://127.0.0.1:8080', '/');
        $model = is_string(config('ai.model')) ? config('ai.model') : '';
        $apiKey = is_string(config('ai.api_key')) && config('ai.api_key') !== '' ? config('ai.api_key') : null;

        return $this->callOpenAiCompatible($baseUrl, $model, $apiKey, $prompt, $base64Image, $mimeType);
    }

    private function callOpenAiCompatible(
        string $baseUrl,
        string $model,
        ?string $apiKey,
        string $prompt,
        string $base64Image,
        string $mimeType,
    ): string {
        $timeout = is_numeric(config('ai.timeout')) ? (int) config('ai.timeout') : 120;
        $connectTimeout = is_numeric(config('ai.connect_timeout')) ? (int) config('ai.connect_timeout') : 5;

        $request = Http::baseUrl($baseUrl)
            ->acceptJson()
            ->asJson()
            ->connectTimeout($connectTimeout)
            ->timeout($timeout);

        if ($apiKey !== null && $apiKey !== '') {
            $request = $request->withToken($apiKey);
        }

        $data = $request->post('/v1/chat/completions', [
            'model' => $model,
            'temperature' => 0.1,
            'max_tokens' => 1024,
            'messages' => [
                [
                    'role' => 'user',
                    'content' => [
                        ['type' => 'text', 'text' => $prompt],
                        [
                            'type' => 'image_url',
                            'image_url' => [
                                'url' => "data:{$mimeType};base64,{$base64Image}",
                            ],
                        ],
                    ],
                ],
            ],
        ])->throw()->json();

        $content = $data['choices'][0]['message']['content'] ?? null;
        if (! is_string($content)) {
            throw new AiRequestException('Respons AI Vision tidak berisi konten.');
        }

        return $content;
    }

    /**
     * @param  list<array{id: int, name: string, sku: string|null, unit: string}>  $catalog
     * @return list<array{product_id: int|null, name: string, unit: string, qty: float, confidence: float, reason: string, is_new: bool, suggested_name: string|null, suggested_unit: string|null}>
     */
    private function parseDetectedItems(string $rawText, array $catalog): array
    {
        $cleaned = trim($rawText);
        $cleaned = preg_replace('/^```(?:json)?\s*/i', '', $cleaned) ?? $cleaned;
        $cleaned = preg_replace('/\s*```$/', '', $cleaned) ?? $cleaned;

        $decoded = json_decode($cleaned, true);

        if (! is_array($decoded)) {
            if (preg_match('/\[[\s\S]*\]/', $cleaned, $matches) === 1) {
                $decoded = json_decode($matches[0], true);
            }
        }

        if (! is_array($decoded)) {
            return [];
        }

        $catalogMap = [];
        foreach ($catalog as $item) {
            $catalogMap[$item['id']] = $item;
        }

        $results = [];
        foreach ($decoded as $entry) {
            if (! is_array($entry)) {
                continue;
            }

            $qty = isset($entry['qty']) && is_numeric($entry['qty']) ? max(1.0, (float) $entry['qty']) : 1.0;
            $confidence = isset($entry['confidence']) && is_numeric($entry['confidence'])
                ? max(0.0, min(1.0, (float) $entry['confidence']))
                : 0.7;
            $reason = isset($entry['reason']) && is_string($entry['reason']) ? $entry['reason'] : '';

            $rawName = '';
            if (isset($entry['name']) && is_string($entry['name']) && trim($entry['name']) !== '') {
                $rawName = trim($entry['name']);
            } elseif (isset($entry['suggested_name']) && is_string($entry['suggested_name']) && trim($entry['suggested_name']) !== '') {
                $rawName = trim($entry['suggested_name']);
            }

            if ($rawName === '') {
                $productId = isset($entry['product_id']) && is_numeric($entry['product_id'])
                    ? (int) $entry['product_id']
                    : null;

                if ($productId !== null && isset($catalogMap[$productId])) {
                    $results[] = [
                        'product_id' => $productId,
                        'name' => $catalogMap[$productId]['name'],
                        'unit' => $catalogMap[$productId]['unit'],
                        'qty' => round($qty, 2),
                        'confidence' => round($confidence, 2),
                        'reason' => $reason,
                        'is_new' => false,
                        'suggested_name' => null,
                        'suggested_unit' => null,
                    ];
                }

                continue;
            }

            $matched = $this->matchCatalogProduct($rawName, $catalog);

            if ($matched !== null) {
                $results[] = [
                    'product_id' => $matched['id'],
                    'name' => $matched['name'],
                    'unit' => $matched['unit'],
                    'qty' => round($qty, 2),
                    'confidence' => round($confidence, 2),
                    'reason' => $reason !== '' ? $reason : "Cocok dengan katalog ({$rawName})",
                    'is_new' => false,
                    'suggested_name' => null,
                    'suggested_unit' => null,
                ];

                continue;
            }

            $suggestedUnit = 'pcs';
            if (isset($entry['unit']) && is_string($entry['unit']) && trim($entry['unit']) !== '') {
                $suggestedUnit = trim($entry['unit']);
            } elseif (isset($entry['suggested_unit']) && is_string($entry['suggested_unit']) && trim($entry['suggested_unit']) !== '') {
                $suggestedUnit = trim($entry['suggested_unit']);
            }

            $results[] = [
                'product_id' => null,
                'name' => $rawName,
                'unit' => $suggestedUnit,
                'qty' => round($qty, 2),
                'confidence' => round($confidence, 2),
                'reason' => $reason,
                'is_new' => true,
                'suggested_name' => $rawName,
                'suggested_unit' => $suggestedUnit,
            ];
        }

        return $results;
    }

    /**
     * Match a detected product name against the store catalog without forcing generic category matches.
     *
     * @param  list<array{id: int, name: string, sku: string|null, unit: string}>  $catalog
     * @return array{id: int, name: string, sku: string|null, unit: string}|null
     */
    private function matchCatalogProduct(string $detectedName, array $catalog): ?array
    {
        $normalizedDetected = $this->normalizeText($detectedName);
        if ($normalizedDetected === '') {
            return null;
        }

        $detectedTokens = $this->extractDistinctiveTokens($normalizedDetected);

        $bestMatch = null;
        $bestScore = 0;

        foreach ($catalog as $item) {
            $normalizedCatalog = $this->normalizeText($item['name']);
            $normalizedSku = $item['sku'] !== null ? $this->normalizeText($item['sku']) : '';

            if ($normalizedDetected === $normalizedCatalog || ($normalizedSku !== '' && $normalizedDetected === $normalizedSku)) {
                return $item;
            }

            $catalogTokens = $this->extractDistinctiveTokens($normalizedCatalog);
            if ($detectedTokens === [] || $catalogTokens === []) {
                continue;
            }

            $overlap = array_intersect($detectedTokens, $catalogTokens);
            $score = count($overlap);

            if ($score > $bestScore) {
                $bestScore = $score;
                $bestMatch = $item;
            }
        }

        return $bestScore >= 1 ? $bestMatch : null;
    }

    private function normalizeText(string $value): string
    {
        $lower = mb_strtolower(trim($value));
        $clean = preg_replace('/[^a-z0-9\s]/u', ' ', $lower) ?? $lower;

        return trim(preg_replace('/\s+/', ' ', $clean) ?? $clean);
    }

    /**
     * Extract brand/distinctive tokens while ignoring generic product category & unit words.
     *
     * @return list<string>
     */
    private function extractDistinctiveTokens(string $normalized): array
    {
        static $stopWords = [
            'rokok', 'tisu', 'tissue', 'air', 'mineral', 'minyak', 'goreng',
            'beras', 'premium', 'gula', 'pasir', 'kopi', 'susu', 'keripik',
            'teh', 'botol', 'kaleng', 'bungkus', 'kotak', 'pcs', 'sak',
            'kg', 'gr', 'gram', 'ml', 'liter', 'pack', 'box', 'renteng',
            'dus', 'rasa', 'original', 'classic', 'kecil', 'besar', 'isi',
            'dan', 'the', 'of', 'produk', 'barang', 'merek', 'brand', 'jasa',
        ];

        $tokens = array_filter(
            explode(' ', $normalized),
            static fn (string $token): bool => mb_strlen($token) >= 3 && ! in_array($token, $stopWords, true),
        );

        return array_values(array_unique($tokens));
    }
}
