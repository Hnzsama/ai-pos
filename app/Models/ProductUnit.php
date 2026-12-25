<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'product_id',
    'unit',
    'conversion_qty',
    'selling_price',
    'sku',
])]
class ProductUnit extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'conversion_qty' => 'float',
            'selling_price' => 'float',
        ];
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
