<?php

namespace Config;

use App\Filters\AuthFilter;
use App\Filters\CorsFilter;
use CodeIgniter\Config\BaseConfig;
use CodeIgniter\Filters\CSRF;
use CodeIgniter\Filters\DebugToolbar;
use CodeIgniter\Filters\ForceHTTPS;
use CodeIgniter\Filters\Honeypot;
use CodeIgniter\Filters\InvalidChars;
use CodeIgniter\Filters\PageCache;
use CodeIgniter\Filters\PerformanceMetrics;
use CodeIgniter\Filters\SecureHeaders;

class Filters extends BaseConfig
{
    /**
     * -------------------------------------------------------------------
     * Required Filters (CI4 4.5+)
     * -------------------------------------------------------------------
     * Filter yang wajib jalan; tidak bisa dimatikan dari $globals.
     */
    public array $required = [
        'before' => [
            'forcehttps', // Force Global Secure Requests
            'pagecache',  // Web Page Caching
        ],
        'after' => [
            'pagecache',   // Web Page Caching
            'performance', // Performance Metrics
            'toolbar',     // Debug Toolbar
        ],
    ];

    /**
     * -------------------------------------------------------------------
     * Aliases
     * -------------------------------------------------------------------
     */
    public array $aliases = [
        'csrf'          => CSRF::class,
        'toolbar'       => DebugToolbar::class,
        'honeypot'      => Honeypot::class,
        'invalidchars'  => InvalidChars::class,
        'secureheaders' => SecureHeaders::class,
        'forcehttps'    => ForceHTTPS::class,
        'pagecache'     => PageCache::class,
        'performance'   => PerformanceMetrics::class,
        // Filter aplikasi:
        'auth' => AuthFilter::class, // JWT Bearer — semua /api/* kecuali login
        'cors' => CorsFilter::class, // CORS + jawaban preflight OPTIONS
    ];

    /**
     * -------------------------------------------------------------------
     * Global Filters
     * -------------------------------------------------------------------
     * CORS jalan untuk semua request (supaya preflight OPTIONS dari
     * frontend tidak tertahan auth). CSRF tidak diaktifkan: API ini
     * memakai JWT Bearer, bukan cookie session.
     */
    public array $globals = [
        'before' => [
            'cors',
        ],
        'after' => [
            'cors',
        ],
    ];

    /**
     * -------------------------------------------------------------------
     * Filters by HTTP Method
     * -------------------------------------------------------------------
     */
    public array $methods = [];

    /**
     * -------------------------------------------------------------------
     * Filters by URI Pattern
     * -------------------------------------------------------------------
     */
    public array $filters = [];
}
