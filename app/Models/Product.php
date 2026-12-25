<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'tenant_id',
    'category_id',
    'supplier_id',
    'type',
    'name',
    'sku',
    'unit',
    'cost_price',
    'selling_price',
    'stock',
    'min_stock',
    'image_path',
    'is_active',
])]
class Product extends Model
{
    use BelongsToTenant, HasFactory;

    public const TYPE_PRODUCT = 'product';

    public const TYPE_SERVICE = 'service';

    protected function casts(): array
    {
        return [
            'cost_price' => 'float',
            'selling_price' => 'float',
            'stock' => 'float',
            'min_stock' => 'float',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * @return BelongsTo<Supplier, $this>
     */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    /**
     * @return HasMany<StockMovement, $this>
     */
    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    /**
     * @return HasMany<ProductUnit, $this>
     */
    public function units(): HasMany
    {
        return $this->hasMany(ProductUnit::class)->orderBy('conversion_qty');
    }

    public function isProduct(): bool
    {
        return $this->type === self::TYPE_PRODUCT;
    }

    public function isService(): bool
    {
        return $this->type === self::TYPE_SERVICE;
    }

    public function isLowStock(): bool
    {
        return $this->isProduct() && $this->is_active && $this->stock <= $this->min_stock;
    }

    public function marginAmount(): float
    {
        return round($this->selling_price - $this->cost_price, 2);
    }

    public function marginPercent(): float
    {
        if ($this->selling_price <= 0) {
            return 0.0;
        }

        return round((($this->selling_price - $this->cost_price) / $this->selling_price) * 100, 2);
    }
}
