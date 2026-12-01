<?php

use CodeIgniter\Router\RouteCollection;

/**
 * @var RouteCollection $routes
 *
 * Semua endpoint API berada di bawah /api dan mengembalikan JSON.
 * Hanya POST /api/auth/login yang terbuka; sisanya wajib JWT
 * (filter "auth" — lihat app/Config/Filters.php).
 */
$routes->setDefaultNamespace('App\Controllers');
$routes->setDefaultController('Home');
$routes->setDefaultMethod('index');
$routes->setTranslateURIDashes(false);
$routes->set404Override();
$routes->setAutoRoute(false);

$routes->group('api', static function ($routes) {
    // ------------------------------------------------------------------
    // Preflight CORS — router CI4 melempar 404 untuk OPTIONS tanpa
    // route, sebelum CorsFilter sempat menjawab. Route ini membuat
    // semua path /api/* cocok untuk OPTIONS; CorsFilter (global
    // before) mengembalikan 204 + header Access-Control-* sebelum
    // controller jalan. Ditaruh di luar grup auth supaya preflight
    // tidak tertahan JWT.
    // ------------------------------------------------------------------
    $routes->options('(.+)', static fn () => response()->setStatusCode(204));

    // ------------------------------------------------------------------
    // Auth — terbuka (tanpa token)
    // ------------------------------------------------------------------
    $routes->post('auth/login', 'Api\AuthController::login');

    // ------------------------------------------------------------------
    // Semua route di bawah ini wajib JWT (filter auth)
    // ------------------------------------------------------------------
    $routes->group('', ['filter' => 'auth'], static function ($routes) {
        // Dashboard & alert
        $routes->get('dashboard/stats', 'Api\DashboardController::stats');
        $routes->get('alerts/low-stock', 'Api\AlertController::lowStock');

        // Produk — CRUD lengkap (hanya 5 aksi REST; route new/edit
        // milik resource() sengaja tidak dibuat supaya tidak ada
        // route yang mengarah ke method yang tidak ada):
        // GET    /api/products            (list + ?q= & ?category= & ?page=)
        // GET    /api/products/{id}       (detail)
        // POST   /api/products            (tambah)
        // PUT    /api/products/{id}       (ubah)
        // DELETE /api/products/{id}       (hapus)
        $routes->resource('products', [
            'controller' => 'Api\ProductController',
            'only'       => ['index', 'show', 'create', 'update', 'delete'],
        ]);

        // Transaksi stok
        $routes->get('stock-transactions', 'Api\StockTransactionController::index');
        $routes->post('stock-transactions', 'Api\StockTransactionController::create');

        // Order produksi
        $routes->get('production-orders', 'Api\ProductionOrderController::index');
        $routes->post('production-orders', 'Api\ProductionOrderController::create');
        $routes->put('production-orders/(:num)/status', 'Api\ProductionOrderController::updateStatus/$1');
    });
});
