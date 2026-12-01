<?php

namespace App\Controllers\Api;

use App\Models\ProductModel;
use CodeIgniter\HTTP\ResponseInterface;

class AlertController extends BaseApiController
{
    /**
     * GET /api/alerts/low-stock
     * Daftar produk yang stoknya sudah mencapai / di bawah batas minimum.
     */
    public function lowStock(): ResponseInterface
    {
        $products = new ProductModel();

        return $this->respond([
            'items' => $products->lowStock(50),
            'count' => $products->countLowStock(),
        ]);
    }
}
