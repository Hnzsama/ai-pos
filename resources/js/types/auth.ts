export type User = {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'tenant' | 'supplier';
    tenant_id: number | null;
    supplier_profile_id?: number | null;
    is_active: boolean;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type TenantSummary = {
    id: number;
    name: string;
    phone: string | null;
    address: string | null;
    receipt_footer: string | null;
    default_tax_rate: number;
    logo_path: string | null;
};

export type SupplierProfileSummary = {
    id: number;
    name: string;
    pic_name: string | null;
    whatsapp: string | null;
    supplier_type: string | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
};

export type SubscriptionSummary = {
    id: number | null;
    plan_name: string;
    status: string;
    ends_at: string | null;
    ai_quota_limit: number;
    ai_quota_used: number;
    ai_quota_remaining: number | null;
    is_unlimited_ai: boolean;
    has_ai_access: boolean;
};

export type Auth = {
    user: User;
};

export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
