<?php

namespace App\Models;

use CodeIgniter\Model;

class ProductModel extends Model
{
    protected $table = 'products';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = true;
    protected $returnType = 'array';
    protected $useSoftDeletes = false;

    protected $allowedFields = [
        'sku',
        'name',
        'category',
        'voltage',
        'capacity_ah',
        'price',
        'stock',
        'min_stock',
    ];

    protected $useTimestamps = true;
    protected $createdField = 'created_at';
    protected $updatedField = 'updated_at';

    /** Kategori yang diizinkan. */
    public const CATEGORIES = ['Basah', 'Kering', 'Hybrid'];

    /**
     * Daftar produk dengan pencarian (?q=), filter kategori, dan paginasi.
     *
     * @return array{items: array, total: int, page: int, per_page: int}
     */
    public function listFiltered(?string $q, ?string $category, int $page, int $perPage): array
    {
        $page    = max(1, $page);
        $perPage = min(100, max(1, $perPage));

        $builder = $this->builder();

        if ($q !== null && $q !== '') {
            $builder->groupStart()
                ->like('name', $q)
                ->orLike('sku', $q)
                ->groupEnd();
        }

        if ($category !== null && $category !== '') {
            $builder->where('category', $category);
        }

        // false = jangan reset builder, lanjut dipakai untuk query data.
        $total = $builder->countAllResults(false);

        $items = $builder
            ->orderBy('name', 'ASC')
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

    /**
     * Produk yang stoknya sudah mencapai atau di bawah batas minimum.
     *
     * @return array<int, array>
     */
    public function lowStock(int $limit = 10): array
    {
        return $this->where('stock <= min_stock')
            ->orderBy('stock', 'ASC')
            ->findAll($limit);
    }

    /** Total stok semua produk (0 bila tabel kosong). */
    public function totalStock(): int
    {
        $row = $this->selectSum('stock')->first();

        return (int) ($row['stock'] ?? 0);
    }

    /** Jumlah produk yang stoknya sudah mencapai / di bawah batas minimum. */
    public function countLowStock(): int
    {
        return $this->where('stock <= min_stock')->countAllResults();
    }

    /** Total stok per kategori (untuk grafik sederhana di dashboard). */
    public function stockByCategory(): array
    {
        return $this->select('category, SUM(stock) as total_stock')
            ->groupBy('category')
            ->orderBy('category', 'ASC')
            ->findAll();
    }

    /**
     * Apakah produk masih dipakai oleh transaksi / order produksi?
     * Dipakai untuk menolak penghapusan produk yang sudah bertransaksi.
     */
    public function isReferenced(int $productId): bool
    {
        $db = \Config\Database::connect();

        $trx = $db->table('stock_transactions')
            ->where('product_id', $productId)
            ->countAllResults();

        if ($trx > 0) {
            return true;
        }

        $ord = $db->table('production_orders')
            ->where('product_id', $productId)
            ->countAllResults();

        return $ord > 0;
    }
}
