<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'transaction_id',
    'product_id',
    'product_unit_id',
    'product_name',
    'product_type',
    'unit',
    'qty',
    'conversion_qty',
    'unit_cost',
    'unit_price',
    'discount_type',
    'discount_value',
    'discount_amount',
    'subtotal',
    'total_cost',
    'margin_amount',
])]
class TransactionItem extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'qty' => 'float',
            'conversion_qty' => 'float',
            'unit_cost' => 'float',
            'unit_price' => 'float',
            'discount_value' => 'float',
            'discount_amount' => 'float',
            'subtotal' => 'float',
            'total_cost' => 'float',
            'margin_amount' => 'float',
        ];
    }

    /**
     * @return BelongsTo<Transaction, $this>
     */
    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
