<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ExpenseController extends Controller
{
    public function index(Request $request): Response
    {
        $categoryId = $request->integer('expense_category_id');
        $from = $request->string('from')->trim()->value();
        $to = $request->string('to')->trim()->value();

        $expenseCategories = ExpenseCategory::query()
            ->orderBy('name')
            ->get(['id', 'name']);

        $expenses = Expense::query()
            ->with('expenseCategory')
            ->when($categoryId > 0, fn ($q) => $q->where('expense_category_id', $categoryId))
            ->when($from !== '', fn ($q) => $q->whereDate('expense_date', '>=', $from))
            ->when($to !== '', fn ($q) => $q->whereDate('expense_date', '<=', $to))
            ->orderByDesc('expense_date')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Expense $e): array => [
                'id' => $e->id,
                'expense_category_id' => $e->expense_category_id,
                'category' => $e->expenseCategory?->name ?? $e->category,
                'title' => $e->title,
                'amount' => (float) $e->amount,
                'expense_date' => $e->expense_date?->toDateString(),
                'notes' => $e->notes,
            ]);

        $totalAmount = (float) $expenses->sum('amount');

        return Inertia::render('tenant/expenses/index', [
            'expenses' => $expenses,
            'totalAmount' => $totalAmount,
            'filters' => [
                'expense_category_id' => $categoryId > 0 ? (string) $categoryId : '',
                'from' => $from,
                'to' => $to,
            ],
            'categories' => $expenseCategories->pluck('name')->values()->all(),
            'expenseCategories' => $expenseCategories,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'expense_category_id' => ['nullable', 'exists:expense_categories,id'],
            'category' => ['nullable', 'string', 'max:80'],
            'title' => ['required', 'string', 'max:150'],
            'amount' => ['required', 'numeric', 'min:1'],
            'expense_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $categoryName = $validated['category'] ?? 'Operasional Lainnya';
        $categoryId = $validated['expense_category_id'] ?? null;

        if ($categoryId !== null) {
            $cat = ExpenseCategory::query()->find($categoryId);
            if ($cat !== null) {
                $categoryName = $cat->name;
            }
        } elseif ($categoryName !== '') {
            $cat = ExpenseCategory::query()->firstOrCreate([
                'tenant_id' => $request->user()?->tenant_id,
                'name' => $categoryName,
            ]);
            $categoryId = $cat->id;
        }

        Expense::query()->create([
            'expense_category_id' => $categoryId,
            'category' => $categoryName,
            'title' => $validated['title'],
            'amount' => $validated['amount'],
            'expense_date' => $validated['expense_date'],
            'notes' => $validated['notes'] ?? null,
            'created_by' => $request->user()?->id,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Pengeluaran berhasil dicatat.',
        ]);

        return back();
    }

    public function update(Request $request, Expense $expense): RedirectResponse
    {
        $validated = $request->validate([
            'expense_category_id' => ['nullable', 'exists:expense_categories,id'],
            'category' => ['nullable', 'string', 'max:80'],
            'title' => ['required', 'string', 'max:150'],
            'amount' => ['required', 'numeric', 'min:1'],
            'expense_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $categoryName = $validated['category'] ?? $expense->category ?? 'Operasional Lainnya';
        $categoryId = $validated['expense_category_id'] ?? null;

        if ($categoryId !== null) {
            $cat = ExpenseCategory::query()->find($categoryId);
            if ($cat !== null) {
                $categoryName = $cat->name;
            }
        } elseif ($categoryName !== '') {
            $cat = ExpenseCategory::query()->firstOrCreate([
                'tenant_id' => $request->user()?->tenant_id,
                'name' => $categoryName,
            ]);
            $categoryId = $cat->id;
        }

        $expense->update([
            'expense_category_id' => $categoryId,
            'category' => $categoryName,
            'title' => $validated['title'],
            'amount' => $validated['amount'],
            'expense_date' => $validated['expense_date'],
            'notes' => $validated['notes'] ?? null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Pengeluaran berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroy(Expense $expense): RedirectResponse
    {
        $expense->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Pengeluaran berhasil dihapus.',
        ]);

        return back();
    }
}
