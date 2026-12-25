<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['tenant_id', 'name', 'is_system', 'system_key'])]
class ExpenseCategory extends Model
{
    use BelongsToTenant, HasFactory;

    public const SYSTEM_PURCHASE_ORDER = 'purchase_order';

    public const SYSTEM_PURCHASE_ORDER_NAME = 'Pembelian PO Supplier';

    protected function casts(): array
    {
        return [
            'is_system' => 'boolean',
        ];
    }

    /**
     * @return HasMany<Expense, $this>
     */
    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    public static function purchaseOrderCategoryFor(int $tenantId): self
    {
        return self::withoutGlobalScopes()->firstOrCreate(
            [
                'tenant_id' => $tenantId,
                'system_key' => self::SYSTEM_PURCHASE_ORDER,
            ],
            [
                'name' => self::SYSTEM_PURCHASE_ORDER_NAME,
                'is_system' => true,
            ],
        );
    }
}
