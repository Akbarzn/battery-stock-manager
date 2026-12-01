<?php

namespace App\Controllers\Api;

use App\Models\ProductModel;
use CodeIgniter\HTTP\ResponseInterface;

class ProductController extends BaseApiController
{
    private ProductModel $products;

    public function __construct()
    {
        $this->products = new ProductModel();
    }

    /**
     * GET /api/products?q=&category=&page=&per_page=
     */
    public function index(): ResponseInterface
    {
        $q        = $this->request->getGet('q');
        $category = $this->request->getGet('category');
        [$page, $perPage] = $this->paginationParams();

        $result = $this->products->listFiltered(
            is_string($q) ? $q : null,
            is_string($category) ? $category : null,
            $page,
            $perPage
        );

        return $this->respond($result);
    }

    /**
     * GET /api/products/{id}
     */
    public function show($id = null): ResponseInterface
    {
        $product = $this->products->find($id);

        if ($product === null) {
            return $this->respondError('Produk tidak ditemukan.', 404);
        }

        return $this->respond($product);
    }

    /**
     * POST /api/products
     */
    public function create(): ResponseInterface
    {
        $data = $this->jsonInput();

        $errors = $this->validatePayload($data, $this->rules());

        if ($errors !== null) {
            return $this->respondError('Data produk tidak valid.', 422, $errors);
        }

        // SKU harus unik.
        if ($this->products->where('sku', $data['sku'])->first() !== null) {
            return $this->respondError('SKU sudah dipakai produk lain.', 422, [
                'sku' => 'SKU sudah dipakai produk lain.',
            ]);
        }

        $id      = $this->products->insert($this->sanitize($data), true);
        $product = $this->products->find($id);

        return $this->respond($product, 'Produk berhasil ditambahkan.', 201);
    }

    /**
     * PUT /api/products/{id}
     */
    public function update($id = null): ResponseInterface
    {
        $product = $this->products->find($id);

        if ($product === null) {
            return $this->respondError('Produk tidak ditemukan.', 404);
        }

        $data = $this->jsonInput();

        $errors = $this->validatePayload($data, $this->rules());

        if ($errors !== null) {
            return $this->respondError('Data produk tidak valid.', 422, $errors);
        }

        // SKU harus unik (kecuali milik produk ini sendiri).
        $other = $this->products
            ->where('sku', $data['sku'])
            ->where('id !=', $id)
            ->first();

        if ($other !== null) {
            return $this->respondError('SKU sudah dipakai produk lain.', 422, [
                'sku' => 'SKU sudah dipakai produk lain.',
            ]);
        }

        $this->products->update($id, $this->sanitize($data));

        return $this->respond($this->products->find($id), 'Produk berhasil diubah.');
    }

    /**
     * DELETE /api/products/{id}
     * Ditolak bila produk sudah punya transaksi / order produksi.
     */
    public function delete($id = null): ResponseInterface
    {
        $product = $this->products->find($id);

        if ($product === null) {
            return $this->respondError('Produk tidak ditemukan.', 404);
        }

        if ($this->products->isReferenced((int) $id)) {
            return $this->respondError(
                'Produk tidak bisa dihapus karena sudah memiliki transaksi stok atau order produksi.',
                409
            );
        }

        $this->products->delete($id);

        return $this->respond(null, 'Produk berhasil dihapus.');
    }

    /**
     * Aturan validasi produk (dipakai create & update).
     */
    private function rules(): array
    {
        return [
            'sku'         => 'required|max_length[30]',
            'name'        => 'required|max_length[150]',
            'category'    => 'required|in_list[Basah,Kering,Hybrid]',
            'voltage'     => 'required|numeric|greater_than[0]',
            'capacity_ah' => 'required|numeric|greater_than[0]',
            'price'       => 'required|numeric|greater_than_equal_to[0]',
            'stock'       => 'required|integer|greater_than_equal_to[0]',
            'min_stock'   => 'required|integer|greater_than_equal_to[0]',
        ];
    }

    /**
     * Ambil hanya field yang diizinkan dari input (mencegah
     * mass-assignment field lain, mis. id).
     */
    private function sanitize(array $data): array
    {
        return [
            'sku'         => $data['sku'],
            'name'        => $data['name'],
            'category'    => $data['category'],
            'voltage'     => $data['voltage'],
            'capacity_ah' => $data['capacity_ah'],
            'price'       => $data['price'],
            'stock'       => (int) $data['stock'],
            'min_stock'   => (int) $data['min_stock'],
        ];
    }
}
