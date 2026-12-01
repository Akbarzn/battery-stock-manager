<?php

namespace App\Filters;

use App\Libraries\JwtAuth;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Config\Services;

/**
 * AuthFilter — melindungi route API dengan JWT Bearer.
 *
 * Dipasang pada grup route /api/* kecuali POST /api/auth/login
 * (lihat app/Config/Routes.php).
 */
class AuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $user = JwtAuth::userFromRequest($request);

        if ($user === null) {
            return Services::response()
                ->setStatusCode(401)
                ->setJSON([
                    'success' => false,
                    'message' => 'Token tidak valid atau sudah kedaluwarsa. Silakan login kembali.',
                ]);
        }

        // Simpan user terautentikasi untuk dipakai controller.
        JwtAuth::$currentUser = $user;

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        // Tidak ada yang perlu dilakukan setelah response.
    }
}
