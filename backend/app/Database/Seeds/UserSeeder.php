<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/**
 * Akun demo untuk login ke aplikasi.
 *
 *   Email   : admin@demo.local
 *   Password: demo1234
 *
 * Password disimpan sebagai hash (password_hash), BUKAN plaintext.
 * AKUN INI HANYA UNTUK DEMO — jangan pernah dipakai di production,
 * dan ganti passwordnya bila aplikasi dipakai di luar demo.
 */
class UserSeeder extends Seeder
{
    public function run()
    {
        $this->db->table('users')->insert([
            'name'       => 'Admin Demo',
            'email'      => 'admin@demo.local',
            'password'   => password_hash('demo1234', PASSWORD_DEFAULT),
            'role'       => 'admin',
            'created_at' => date('Y-m-d H:i:s'),
            'updated_at' => date('Y-m-d H:i:s'),
        ]);
    }
}
