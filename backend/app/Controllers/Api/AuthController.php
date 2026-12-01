<?php

namespace App\Controllers\Api;

use App\Libraries\JwtAuth;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;

class AuthController extends BaseApiController
{
    /**
     * POST /api/auth/login
     * Body: {email, password}
     * Response sukses: {token, user: {id, name, email, role}}
     */
    public function login(): ResponseInterface
    {
        $data = $this->jsonInput();

        $errors = $this->validatePayload($data, [
            'email'    => 'required|valid_email',
            'password' => 'required|min_length[6]',
        ]);

        if ($errors !== null) {
            return $this->respondError('Data login tidak valid.', 422, $errors);
        }

        $users = new UserModel();
        $user  = $users->findByEmail($data['email']);

        // Samakan pesan gagal untuk email salah & password salah,
        // supaya penyerang tidak bisa menebak email yang terdaftar.
        if ($user === null || ! password_verify($data['password'], $user['password'])) {
            return $this->respondError('Email atau password salah.', 401);
        }

        $token = JwtAuth::encode([
            'sub'   => (int) $user['id'],
            'email' => $user['email'],
            'role'  => $user['role'],
        ]);

        return $this->respond(
            [
                'token' => $token,
                'user'  => UserModel::toPublicArray($user),
            ],
            'Login berhasil.',
            200
        );
    }
}
