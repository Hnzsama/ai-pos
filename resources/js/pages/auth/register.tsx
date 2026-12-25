import { Form, Head } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Check, Store, Truck } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

type AccountType = 'tenant' | 'supplier';
type Step = 1 | 2 | 3;

export default function Register({ passwordRules }: Props) {
    const [accountType, setAccountType] = useState<AccountType>('tenant');
    const [step, setStep] = useState<Step>(1);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [businessName, setBusinessName] = useState('');
    const [supplierType, setSupplierType] = useState('');
    const [stepError, setStepError] = useState<string | null>(null);

    const isSupplier = accountType === 'supplier';

    const steps: Array<{ id: Step; label: string }> = [
        { id: 1, label: 'Login' },
        { id: 2, label: isSupplier ? 'PIC' : 'Pemilik' },
        { id: 3, label: isSupplier ? 'Usaha' : 'Toko' },
    ];

    const goNext = () => {
        setStepError(null);
        if (step === 1) {
            if (!email.trim() || !password || !passwordConfirmation) {
                setStepError('Lengkapi email dan password terlebih dahulu.');
                return;
            }
            if (password !== passwordConfirmation) {
                setStepError('Konfirmasi password tidak cocok.');
                return;
            }
            setStep(2);
            return;
        }
        if (step === 2) {
            if (!name.trim()) {
                setStepError('Nama lengkap wajib diisi.');
                return;
            }
            setStep(3);
        }
    };

    const goBack = () => {
        setStepError(null);
        setStep((prev) => (prev === 3 ? 2 : 1));
    };

    return (
        <>
            <Head title="Daftar Akun — AI-POS SaaS">
                <meta
                    name="description"
                    content="Daftarkan akun Toko (Tenant) atau Supplier Anda gratis di AI-POS SaaS."
                />
                <meta name="robots" content="index, follow" />
            </Head>

            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-4"
            >
                {({ processing, errors }) => (
                    <>
                        {/* Always submit all fields across steps */}
                        <input type="hidden" name="account_type" value={accountType} />
                        <input type="hidden" name="email" value={email} />
                        <input type="hidden" name="password" value={password} />
                        <input
                            type="hidden"
                            name="password_confirmation"
                            value={passwordConfirmation}
                        />
                        <input type="hidden" name="name" value={name} />
                        <input type="hidden" name="phone" value={phone} />
                        {isSupplier ? (
                            <>
                                <input type="hidden" name="business_name" value={businessName} />
                                <input type="hidden" name="supplier_type" value={supplierType} />
                            </>
                        ) : (
                            <input type="hidden" name="store_name" value={businessName} />
                        )}

                        {/* Step Indicator */}
                        <div className="flex items-center justify-between gap-2 rounded-xl border bg-muted/30 p-1.5">
                            {steps.map((s) => {
                                const active = step === s.id;
                                const done = step > s.id;
                                return (
                                    <Button
                                        key={s.id}
                                        type="button"
                                        variant={active ? 'default' : 'ghost'}
                                        size="sm"
                                        disabled={s.id > step}
                                        onClick={() => setStep(s.id)}
                                        className={`h-8 flex-1 gap-1.5 rounded-lg text-xs ${
                                            active
                                                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                                : done
                                                  ? 'text-primary'
                                                  : 'text-muted-foreground'
                                        }`}
                                    >
                                        <span className="flex size-4 items-center justify-center rounded-full border border-current/30 text-[10px] font-bold">
                                            {done ? <Check className="size-2.5" /> : s.id}
                                        </span>
                                        {s.label}
                                    </Button>
                                );
                            })}
                        </div>

                        {stepError && (
                            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                                {stepError}
                            </p>
                        )}

                        {/* Step 1: Login Info + Role */}
                        {step === 1 && (
                            <div className="grid gap-3.5">
                                <div className="grid grid-cols-2 gap-2.5">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setAccountType('tenant')}
                                        className={`h-auto flex-col items-start justify-start gap-1 rounded-xl p-2.5 text-left whitespace-normal ${
                                            !isSupplier
                                                ? 'border-primary bg-primary/10 ring-1 ring-primary/30 hover:bg-primary/15'
                                                : 'border-border bg-card hover:bg-muted/50'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`flex size-7 items-center justify-center rounded-lg ${
                                                    !isSupplier
                                                        ? 'bg-primary text-primary-foreground'
                                                        : 'bg-muted text-muted-foreground'
                                                }`}
                                            >
                                                <Store className="size-3.5" />
                                            </span>
                                            <span className="text-xs font-bold text-foreground">
                                                Toko / Tenant
                                            </span>
                                        </div>
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setAccountType('supplier')}
                                        className={`h-auto flex-col items-start justify-start gap-1 rounded-xl p-2.5 text-left whitespace-normal ${
                                            isSupplier
                                                ? 'border-primary bg-primary/10 ring-1 ring-primary/30 hover:bg-primary/15'
                                                : 'border-border bg-card hover:bg-muted/50'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`flex size-7 items-center justify-center rounded-lg ${
                                                    isSupplier
                                                        ? 'bg-primary text-primary-foreground'
                                                        : 'bg-muted text-muted-foreground'
                                                }`}
                                            >
                                                <Truck className="size-3.5" />
                                            </span>
                                            <span className="text-xs font-bold text-foreground">
                                                Supplier
                                            </span>
                                        </div>
                                    </Button>
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="reg_email">Email</Label>
                                    <Input
                                        id="reg_email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder={isSupplier ? 'sales@supplier.com' : 'email@toko.com'}
                                        autoComplete="email"
                                        required
                                    />
                                    <InputError message={errors.email} />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="reg_password">Password</Label>
                                    <PasswordInput
                                        id="reg_password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Password"
                                        autoComplete="new-password"
                                        passwordrules={passwordRules}
                                        required
                                    />
                                    <InputError message={errors.password} />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="reg_password_confirmation">
                                        Konfirmasi Password
                                    </Label>
                                    <PasswordInput
                                        id="reg_password_confirmation"
                                        value={passwordConfirmation}
                                        onChange={(e) => setPasswordConfirmation(e.target.value)}
                                        placeholder="Ulangi password"
                                        autoComplete="new-password"
                                        passwordrules={passwordRules}
                                        required
                                    />
                                    <InputError message={errors.password_confirmation} />
                                </div>
                            </div>
                        )}

                        {/* Step 2: Owner / PIC */}
                        {step === 2 && (
                            <div className="grid gap-3.5">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="reg_name">
                                        {isSupplier ? 'Nama PIC / Penanggung Jawab' : 'Nama Pemilik'}
                                    </Label>
                                    <Input
                                        id="reg_name"
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Nama lengkap"
                                        autoFocus
                                        required
                                    />
                                    <InputError message={errors.name} />
                                </div>

                                <div className="grid gap-1.5">
                                    <Label htmlFor="reg_phone">
                                        No. WhatsApp{' '}
                                        <span className="text-xs font-normal text-muted-foreground">
                                            (opsional)
                                        </span>
                                    </Label>
                                    <Input
                                        id="reg_phone"
                                        type="tel"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="0812xxxxxxxx"
                                    />
                                    <InputError message={errors.phone} />
                                </div>
                            </div>
                        )}

                        {/* Step 3: Store / Supplier Business Info */}
                        {step === 3 && (
                            <div className="grid gap-3.5">
                                <div className="grid gap-1.5">
                                    <Label htmlFor="reg_business_name">
                                        {isSupplier ? 'Nama Usaha Supplier' : 'Nama Toko'}
                                    </Label>
                                    <Input
                                        id="reg_business_name"
                                        type="text"
                                        value={businessName}
                                        onChange={(e) => setBusinessName(e.target.value)}
                                        placeholder={
                                            isSupplier
                                                ? 'Contoh: CV Sumber Pangan'
                                                : 'Contoh: Toko Berkah Jaya'
                                        }
                                        autoFocus
                                        required
                                    />
                                    <InputError
                                        message={
                                            isSupplier ? errors.business_name : errors.store_name
                                        }
                                    />
                                </div>

                                {isSupplier && (
                                    <div className="grid gap-1.5">
                                        <Label htmlFor="reg_supplier_type">
                                            Kategori Supplier{' '}
                                            <span className="text-xs font-normal text-muted-foreground">
                                                (opsional)
                                            </span>
                                        </Label>
                                        <Input
                                            id="reg_supplier_type"
                                            type="text"
                                            value={supplierType}
                                            onChange={(e) => setSupplierType(e.target.value)}
                                            placeholder="Mis. Sembako, Minuman, Kemasan"
                                        />
                                        <InputError message={errors.supplier_type} />
                                    </div>
                                )}

                                <div className="rounded-xl border bg-muted/25 p-3 text-xs">
                                    <p className="font-semibold">Ringkasan Pendaftaran</p>
                                    <p className="mt-1 text-muted-foreground">
                                        {isSupplier ? 'Supplier' : 'Toko / Tenant'} · {name} · {email}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Navigation Buttons */}
                        <div className="flex gap-2 pt-1">
                            {step > 1 && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="h-10 rounded-xl px-4"
                                    onClick={goBack}
                                >
                                    <ArrowLeft className="mr-1.5 size-4" />
                                    Kembali
                                </Button>
                            )}
                            {step < 3 ? (
                                <Button
                                    type="button"
                                    className="h-10 flex-1 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                                    onClick={goNext}
                                >
                                    Lanjut
                                    <ArrowRight className="ml-1.5 size-4" />
                                </Button>
                            ) : (
                                <Button
                                    type="submit"
                                    className="h-10 flex-1 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                                    data-test="register-user-button"
                                >
                                    {processing && <Spinner />}
                                    {isSupplier ? 'Daftar Supplier' : 'Daftar Toko'}
                                </Button>
                            )}
                        </div>

                        <div className="text-center text-sm text-muted-foreground">
                            Sudah punya akun?{' '}
                            <TextLink href={login()}>Masuk</TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    title: 'Daftar Akun Baru',
    description: 'Registrasi cepat dalam 3 langkah singkat',
};
