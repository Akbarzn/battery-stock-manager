<?php

namespace Config;

use CodeIgniter\Database\Config;

/**
 * Database Configuration
 *
 * Grup "default"  : SQL Server (SQLSRV) — dipakai di production.
 * Grup "development": SQLite3 (file writable/database.sqlite) — dipakai
 *   otomatis saat CI_ENVIRONMENT=development, supaya API bisa jalan
 *   lokal tanpa SQL Server.
 *
 * Semua nilai di bawah ini bisa ditimpa lewat .env, misal:
 *   database.default.hostname = 'localhost'
 *   database.default.database = 'battery_stock'
 *   database.default.username = 'sa'
 *   database.default.password = '...'
 */
class Database extends Config
{
    /**
     * The name of the database group to use by default.
     */
    public string $defaultGroup = 'default';

    /**
     * Path ke folder file database (migrasi & seeder).
     * Dibutuhkan oleh CodeIgniter\Database\Seeder.
     */
    public string $filesPath = APPPATH . 'Database' . DIRECTORY_SEPARATOR;

    /**
     * Grup utama: SQL Server.
     */
    public array $default = [
        'DSN'          => '',
        'hostname'     => 'localhost',
        'username'     => 'sa',
        'password'     => '',
        'database'     => 'battery_stock',
        'DBDriver'     => 'SQLSRV',
        'DBPrefix'     => '',
        'pConnect'     => false,
        'DBDebug'      => true,
        'charset'      => 'utf8',
        'DBCollat'     => 'utf8_general_ci',
        'swapPre'      => '',
        'encrypt'      => false,
        'compress'     => false,
        'strictOn'     => false,
        'failover'     => [],
        'port'         => 1433,
    ];

    /**
     * Grup lokal: SQLite3 (tanpa server).
     * Path file database diisi di constructor (butuh konstanta WRITEPATH).
     */
    public array $development = [
        'DSN'      => '',
        'hostname' => '',
        'username' => '',
        'password' => '',
        'database' => '',
        'DBDriver' => 'SQLite3',
        'DBPrefix' => '',
        'pConnect' => false,
        'DBDebug'  => true,
        'charset'  => 'utf8',
        'DBCollat' => 'utf8_general_ci',
        'swapPre'  => '',
        'encrypt'  => false,
        'compress' => false,
        'strictOn' => false,
        'failover' => [],
        'port'     => 3306,
    ];

    /**
     * Grup testing: SQLite in-memory.
     */
    public array $tests = [
        'DSN'      => '',
        'hostname' => '127.0.0.1',
        'username' => '',
        'password' => '',
        'database' => ':memory:',
        'DBDriver' => 'SQLite3',
        'DBPrefix' => 'db_',
        'pConnect' => false,
        'DBDebug'  => true,
        'charset'  => 'utf8',
        'DBCollat' => 'utf8_general_ci',
        'swapPre'  => '',
        'encrypt'  => false,
        'compress' => false,
        'strictOn' => false,
        'failover' => [],
        'port'     => 3306,
    ];

    public function __construct()
    {
        parent::__construct();

        // Mode development → pakai SQLite lokal.
        if (ENVIRONMENT === 'development') {
            $this->defaultGroup = 'development';
        }

        // Mode testing → pakai grup tests.
        if (ENVIRONMENT === 'testing') {
            $this->defaultGroup = 'tests';
        }

        // File SQLite dibuat di folder writable — kecuali sudah
        // diatur lewat .env (database.development.database).
        // Path relatif di .env (mis. 'writable/database.sqlite')
        // di-resolve terhadap ROOTPATH, karena CWD proses web
        // (public/) berbeda dengan CWD CLI (backend/).
        if (empty($this->development['database'])) {
            $this->development['database'] = WRITEPATH . 'database.sqlite';
        } elseif ($this->development['database'] !== ':memory:' && $this->development['database'][0] !== '/') {
            $this->development['database'] = ROOTPATH . $this->development['database'];
        }
    }
}
