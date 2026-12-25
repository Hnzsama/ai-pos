<?php

namespace App\Services;

use App\Models\Product;
use App\Models\StockMovement;
use App\Models\StoreNotification;
use App\Models\Tenant;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class StockService
{
    /**
     * Adjust a product's stock inside a transaction and always write a stock_movements log.
     * Services do not hold stock and are safely ignored.
     */
    public function adjustStock(
        Product $product,
        float $qtyChange,
        string $type,
        float $unitCost = 0,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?string $notes = null,
        ?int $userId = null,
        string $costMethod = 'keep',
    ): ?StockMovement {
        if ($product->isService()) {
            return null;
        }

        return DB::transaction(function () use (
            $product,
            $qtyChange,
            $type,
            $unitCost,
            $referenceType,
            $referenceId,
            $notes,
            $userId,
            $costMethod,
        ): StockMovement {
            /** @var Product $locked */
            $locked = Product::withoutGlobalScopes()
                ->where('id', $product->id)
                ->lockForUpdate()
                ->firstOrFail();

            $before = (float) $locked->stock;
            $after = round($before + $qtyChange, 2);

            if ($after < 0 && in_array($type, [StockMovement::TYPE_SALE, StockMovement::TYPE_STOCK_OUT], true)) {
                throw new InvalidArgumentException("Stok {$locked->name} tidak mencukupi (sisa {$before} {$locked->unit}).");
            }

            $effectiveUnitCost = $unitCost > 0 ? $unitCost : (float) $locked->cost_price;

            if ($qtyChange > 0 && $type === StockMovement::TYPE_STOCK_IN && $unitCost > 0) {
                if ($costMethod === 'average') {
                    $existingValue = max(0, $before) * (float) $locked->cost_price;
                    $incomingValue = $qtyChange * $unitCost;
                    $totalQty = max(0, $before) + $qtyChange;
                    $locked->cost_price = $totalQty > 0 ? round(($existingValue + $incomingValue) / $totalQty, 2) : $unitCost;
                } elseif ($costMethod === 'last') {
                    $locked->cost_price = round($unitCost, 2);
                }
            }

            $locked->stock = $after;
            $locked->save();

            $movement = StockMovement::withoutGlobalScopes()->create([
                'tenant_id' => $locked->tenant_id,
                'product_id' => $locked->id,
                'type' => $type,
                'qty_change' => $qtyChange,
                'stock_before' => $before,
                'stock_after' => $after,
                'unit_cost' => $effectiveUnitCost,
                'total_cost' => round(abs($qtyChange) * $effectiveUnitCost, 2),
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'notes' => $notes,
                'created_by' => $userId,
            ]);

            $this->syncLowStockNotification($locked);

            return $movement;
        });
    }

    public function syncLowStockNotification(Product $product): void
    {
        if (! $product->isProduct() || ! $product->is_active) {
            return;
        }

        if ($product->stock <= $product->min_stock) {
            $exists = StoreNotification::withoutGlobalScopes()
                ->where('tenant_id', $product->tenant_id)
                ->where('product_id', $product->id)
                ->where('type', StoreNotification::TYPE_LOW_STOCK)
                ->where('is_read', false)
                ->exists();

            if (! $exists) {
                StoreNotification::withoutGlobalScopes()->create([
                    'tenant_id' => $product->tenant_id,
                    'type' => StoreNotification::TYPE_LOW_STOCK,
                    'title' => 'Stok Kritikal: '.$product->name,
                    'message' => sprintf(
                        'Sisa stok %.0f %s (minimum %.0f %s). Segera restock.',
                        $product->stock,
                        $product->unit,
                        $product->min_stock,
                        $product->unit,
                    ),
                    'product_id' => $product->id,
                    'is_read' => false,
                ]);
            }
        }
    }

    public function notifySubscriptionStatus(Tenant $tenant, string $title, string $message): void
    {
        StoreNotification::withoutGlobalScopes()->create([
            'tenant_id' => $tenant->id,
            'type' => StoreNotification::TYPE_SUBSCRIPTION,
            'title' => $title,
            'message' => $message,
            'is_read' => false,
        ]);
    }
}
