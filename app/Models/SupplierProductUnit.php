<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'supplier_product_id',
    'unit',
    'unit_qty',
    'unit_note',
    'price',
])]
class SupplierProductUnit extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'unit_qty' => 'integer',
            'price' => 'float',
        ];
    }

    /**
     * @return BelongsTo<SupplierProduct, $this>
     */
    public function supplierProduct(): BelongsTo
    {
        return $this->belongsTo(SupplierProduct::class);
    }
}
