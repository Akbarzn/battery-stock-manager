<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/**
 * Contoh order produksi (data demo) — satu untuk tiap status,
 * supaya alur PENDING → ON_PROCESS → DONE terlihat di aplikasi.
 */
class ProductionOrderSeeder extends Seeder
{
    public function run()
    {
        $today = date('Ymd');
        $now   = date('Y-m-d H:i:s');

        $orders = [
            [
                'order_no'    => "PO-{$today}-0001",
                'product_id'  => 1,
                'qty'         => 50,
                'status'      => 'DONE',
                'started_at'  => date('Y-m-d H:i:s', strtotime('-5 days 08:00:00')),
                'finished_at' => date('Y-m-d H:i:s', strtotime('-4 days 16:30:00')),
                'created_at'  => date('Y-m-d H:i:s', strtotime('-5 days 07:30:00')),
                'updated_at'  => date('Y-m-d H:i:s', strtotime('-4 days 16:30:00')),
            ],
            [
                'order_no'    => "PO-{$today}-0002",
                'product_id'  => 6,
                'qty'         => 40,
                'status'      => 'ON_PROCESS',
                'started_at'  => date('Y-m-d H:i:s', strtotime('-1 day 08:00:00')),
                'finished_at' => null,
                'created_at'  => date('Y-m-d H:i:s', strtotime('-1 day 07:30:00')),
                'updated_at'  => date('Y-m-d H:i:s', strtotime('-1 day 08:00:00')),
            ],
            [
                'order_no'    => "PO-{$today}-0003",
                'product_id'  => 3,
                'qty'         => 30,
                'status'      => 'PENDING',
                'started_at'  => null,
                'finished_at' => null,
                'created_at'  => $now,
                'updated_at'  => $now,
            ],
            [
                'order_no'    => "PO-{$today}-0004",
                'product_id'  => 8,
                'qty'         => 25,
                'status'      => 'PENDING',
                'started_at'  => null,
                'finished_at' => null,
                'created_at'  => $now,
                'updated_at'  => $now,
            ],
        ];

        foreach ($orders as $order) {
            $this->db->table('production_orders')->insert($order);
        }
    }
}
