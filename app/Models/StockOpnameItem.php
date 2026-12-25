<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'stock_opname_id',
    'product_id',
    'system_stock',
    'physical_stock',
    'difference',
    'unit_cost',
    'difference_value',
    'reason',
])]
class StockOpnameItem extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'system_stock' => 'float',
            'physical_stock' => 'float',
            'difference' => 'float',
            'unit_cost' => 'float',
            'difference_value' => 'float',
        ];
    }

    /**
     * @return BelongsTo<StockOpname, $this>
     */
    public function stockOpname(): BelongsTo
    {
        return $this->belongsTo(StockOpname::class);
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
