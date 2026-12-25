<?php

namespace App\Console\Commands;

use App\Services\InvoiceService;
use Illuminate\Console\Command;

class GenerateSubscriptionInvoices extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'subscriptions:generate-invoices {--days=7 : Jumlah hari sebelum masa aktif berakhir untuk mengirim tagihan otomatis}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate tagihan perpanjangan otomatis & notifikasi untuk langganan AI yang akan habis atau sudah habis';

    public function handle(InvoiceService $invoiceService): int
    {
        $days = max(1, (int) $this->option('days'));
        $count = $invoiceService->generateAllDueInvoices($days);

        $this->info("Berhasil membuat {$count} tagihan perpanjangan otomatis.");

        return self::SUCCESS;
    }
}
