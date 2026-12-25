<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int|null $supplier_profile_id
 * @property string $code
 * @property string $name
 * @property string $group
 * @property string $fee_type
 * @property float $fee_value
 * @property bool $is_active
 * @property int $sort_order
 */
#[Fillable([
    'supplier_profile_id',
    'code',
    'name',
    'group',
    'fee_type',
    'fee_value',
    'is_active',
    'sort_order',
])]
class PaymentMethod extends Model
{
    protected function casts(): array
    {
        return [
            'fee_value' => 'float',
            'is_active' => 'boolean',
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

    /**
     * @param  Builder<PaymentMethod>  $query
     * @return Builder<PaymentMethod>
     */
    public function scopePlatform(Builder $query): Builder
    {
        return $query->whereNull('supplier_profile_id')->orderBy('sort_order')->orderBy('name');
    }

    /**
     * @param  Builder<PaymentMethod>  $query
     * @return Builder<PaymentMethod>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function calculateFee(int $subtotal): int
    {
        if ($this->fee_type === 'percent') {
            return (int) ceil(($subtotal * (float) $this->fee_value) / 100);
        }

        return (int) round((float) $this->fee_value);
    }
}
