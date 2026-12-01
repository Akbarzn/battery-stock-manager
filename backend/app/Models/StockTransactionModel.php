<?php

namespace App\Models;

use CodeIgniter\Model;

class StockTransactionModel extends Model
{
    protected $table = 'stock_transactions';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = true;
    protected $returnType = 'array';
    protected $useSoftDeletes = false;

    protected $allowedFields = [
        'product_id',
        'type',
        'qty',
        'note',
        'user_id',
        'created_at',
    ];

    // Tabel ini hanya punya created_at (tanpa updated_at).
    // Timestamps dimatikan supaya tidak ada ketergantungan pada
    // perilaku framework untuk kolom updated_at yang kosong;
    // created_at diisi eksplisit oleh StockService.
    protected $useTimestamps = false;

    public const TYPE_IN = 'in';
    public const TYPE_OUT = 'out';

    /**
     * Riwayat transaksi terbaru, lengkap dengan nama & SKU produk.
     *
     * @return array{items: array, total: int, page: int, per_page: int}
     */
    public function listWithProduct(?int $productId, int $page, int $perPage): array
    {
        $page    = max(1, $page);
        $perPage = min(100, max(1, $perPage));

        $builder = $this->db->table($this->table)
            ->select('stock_transactions.*, products.name AS product_name, products.sku AS sku')
            ->join('products', 'products.id = stock_transactions.product_id', 'left');

        if ($productId !== null) {
            $builder->where('stock_transactions.product_id', $productId);
        }

        $total = $builder->countAllResults(false);

        $items = $builder
            ->orderBy('stock_transactions.created_at', 'DESC')
            ->orderBy('stock_transactions.id', 'DESC')
            ->limit($perPage, ($page - 1) * $perPage)
            ->get()
            ->getResultArray();

        return [
            'items'    => $items,
            'total'    => $total,
            'page'     => $page,
            'per_page' => $perPage,
        ];
    }
}
