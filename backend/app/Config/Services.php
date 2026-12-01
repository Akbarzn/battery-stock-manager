<?php

namespace Config;

use CodeIgniter\Config\BaseService;

/**
 * Services Configuration
 *
 * Tempat mendaftarkan service kustom aplikasi (bila ada).
 * Service bawaan framework (codeigniter, request, response, dst.)
 * sudah tersedia lewat BaseService.
 */
class Services extends BaseService
{
    // Contoh: bila nanti butuh service kustom, daftarkan di sini.
    // public static function stockService(bool $getShared = true)
    // {
    //     if ($getShared) {
    //         return static::getSharedInstance('stockService');
    //     }
    //     return new \App\Services\StockService();
    // }
}
