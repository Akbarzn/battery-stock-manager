<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Libraries\JwtAuth;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * BaseApiController — dasar untuk semua controller API.
 *
 * Menyediakan:
 * - format response JSON konsisten: {success, data, message}
 * - pembacaan body JSON (dengan fallback ke form POST)
 * - validasi input JSON lewat Validation service
 * - akses user yang sedang login (dari JWT)
 */
abstract class BaseApiController extends BaseController
{
    /**
     * Response sukses: {success: true, data, message}.
     */
    protected function respond($data, string $message = 'OK', int $status = 200): ResponseInterface
    {
        return $this->response
            ->setStatusCode($status)
            ->setJSON([
                'success' => true,
                'data'    => $data,
                'message' => $message,
            ]);
    }

    /**
     * Response gagal: {success: false, message, errors}.
     */
    protected function respondError(string $message, int $status = 400, array $errors = []): ResponseInterface
    {
        $body = [
            'success' => false,
            'message' => $message,
        ];

        if ($errors !== []) {
            $body['errors'] = $errors;
        }

        return $this->response
            ->setStatusCode($status)
            ->setJSON($body);
    }

    /**
     * Baca body request sebagai array.
     * Mendukung JSON (Content-Type: application/json) dan form POST.
     */
    protected function jsonInput(): array
    {
        $json = $this->request->getJSON(true);

        if (is_array($json)) {
            return $json;
        }

        return $this->request->getPost() ?? [];
    }

    /**
     * Validasi array data terhadap aturan CI4.
     *
     * @param array<string, string> $rules Aturan per field.
     *
     * @return array|null null bila valid; array error (field => pesan) bila tidak.
     */
    protected function validatePayload(array $data, array $rules): ?array
    {
        $validation = \Config\Services::validation();
        $validation->reset();
        $validation->setRules($rules);

        if ($validation->run($data)) {
            return null;
        }

        return $validation->getErrors();
    }

    /** User yang sedang login (payload JWT), atau null. */
    protected function currentUser(): ?object
    {
        return JwtAuth::$currentUser;
    }

    /** ID user yang sedang login, atau null. */
    protected function currentUserId(): ?int
    {
        $user = $this->currentUser();

        return isset($user->sub) ? (int) $user->sub : null;
    }

    /** Ambil parameter paginasi dari query string (?page= & ?per_page=). */
    protected function paginationParams(): array
    {
        $page    = (int) ($this->request->getGet('page') ?? 1);
        $perPage = (int) ($this->request->getGet('per_page') ?? 20);

        return [max(1, $page), min(100, max(1, $perPage))];
    }
}
