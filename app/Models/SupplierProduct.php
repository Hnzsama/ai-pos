<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

/**
 * @property int $id
 * @property int $supplier_profile_id
 * @property string $name
 * @property string|null $sku
 * @property string|null $category_name
 * @property string $unit
 * @property int $unit_qty
 * @property string|null $unit_note
 * @property float $price
 * @property int $min_order_qty
 * @property int $stock
 * @property string|null $image_path
 * @property string|null $description
 * @property bool $is_active
 */
#[Fillable([
    'supplier_profile_id',
    'name',
    'sku',
    'category_name',
    'unit',
    'unit_qty',
    'unit_note',
    'price',
    'min_order_qty',
    'stock',
    'image_path',
    'description',
    'is_active',
])]
class SupplierProduct extends Model
{
    use HasFactory;

    public const LOW_STOCK_THRESHOLD = 5;

    protected function casts(): array
    {
        return [
            'unit_qty' => 'integer',
            'price' => 'float',
            'min_order_qty' => 'integer',
            'stock' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<SupplierProfile, $this>
     */
    public function supplierProfile(): BelongsTo
    {
        return $this->belongsTo(SupplierProfile::class);
    }

    /**
     * @return HasMany<SupplierProductUnit, $this>
     */
    public function units(): HasMany
    {
        return $this->hasMany(SupplierProductUnit::class)->orderBy('unit_qty');
    }

    public function imageUrl(): ?string
    {
        return $this->image_path ? Storage::url($this->image_path) : null;
    }
}
