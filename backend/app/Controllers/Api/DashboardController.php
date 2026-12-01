<?php

namespace App\Controllers\Api;

use App\Models\ProductModel;
use App\Models\ProductionOrderModel;
use App\Models\StockTransactionModel;
use CodeIgniter\HTTP\ResponseInterface;

class DashboardController extends BaseApiController
{
    /**
     * GET /api/dashboard/stats
     *
     * Response data:
     * - total_products   : jumlah produk terdaftar
     * - total_stock      : total unit stok semua produk
     * - low_stock_count  : jumlah produk dengan stok <= batas minimum
     * - active_orders    : order produksi yang belum selesai
     * - low_stock_products : daftar produk stok menipis
     * - recent_transactions: 5 transaksi terakhir
     * - stock_by_category  : total stok per kategori
     */
    public function stats(): ResponseInterface
    {
        $products     = new ProductModel();
        $orders       = new ProductionOrderModel();
        $transactions = new StockTransactionModel();

        $lowStock = $products->lowStock(10);

        $stockByCategory = array_map(
            static fn (array $row) => [
                'category'    => $row['category'],
                'total_stock' => (int) $row['total_stock'],
            ],
            $products->stockByCategory()
        );

        return $this->respond([
            'total_products'      => $products->countAllResults(),
            'total_stock'         => $products->totalStock(),
            'low_stock_count'     => $products->countLowStock(),
            'active_orders'       => $orders->countActive(),
            'low_stock_products'  => $lowStock,
            'recent_transactions' => $transactions->listWithProduct(null, 1, 5)['items'],
            'stock_by_category'   => $stockByCategory,
        ]);
    }
}
