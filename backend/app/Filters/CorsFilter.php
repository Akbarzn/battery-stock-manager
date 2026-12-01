<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Config\Services;

/**
 * CorsFilter — mengizinkan frontend (origin berbeda) memanggil API.
 *
 * - Menjawab preflight OPTIONS langsung (tanpa diteruskan ke auth).
 * - Menambahkan header Access-Control-* pada semua response API.
 *
 * Untuk demo, origin yang diizinkan diambil dari env
 * CORS_ALLOWED_ORIGIN (default '*'). Di luar demo, isi dengan
 * origin frontend yang sebenarnya (mis. https://stok.contoh.com).
 */
class CorsFilter implements FilterInterface
{
    private function allowedOrigin(RequestInterface $request): string
    {
        $configured = (string) env('CORS_ALLOWED_ORIGIN', '*');

        if ($configured === '*') {
            return '*';
        }

        $allowed = array_map('trim', explode(',', $configured));
        $origin  = $request->getHeaderLine('Origin');

        return in_array($origin, $allowed, true) ? $origin : $allowed[0];
    }

    private function applyHeaders(RequestInterface $request, ResponseInterface $response): void
    {
        $response->setHeader('Access-Control-Allow-Origin', $this->allowedOrigin($request));
        $response->setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        $response->setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
        $response->setHeader('Access-Control-Max-Age', '86400');
    }

    public function before(RequestInterface $request, $arguments = null)
    {
        // Preflight: jawab langsung, jangan teruskan ke controller/auth.
        if (strtoupper($request->getMethod()) === 'OPTIONS') {
            $response = Services::response()->setStatusCode(204);
            $this->applyHeaders($request, $response);

            return $response;
        }

        $this->applyHeaders($request, Services::response());

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        $this->applyHeaders($request, $response);
    }
}
