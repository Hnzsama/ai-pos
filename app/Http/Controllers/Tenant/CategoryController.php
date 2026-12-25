<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\ExpenseCategory;
use App\Models\Product;
use App\Models\ProductUnit;
use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function index(Request $request): Response
    {
        $tenantId = $request->user()?->tenant_id;
        if ($tenantId !== null) {
            ExpenseCategory::purchaseOrderCategoryFor($tenantId);
        }

        $productCategories = Category::query()
            ->withCount('products')
            ->orderBy('name')
            ->get()
            ->map(fn (Category $c): array => [
                'id' => $c->id,
                'name' => $c->name,
                'items_count' => $c->products_count,
                'is_system' => false,
            ]);

        $expenseCategories = ExpenseCategory::query()
            ->withCount('expenses')
            ->orderByDesc('is_system')
            ->orderBy('name')
            ->get()
            ->map(fn (ExpenseCategory $c): array => [
                'id' => $c->id,
                'name' => $c->name,
                'items_count' => $c->expenses_count,
                'is_system' => (bool) $c->is_system,
            ]);

        $productUnitCounts = Product::query()
            ->selectRaw('unit, COUNT(*) as total')
            ->groupBy('unit')
            ->pluck('total', 'unit');

        $extraUnitCounts = ProductUnit::query()
            ->whereHas('product')
            ->selectRaw('unit, COUNT(*) as total')
            ->groupBy('unit')
            ->pluck('total', 'unit');

        $units = Unit::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (Unit $u): array => [
                'id' => $u->id,
                'code' => $u->code,
                'name' => $u->name,
                'description' => $u->description,
                'is_active' => (bool) $u->is_active,
                'items_count' => (int) ($productUnitCounts[$u->code] ?? 0) + (int) ($extraUnitCounts[$u->code] ?? 0),
            ]);

        return Inertia::render('tenant/categories/index', [
            'productCategories' => $productCategories,
            'expenseCategories' => $expenseCategories,
            'units' => $units,
        ]);
    }

    public function storeProductCategory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
        ]);

        Category::query()->firstOrCreate([
            'tenant_id' => $request->user()?->tenant_id,
            'name' => trim($validated['name']),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Kategori produk berhasil ditambahkan.',
        ]);

        return back();
    }

    public function updateProductCategory(Request $request, Category $category): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
        ]);

        $category->update(['name' => trim($validated['name'])]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Kategori produk berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroyProductCategory(Category $category): RedirectResponse
    {
        $category->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Kategori produk berhasil dihapus.',
        ]);

        return back();
    }

    public function storeExpenseCategory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
        ]);

        ExpenseCategory::query()->firstOrCreate([
            'tenant_id' => $request->user()?->tenant_id,
            'name' => trim($validated['name']),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Kategori pengeluaran berhasil ditambahkan.',
        ]);

        return back();
    }

    public function updateExpenseCategory(Request $request, ExpenseCategory $expenseCategory): RedirectResponse
    {
        if ($expenseCategory->is_system) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Kategori sistem terkunci dan tidak dapat diubah.',
            ]);

            return back();
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
        ]);

        $expenseCategory->update(['name' => trim($validated['name'])]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Kategori pengeluaran berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroyExpenseCategory(ExpenseCategory $expenseCategory): RedirectResponse
    {
        if ($expenseCategory->is_system) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Kategori sistem terkunci dan tidak dapat dihapus.',
            ]);

            return back();
        }

        $expenseCategory->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Kategori pengeluaran berhasil dihapus.',
        ]);

        return back();
    }

    public function storeUnit(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:60'],
            'code' => ['nullable', 'string', 'max:30'],
            'description' => ['nullable', 'string', 'max:150'],
        ]);

        $code = Str::lower(Str::slug($validated['code'] ?: $validated['name'], '_'));

        if (Unit::query()->where('code', $code)->exists()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => "Satuan dengan kode '{$code}' sudah ada.",
            ]);

            return back();
        }

        Unit::query()->create([
            'code' => $code,
            'name' => trim($validated['name']),
            'description' => $validated['description'] ?? null,
            'is_active' => true,
            'sort_order' => (int) Unit::query()->max('sort_order') + 1,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Satuan baru berhasil ditambahkan.',
        ]);

        return back();
    }

    public function updateUnit(Request $request, Unit $unit): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:60'],
            'description' => ['nullable', 'string', 'max:150'],
        ]);

        $unit->update([
            'name' => trim($validated['name']),
            'description' => $validated['description'] ?? null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Satuan berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroyUnit(Unit $unit): RedirectResponse
    {
        $unit->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Satuan berhasil dihapus.',
        ]);

        return back();
    }
}
