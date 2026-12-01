<?php

namespace App\Libraries;

use CodeIgniter\HTTP\RequestInterface;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

/**
 * JwtAuth — pembuatan & verifikasi JSON Web Token (HS256).
 *
 * Kunci rahasia diambil dari env JWT_SECRET (lihat .env.example).
 * Token berlaku 8 jam sejak login.
 */
class JwtAuth
{
    /** User yang sudah terautentikasi pada request berjalan (diisi AuthFilter). */
    public static ?object $currentUser = null;

    /**
     * Kunci penanda tangan token. Default di bawah ini HANYA untuk demo
     * lokal — wajib diganti lewat env JWT_SECRET di luar demo.
     */
    public static function secret(): string
    {
        return (string) env('JWT_SECRET', 'demo-secret-change-me-in-production');
    }

    /**
     * Buat token dari klaim (mis. sub, email, role).
     */
    public static function encode(array $claims): string
    {
        $now = time();

        $payload = array_merge([
            'iat' => $now,
            'exp' => $now + 8 * 3600, // 8 jam
        ], $claims);

        return JWT::encode($payload, self::secret(), 'HS256');
    }

    /**
     * Verifikasi token. Mengembalikan payload (object) atau null
     * bila token tidak valid / kedaluwarsa / signaturenya salah.
     */
    public static function decode(string $token): ?object
    {
        try {
            return JWT::decode($token, new Key(self::secret(), 'HS256'));
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * Ambil user dari header Authorization: Bearer <token>.
     * Mengembalikan null bila header tidak ada atau token tidak valid.
     */
    public static function userFromRequest(RequestInterface $request): ?object
    {
        $header = $request->getHeaderLine('Authorization');

        if ($header === '' || stripos($header, 'Bearer ') !== 0) {
            return null;
        }

        $token = trim(substr($header, 7));

        if ($token === '') {
            return null;
        }

        return self::decode($token);
    }
}
