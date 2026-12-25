<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\SupplierProfile;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user as a tenant store or supplier account.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        $accountType = ($input['account_type'] ?? User::ROLE_TENANT) === User::ROLE_SUPPLIER
            ? User::ROLE_SUPPLIER
            : User::ROLE_TENANT;

        $rules = [
            'account_type' => ['nullable', Rule::in([User::ROLE_TENANT, User::ROLE_SUPPLIER])],
            'phone' => ['nullable', 'string', 'max:30'],
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
        ];

        if ($accountType === User::ROLE_SUPPLIER) {
            $rules['business_name'] = ['required', 'string', 'max:150'];
            $rules['supplier_type'] = ['nullable', 'string', 'max:100'];
        } else {
            $rules['store_name'] = ['required', 'string', 'max:150'];
        }

        Validator::make($input, $rules)->validate();

        return DB::transaction(function () use ($input, $accountType): User {
            $phone = isset($input['phone']) && trim($input['phone']) !== '' ? trim($input['phone']) : null;

            if ($accountType === User::ROLE_SUPPLIER) {
                $businessName = trim($input['business_name']);
                $supplierProfile = SupplierProfile::query()->create([
                    'name' => $businessName,
                    'slug' => Str::slug($businessName).'-'.Str::lower(Str::random(5)),
                    'pic_name' => $input['name'],
                    'whatsapp' => $phone,
                    'email' => $input['email'],
                    'supplier_type' => isset($input['supplier_type']) && trim($input['supplier_type']) !== ''
                        ? trim($input['supplier_type'])
                        : 'Umum',
                    'is_active' => true,
                ]);

                return User::create([
                    'name' => $input['name'],
                    'email' => $input['email'],
                    'password' => $input['password'],
                    'role' => User::ROLE_SUPPLIER,
                    'supplier_profile_id' => $supplierProfile->id,
                    'is_active' => true,
                ]);
            }

            $storeName = trim($input['store_name']);
            $tenant = Tenant::query()->create([
                'name' => $storeName,
                'slug' => Str::slug($storeName).'-'.Str::lower(Str::random(5)),
                'owner_name' => $input['name'],
                'phone' => $phone,
                'email' => $input['email'],
                'is_active' => true,
            ]);

            $freePlan = Plan::query()->where('slug', 'basic')->first();
            if ($freePlan !== null) {
                Subscription::query()->create([
                    'tenant_id' => $tenant->id,
                    'plan_id' => $freePlan->id,
                    'status' => Subscription::STATUS_ACTIVE,
                    'amount_paid' => 0,
                    'starts_at' => now(),
                    'ends_at' => now()->addDays($freePlan->duration_days),
                    'ai_quota_limit' => $freePlan->ai_quota,
                    'ai_quota_used' => 0,
                    'approved_at' => now(),
                ]);
            }

            return User::create([
                'name' => $input['name'],
                'email' => $input['email'],
                'password' => $input['password'],
                'role' => User::ROLE_TENANT,
                'tenant_id' => $tenant->id,
                'is_active' => true,
            ]);
        });
    }
}
