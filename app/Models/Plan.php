<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'name',
    'slug',
    'target_role',
    'description',
    'price',
    'duration_days',
    'ai_quota',
    'features',
    'is_active',
    'sort_order',
])]
class Plan extends Model
{
    use HasFactory;

    public const ROLE_TENANT = 'tenant';

    public const ROLE_SUPPLIER = 'supplier';

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'duration_days' => 'integer',
            'ai_quota' => 'integer',
            'features' => 'array',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @param  Builder<Plan>  $query
     * @return Builder<Plan>
     */
    public function scopeForTenant(Builder $query): Builder
    {
        return $query->where('target_role', self::ROLE_TENANT);
    }

    /**
     * @param  Builder<Plan>  $query
     * @return Builder<Plan>
     */
    public function scopeForSupplier(Builder $query): Builder
    {
        return $query->where('target_role', self::ROLE_SUPPLIER);
    }

    /**
     * @return HasMany<Subscription, $this>
     */
    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    public function hasAiAccess(): bool
    {
        return $this->ai_quota === -1 || $this->ai_quota > 0;
    }
}
