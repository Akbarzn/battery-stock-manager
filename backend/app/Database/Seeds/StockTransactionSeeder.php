<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/**
 * Contoh riwayat transaksi stok (data demo).
 *
 * Catatan: transaksi di sini hanya riwayat contoh — stok produk
 * pada ProductSeeder sudah merupakan stok "saat ini", jadi seeder
 * ini TIDAK mengubah stok produk (tidak memanggil StockService).
 */
class StockTransactionSeeder extends Seeder
{
    public function run()
    {
        $daysAgo = static fn (int $days, string $time = '09:00:00'): string => date(
            'Y-m-d ' . $time,
            strtotime("-{$days} days")
        );

        $rows = [
            ['product_id' => 1, 'type' => 'in',  'qty' => 20, 'note' => 'Terima dari lini produksi',      'days' => 6],
            ['product_id' => 6, 'type' => 'in',  'qty' => 25, 'note' => 'Terima dari lini produksi',      'days' => 6],
            ['product_id' => 2, 'type' => 'out', 'qty' => 5,  'note' => 'Pengiriman ke distributor',      'days' => 5],
            ['product_id' => 8, 'type' => 'out', 'qty' => 12, 'note' => 'Pengiriman ke distributor',      'days' => 4],
            ['product_id' => 3, 'type' => 'in',  'qty' => 10, 'note' => 'Terima dari lini produksi',      'days' => 3],
            ['product_id' => 1, 'type' => 'out', 'qty' => 8,  'note' => 'Pengiriman ke distributor',      'days' => 2],
            ['product_id' => 9, 'type' => 'in',  'qty' => 15, 'note' => 'Terima dari lini produksi',      'days' => 1],
            ['product_id' => 5, 'type' => 'out', 'qty' => 3,  'note' => 'Pengiriman ke distributor',      'days' => 1, 'time' => '14:30:00'],
        ];

        foreach ($rows as $row) {
            $this->db->table('stock_transactions')->insert([
                'product_id' => $row['product_id'],
                'type'       => $row['type'],
                'qty'        => $row['qty'],
                'note'       => $row['note'],
                'user_id'    => 1,
                'created_at' => $daysAgo($row['days'], $row['time'] ?? '09:00:00'),
            ]);
        }
    }
}
