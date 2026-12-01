<?php

namespace App\Controllers\Api;

use App\Models\ProductionOrderModel;
use App\Services\ProductionOrderService;
use CodeIgniter\HTTP\ResponseInterface;

class ProductionOrderController extends BaseApiController
{
    /**
     * GET /api/production-orders?status=&page=&per_page=
     */
    public function index(): ResponseInterface
    {
        $status = $this->request->getGet('status');
        [$page, $perPage] = $this->paginationParams();

        $model  = new ProductionOrderModel();
        $result = $model->listWithProduct(
            is_string($status) ? $status : null,
            $page,
            $perPage
        );

        return $this->respond($result);
    }

    /**
     * POST /api/production-orders
     * Body: {product_id, qty}
     * Nomor order dibuat otomatis, status awal PENDING.
     */
    public function create(): ResponseInterface
    {
        $data = $this->jsonInput();

        $errors = $this->validatePayload($data, [
            'product_id' => 'required|integer|greater_than[0]',
            'qty'        => 'required|integer|greater_than[0]',
        ]);

        if ($errors !== null) {
            return $this->respondError('Data order tidak valid.', 422, $errors);
        }

        $service = new ProductionOrderService();
        $result  = $service->create((int) $data['product_id'], (int) $data['qty']);

        if (! $result['ok']) {
            return $this->respondError($result['message'], 422);
        }

        return $this->respond($result['order'], $result['message'], 201);
    }

    /**
     * PUT /api/production-orders/{id}/status
     * Body: {status: ON_PROCESS|DONE}
     * Alur yang diizinkan: PENDING → ON_PROCESS → DONE.
     */
    public function updateStatus($id = null): ResponseInterface
    {
        $data = $this->jsonInput();

        $errors = $this->validatePayload($data, [
            'status' => 'required|in_list[ON_PROCESS,DONE]',
        ]);

        if ($errors !== null) {
            return $this->respondError('Status tidak valid.', 422, $errors);
        }

        $service = new ProductionOrderService();
        $result  = $service->updateStatus((int) $id, $data['status']);

        if (! $result['ok']) {
            // Order tidak ditemukan → 404; transisi tidak diizinkan → 422.
            $status = ! empty($result['not_found']) ? 404 : 422;

            return $this->respondError($result['message'], $status);
        }

        return $this->respond($result['order'], $result['message']);
    }
}
