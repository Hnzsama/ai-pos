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
    'invoice_number',
    'user_id',
    'customer_name',
    'customer_phone',
    'subtotal',
    'discount_type',
    'discount_value',
    'discount_amount',
    'tax_rate',
    'tax_amount',
    'total_amount',
    'total_cost',
    'gross_profit',
    'payment_method',
    'amount_paid',
    'change_amount',
    'status',
    'void_reason',
    'voided_by',
    'voided_at',
    'notes',
])]
class Transaction extends Model
{
    use BelongsToTenant, HasFactory;

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_VOID = 'void';

    protected function casts(): array
    {
        return [
            'subtotal' => 'float',
            'discount_value' => 'float',
            'discount_amount' => 'float',
            'tax_rate' => 'float',
            'tax_amount' => 'float',
            'total_amount' => 'float',
            'total_cost' => 'float',
            'gross_profit' => 'float',
            'amount_paid' => 'float',
            'change_amount' => 'float',
            'voided_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function voider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'voided_by');
    }

    /**
     * @return HasMany<TransactionItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }
}
