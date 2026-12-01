<?php

namespace App\Controllers\Api;

use App\Models\StockTransactionModel;
use App\Services\StockService;
use CodeIgniter\HTTP\ResponseInterface;

class StockTransactionController extends BaseApiController
{
    /**
     * GET /api/stock-transactions?product_id=&page=&per_page=
     */
    public function index(): ResponseInterface
    {
        $productId = $this->request->getGet('product_id');
        [$page, $perPage] = $this->paginationParams();

        $model  = new StockTransactionModel();
        $result = $model->listWithProduct(
            $productId !== null && $productId !== '' ? (int) $productId : null,
            $page,
            $perPage
        );

        return $this->respond($result);
    }

    /**
     * POST /api/stock-transactions
     * Body: {product_id, type: in|out, qty, note?}
     * Stok produk diperbarui secara transaksional (lihat StockService).
     */
    public function create(): ResponseInterface
    {
        $data = $this->jsonInput();

        $errors = $this->validatePayload($data, [
            'product_id' => 'required|integer|greater_than[0]',
            'type'       => 'required|in_list[in,out]',
            'qty'        => 'required|integer|greater_than[0]',
            'note'       => 'permit_empty|max_length[255]',
        ]);

        if ($errors !== null) {
            return $this->respondError('Data transaksi tidak valid.', 422, $errors);
        }

        $service = new StockService();
        $result  = $service->record(
            (int) $data['product_id'],
            $data['type'],
            (int) $data['qty'],
            $data['note'] ?? null,
            $this->currentUserId()
        );

        if (! $result['ok']) {
            return $this->respondError($result['message'], 422);
        }

        return $this->respond(
            [
                'transaction' => $result['transaction'],
                'product'     => $result['product'],
            ],
            $result['message'],
            201
        );
    }
}
