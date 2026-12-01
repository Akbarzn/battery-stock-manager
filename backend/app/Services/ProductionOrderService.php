<?php

namespace App\Services;

use App\Models\ProductModel;
use App\Models\ProductionOrderModel;

/**
 * ProductionOrderService — logika bisnis order produksi.
 *
 * - Pembuatan order: nomor order dibuat otomatis (PO-YYYYMMDD-XXXX),
 *   status awal selalu PENDING, produk harus ada, qty > 0.
 * - Perubahan status: hanya berurutan PENDING → ON_PROCESS → DONE.
 *   Saat masuk ON_PROCESS dicatat started_at; saat DONE dicatat
 *   finished_at.
 */
class ProductionOrderService
{
    private ProductModel $products;
    private ProductionOrderModel $orders;

    public function __construct()
    {
        $this->products = new ProductModel();
        $this->orders   = new ProductionOrderModel();
    }

    /**
     * Buat order produksi baru.
     *
     * @return array{ok: bool, message: string, order?: array|null}
     */
    public function create(int $productId, int $qty): array
    {
        $product = $this->products->find($productId);

        if ($product === null) {
            return ['ok' => false, 'message' => 'Produk tidak ditemukan.'];
        }

        // Nomor order unik per hari; coba ulang bila bertabrakan
        // (kolom order_no UNIQUE, tabrakan hanya mungkin bila dua
        // request bersamaan menghasilkan nomor yang sama).
        $order = null;

        for ($attempt = 0; $attempt < 3; $attempt++) {
            $orderNo = $this->orders->generateOrderNo();

            try {
                $orderId = $this->orders->insert([
                    'order_no'   => $orderNo,
                    'product_id' => $productId,
                    'qty'        => $qty,
                    'status'     => ProductionOrderModel::STATUS_PENDING,
                ], true);

                $order = $this->orders->find($orderId);
                break;
            } catch (\Throwable) {
                // Kemungkinan tabrakan nomor unik — coba nomor berikutnya.
                continue;
            }
        }

        if ($order === null) {
            return ['ok' => false, 'message' => 'Gagal membuat order produksi. Coba lagi.'];
        }

        return [
            'ok'      => true,
            'message' => 'Order produksi berhasil dibuat.',
            'order'   => $order,
        ];
    }

    /**
     * Ubah status order mengikuti alur yang diizinkan.
     *
     * @return array{ok: bool, message: string, order?: array|null, not_found?: bool}
     */
    public function updateStatus(int $orderId, string $newStatus): array
    {
        $order = $this->orders->find($orderId);

        if ($order === null) {
            return ['ok' => false, 'message' => 'Order produksi tidak ditemukan.', 'not_found' => true];
        }

        $current = $order['status'];
        $allowed = ProductionOrderModel::ALLOWED_TRANSITIONS[$current] ?? [];

        if (! in_array($newStatus, $allowed, true)) {
            return [
                'ok'      => false,
                'message' => 'Transisi status tidak diizinkan: ' . $current . ' → ' . $newStatus
                    . '. Alur yang berlaku: PENDING → ON_PROCESS → DONE.',
            ];
        }

        $data = ['status' => $newStatus];

        if ($newStatus === ProductionOrderModel::STATUS_ON_PROCESS) {
            $data['started_at'] = date('Y-m-d H:i:s');
        }

        if ($newStatus === ProductionOrderModel::STATUS_DONE) {
            $data['finished_at'] = date('Y-m-d H:i:s');
        }

        $this->orders->update($orderId, $data);

        return [
            'ok'      => true,
            'message' => 'Status order berhasil diubah menjadi ' . $newStatus . '.',
            'order'   => $this->orders->find($orderId),
        ];
    }
}
