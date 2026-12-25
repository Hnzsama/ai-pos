<?php

use App\Http\Controllers\Supplier\CatalogController;
use App\Http\Controllers\Supplier\CategoryUnitController;
use App\Http\Controllers\Supplier\DashboardController;
use App\Http\Controllers\Supplier\InvoiceController;
use App\Http\Controllers\Supplier\OrderController;
use App\Http\Controllers\Supplier\PaymentMethodController;
use App\Http\Controllers\Supplier\ProfileSettingsController;
use App\Http\Controllers\Supplier\ReportController;
use App\Http\Controllers\Supplier\StockInController;
use App\Http\Controllers\Supplier\StoreController;
use App\Http\Controllers\Supplier\SubscriptionController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'role:supplier', 'active.supplier'])
    ->prefix('supplier')
    ->name('supplier.')
    ->group(function (): void {
        Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

        Route::get('catalog', [CatalogController::class, 'index'])->name('catalog.index');
        Route::post('catalog', [CatalogController::class, 'store'])->name('catalog.store');
        Route::put('catalog/{supplierProduct}', [CatalogController::class, 'update'])->name('catalog.update');
        Route::patch('catalog/{supplierProduct}/restock', [CatalogController::class, 'restock'])->name('catalog.restock');
        Route::delete('catalog/{supplierProduct}', [CatalogController::class, 'destroy'])->name('catalog.destroy');

        Route::get('categories', [CategoryUnitController::class, 'index'])->name('categories.index');
        Route::post('categories', [CategoryUnitController::class, 'storeCategory'])->name('categories.store');
        Route::put('categories/{supplierCategory}', [CategoryUnitController::class, 'updateCategory'])->name('categories.update');
        Route::delete('categories/{supplierCategory}', [CategoryUnitController::class, 'destroyCategory'])->name('categories.destroy');
        Route::post('units', [CategoryUnitController::class, 'storeUnit'])->name('units.store');
        Route::put('units/{unit}', [CategoryUnitController::class, 'updateUnit'])->name('units.update');
        Route::delete('units/{unit}', [CategoryUnitController::class, 'destroyUnit'])->name('units.destroy');

        Route::get('stock-in', [StockInController::class, 'index'])->name('stock-in.index');
        Route::post('stock-in', [StockInController::class, 'store'])->name('stock-in.store');
        Route::post('stock-in/analyze', [StockInController::class, 'analyze'])
            ->middleware('ai.subscription')
            ->name('stock-in.analyze');

        Route::get('subscription', [SubscriptionController::class, 'index'])->name('subscription.index');
        Route::post('subscription', [SubscriptionController::class, 'requestUpgrade'])->name('subscription.store');
        Route::get('subscription/invoices/{invoice}', [SubscriptionController::class, 'showInvoice'])->name('subscription.invoices.show');
        Route::get('subscription/invoices/{invoice}/receipt', [SubscriptionController::class, 'receiptPdf'])->name('subscription.invoices.receipt');
        Route::get('subscription/invoices/{invoice}/status', [SubscriptionController::class, 'checkStatus'])->name('subscription.invoices.status');
        Route::post('subscription/invoices/{invoice}/change-method', [SubscriptionController::class, 'changePaymentMethod'])->name('subscription.invoices.change-method');
        Route::post('subscription/invoices/{invoice}/cancel', [SubscriptionController::class, 'cancelInvoice'])->name('subscription.invoices.cancel');

        Route::get('orders', [OrderController::class, 'index'])->name('orders.index');
        Route::get('orders/{purchaseOrder}/invoice', [OrderController::class, 'invoice'])->name('orders.invoice');
        Route::get('orders/{purchaseOrder}/invoice/pdf', [OrderController::class, 'invoicePdf'])->name('orders.invoice.pdf');
        Route::patch('orders/{purchaseOrder}/status', [OrderController::class, 'updateStatus'])->name('orders.status');
        Route::patch('orders/{purchaseOrder}/paid', [OrderController::class, 'markPaid'])->name('orders.paid');

        Route::get('stores', [StoreController::class, 'index'])->name('stores.index');
        Route::post('stores', [StoreController::class, 'store'])->name('stores.store');
        Route::put('stores/{supplierStore}', [StoreController::class, 'update'])->name('stores.update');
        Route::delete('stores/{supplierStore}', [StoreController::class, 'destroy'])->name('stores.destroy');

        Route::get('invoices', [InvoiceController::class, 'index'])->name('invoices.index');
        Route::get('payment-methods', [PaymentMethodController::class, 'index'])->name('payment-methods.index');
        Route::put('payment-methods/{paymentMethod}', [PaymentMethodController::class, 'update'])->name('payment-methods.update');
        Route::get('reports', [ReportController::class, 'index'])->name('reports.index');
        Route::get('reports/export', [ReportController::class, 'export'])->name('reports.export');

        Route::get('settings/profile', [ProfileSettingsController::class, 'edit'])->name('settings.profile');
        Route::put('settings/profile', [ProfileSettingsController::class, 'update'])->name('settings.profile.update');
    });
