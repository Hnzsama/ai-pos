<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $supplier_profile_id
 * @property float $min_km
 * @property float|null $max_km
 * @property int $price
 * @property string|null $label
 * @property int $sort_order
 */
#[Fillable([
    'supplier_profile_id',
    'min_km',
    'max_km',
    'price',
    'label',
    'sort_order',
])]
class SupplierShippingRate extends Model
{
    protected function casts(): array
    {
        return [
            'min_km' => 'float',
            'max_km' => 'float',
            'price' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<SupplierProfile, $this>
     */
    public function supplierProfile(): BelongsTo
    {
        return $this->belongsTo(SupplierProfile::class);
    }

    public function rangeLabel(): string
    {
        $min = rtrim(rtrim(number_format((float) $this->min_km, 2, ',', '.'), '0'), ',');
        if ($this->max_km === null) {
            return "> {$min} km";
        }
        $max = rtrim(rtrim(number_format((float) $this->max_km, 2, ',', '.'), '0'), ',');

        return "{$min}–{$max} km";
    }
}
