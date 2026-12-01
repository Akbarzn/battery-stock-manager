<?php

namespace App\Models;

use CodeIgniter\Model;

class ProductionOrderModel extends Model
{
    protected $table = 'production_orders';
    protected $primaryKey = 'id';
    protected $useAutoIncrement = true;
    protected $returnType = 'array';
    protected $useSoftDeletes = false;

    protected $allowedFields = [
        'order_no',
        'product_id',
        'qty',
        'status',
        'started_at',
        'finished_at',
    ];

    protected $useTimestamps = true;
    protected $createdField = 'created_at';
    protected $updatedField = 'updated_at';

    public const STATUS_PENDING = 'PENDING';
    public const STATUS_ON_PROCESS = 'ON_PROCESS';
    public const STATUS_DONE = 'DONE';

    /**
     * Transisi status yang diizinkan (berurutan, tidak boleh mundur
     * dan tidak boleh loncat).
     */
    public const ALLOWED_TRANSITIONS = [
        self::STATUS_PENDING    => [self::STATUS_ON_PROCESS],
        self::STATUS_ON_PROCESS => [self::STATUS_DONE],
        self::STATUS_DONE       => [],
    ];

    /**
     * Nomor order baru, format PO-YYYYMMDD-XXXX (urut per hari).
     * Kolom order_no bersifat UNIQUE, jadi tabrakan nomor akan
     * ditolak database — pemanggil sebaiknya mencoba ulang.
     */
    public function generateOrderNo(): string
    {
        $today = date('Ymd');
        $count = $this->like('order_no', 'PO-' . $today . '-', 'after')->countAllResults();

        return sprintf('PO-%s-%04d', $today, $count + 1);
    }

    /** Jumlah order yang belum selesai (PENDING / ON_PROCESS). */
    public function countActive(): int
    {
        return $this->whereIn('status', [self::STATUS_PENDING, self::STATUS_ON_PROCESS])
            ->countAllResults();
    }

    /**
     * Daftar order lengkap dengan nama produk.
     *
     * @return array{items: array, total: int, page: int, per_page: int}
     */
    public function listWithProduct(?string $status, int $page, int $perPage): array
    {
        $page    = max(1, $page);
        $perPage = min(100, max(1, $perPage));

        $builder = $this->db->table($this->table)
            ->select('production_orders.*, products.name AS product_name, products.sku AS sku')
            ->join('products', 'products.id = production_orders.product_id', 'left');

        if ($status !== null && $status !== '') {
            $builder->where('production_orders.status', $status);
        }

        $total = $builder->countAllResults(false);

        $items = $builder
            ->orderBy('production_orders.created_at', 'DESC')
            ->orderBy('production_orders.id', 'DESC')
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
