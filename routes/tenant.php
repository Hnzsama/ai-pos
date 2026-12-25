<?php

use App\Http\Controllers\Tenant\CategoryController;
use App\Http\Controllers\Tenant\DashboardController;
use App\Http\Controllers\Tenant\ExpenseController;
use App\Http\Controllers\Tenant\GeoController;
use App\Http\Controllers\Tenant\InvoiceController;
use App\Http\Controllers\Tenant\NotificationController;
use App\Http\Controllers\Tenant\PosController;
use App\Http\Controllers\Tenant\ProductController;
use App\Http\Controllers\Tenant\PurchaseOrderController;
use App\Http\Controllers\Tenant\ReportController;
use App\Http\Controllers\Tenant\StockMovementController;
use App\Http\Controllers\Tenant\StockOpnameController;
use App\Http\Controllers\Tenant\StoreSettingsController;
use App\Http\Controllers\Tenant\SubscriptionController;
use App\Http\Controllers\Tenant\SupplierController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'role:tenant', 'active.tenant'])
    ->prefix('tenant')
    ->name('tenant.')
    ->group(function (): void {
        Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

        Route::get('pos', [PosController::class, 'index'])->name('pos.index');
        Route::post('pos', [PosController::class, 'store'])->name('pos.store');
        Route::get('pos/{transaction}/receipt', [PosController::class, 'receiptPdf'])->name('pos.receipt');
        Route::put('pos/{transaction}', [PosController::class, 'update'])->name('pos.update');
        Route::post('pos/{transaction}/void', [PosController::class, 'void'])->name('pos.void');

        Route::get('products', [ProductController::class, 'index'])->name('products.index');
        Route::post('products', [ProductController::class, 'store'])->name('products.store');
        Route::put('products/{product}', [ProductController::class, 'update'])->name('products.update');
        Route::delete('products/{product}', [ProductController::class, 'destroy'])->name('products.destroy');

        Route::get('categories', [CategoryController::class, 'index'])->name('categories.index');
        Route::post('categories', [CategoryController::class, 'storeProductCategory'])->name('categories.store');
        Route::put('categories/{category}', [CategoryController::class, 'updateProductCategory'])->name('categories.update');
        Route::delete('categories/{category}', [CategoryController::class, 'destroyProductCategory'])->name('categories.destroy');
        Route::post('expense-categories', [CategoryController::class, 'storeExpenseCategory'])->name('expense-categories.store');
        Route::put('expense-categories/{expenseCategory}', [CategoryController::class, 'updateExpenseCategory'])->name('expense-categories.update');
        Route::delete('expense-categories/{expenseCategory}', [CategoryController::class, 'destroyExpenseCategory'])->name('expense-categories.destroy');
        Route::post('units', [CategoryController::class, 'storeUnit'])->name('units.store');
        Route::put('units/{unit}', [CategoryController::class, 'updateUnit'])->name('units.update');
        Route::delete('units/{unit}', [CategoryController::class, 'destroyUnit'])->name('units.destroy');

        Route::get('suppliers', [SupplierController::class, 'index'])->name('suppliers.index');
        Route::post('suppliers', [SupplierController::class, 'store'])->name('suppliers.store');
        Route::put('suppliers/{supplier}', [SupplierController::class, 'update'])->name('suppliers.update');
        Route::delete('suppliers/{supplier}', [SupplierController::class, 'destroy'])->name('suppliers.destroy');

        Route::get('orders', [PurchaseOrderController::class, 'index'])->name('orders.index');
        Route::get('orders/shipping-estimate', [PurchaseOrderController::class, 'shippingEstimate'])->name('orders.shipping-estimate');
        Route::post('orders', [PurchaseOrderController::class, 'store'])->name('orders.store');
        Route::post('orders/{purchaseOrder}/pay', [PurchaseOrderController::class, 'pay'])->name('orders.pay');
        Route::get('orders/{purchaseOrder}/invoice', [PurchaseOrderController::class, 'invoice'])->name('orders.invoice');
        Route::get('orders/{purchaseOrder}/invoice/pdf', [PurchaseOrderController::class, 'invoicePdf'])->name('orders.invoice.pdf');
        Route::post('orders/{purchaseOrder}/receive', [PurchaseOrderController::class, 'receive'])->name('orders.receive');
        Route::post('orders/{purchaseOrder}/cancel', [PurchaseOrderController::class, 'cancel'])->name('orders.cancel');

        Route::get('stock', [StockMovementController::class, 'index'])->name('stock.index');
        Route::post('stock', [StockMovementController::class, 'store'])->name('stock.store');
        Route::post('stock/analyze', [StockMovementController::class, 'analyze'])
            ->middleware('ai.subscription')
            ->name('stock.analyze');

        Route::get('opname', [StockOpnameController::class, 'index'])->name('opname.index');
        Route::post('opname', [StockOpnameController::class, 'store'])->name('opname.store');
        Route::get('opname/{opname}', [StockOpnameController::class, 'show'])->name('opname.show');
        Route::put('opname/{opname}', [StockOpnameController::class, 'update'])->name('opname.update');
        Route::delete('opname/{opname}', [StockOpnameController::class, 'destroy'])->name('opname.destroy');
        Route::post('opname/{opname}/finalize', [StockOpnameController::class, 'finalize'])->name('opname.finalize');

        Route::get('expenses', [ExpenseController::class, 'index'])->name('expenses.index');
        Route::post('expenses', [ExpenseController::class, 'store'])->name('expenses.store');
        Route::put('expenses/{expense}', [ExpenseController::class, 'update'])->name('expenses.update');
        Route::delete('expenses/{expense}', [ExpenseController::class, 'destroy'])->name('expenses.destroy');

        Route::get('notifications', [NotificationController::class, 'index'])->name('notifications.index');
        Route::post('notifications/read-all', [NotificationController::class, 'markAllAsRead'])->name('notifications.read-all');
        Route::post('notifications/{notification}/read', [NotificationController::class, 'markAsRead'])->name('notifications.read');

        Route::get('reports', [ReportController::class, 'index'])->name('reports.index');
        Route::get('reports/export', [ReportController::class, 'exportCsv'])->name('reports.export');

        Route::get('subscription', [SubscriptionController::class, 'index'])->name('subscription.index');
        Route::post('subscription', [SubscriptionController::class, 'requestUpgrade'])->name('subscription.store');
        Route::get('subscription/invoices/{invoice}', [SubscriptionController::class, 'showInvoice'])->name('subscription.invoices.show');
        Route::get('subscription/invoices/{invoice}/receipt', [SubscriptionController::class, 'receiptPdf'])->name('subscription.invoices.receipt');
        Route::get('subscription/invoices/{invoice}/status', [SubscriptionController::class, 'checkStatus'])->name('subscription.invoices.status');
        Route::post('subscription/invoices/{invoice}/change-method', [SubscriptionController::class, 'changePaymentMethod'])->name('subscription.invoices.change-method');
        Route::post('subscription/invoices/{invoice}/cancel', [SubscriptionController::class, 'cancelInvoice'])->name('subscription.invoices.cancel');

        Route::get('invoices', [InvoiceController::class, 'index'])->name('invoices.index');
        Route::post('invoices', [InvoiceController::class, 'store'])->name('invoices.store');
        Route::post('invoices/{invoice}/pay', [InvoiceController::class, 'pay'])->name('invoices.pay');
        Route::post('invoices/{invoice}/cancel', [InvoiceController::class, 'cancel'])->name('invoices.cancel');

        Route::get('settings/store', [StoreSettingsController::class, 'edit'])->name('settings.store');
        Route::post('settings/store', [StoreSettingsController::class, 'update'])->name('settings.store.update');

        Route::get('geo/search', [GeoController::class, 'search'])->name('geo.search');
        Route::get('geo/locate', [GeoController::class, 'locate'])->name('geo.locate');
    });
