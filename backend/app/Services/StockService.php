<?php

namespace App\Services;

use App\Models\ProductModel;
use App\Models\StockTransactionModel;
use CodeIgniter\Database\Exceptions\DatabaseException;

/**
 * StockService — logika bisnis transaksi stok.
 *
 * Satu transaksi stok = 1 baris stock_transactions + perubahan
 * stok produk. Keduanya dijalankan dalam SATU transaksi database,
 * jadi tidak mungkin stok berubah tanpa tercatat (atau sebaliknya).
 */
class StockService
{
    private ProductModel $products;
    private StockTransactionModel $transactions;

    public function __construct()
    {
        $this->products     = new ProductModel();
        $this->transactions = new StockTransactionModel();
    }

    /**
     * Catat transaksi stok dan perbarui stok produk secara atomik.
     *
     * Aturan:
     * - qty harus bilangan bulat > 0 (divalidasi controller)
     * - produk harus ada
     * - stok keluar (out) tidak boleh melebihi stok saat ini
     *
     * @return array{ok: bool, message: string, transaction?: array|null, product?: array|null}
     */
    public function record(int $productId, string $type, int $qty, ?string $note, ?int $userId): array
    {
        $product = $this->products->find($productId);

        if ($product === null) {
            return ['ok' => false, 'message' => 'Produk tidak ditemukan.'];
        }

        if ($type === StockTransactionModel::TYPE_OUT && $qty > (int) $product['stock']) {
            return [
                'ok'      => false,
                'message' => 'Stok tidak mencukupi. Stok saat ini: ' . (int) $product['stock'] . '.',
            ];
        }

        $db = \Config\Database::connect();

        try {
            $db->transStart();

            $transactionId = $this->transactions->insert([
                'product_id' => $productId,
                'type'       => $type,
                'qty'        => $qty,
                'note'       => $note,
                'user_id'    => $userId,
                'created_at' => date('Y-m-d H:i:s'),
            ], true);

            $newStock = (int) $product['stock'] + ($type === StockTransactionModel::TYPE_IN ? $qty : -$qty);
            $this->products->update($productId, ['stock' => $newStock]);

            $db->transComplete();
        } catch (\Throwable $e) {
            $db->transRollback();
            log_message('error', 'StockService::record gagal: {message}', ['message' => $e->getMessage()]);

            return ['ok' => false, 'message' => 'Gagal menyimpan transaksi stok.'];
        }

        if (! $db->transStatus()) {
            return ['ok' => false, 'message' => 'Gagal menyimpan transaksi stok.'];
        }

        $transaction = $this->transactions->find($transactionId);
        $updated     = $this->products->find($productId);

        return [
            'ok'          => true,
            'message'     => 'Transaksi stok berhasil dicatat.',
            'transaction' => $transaction,
            'product'     => $updated,
        ];
    }
}
