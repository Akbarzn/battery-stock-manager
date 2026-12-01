<?php

/*
 * --------------------------------------------------------------------
 * CodeIgniter 4.5 front controller (web)
 * --------------------------------------------------------------------
 * Pola entry point CodeIgniter 4.5: memuat Boot.php lalu
 * Boot::bootWeb(). File system/bootstrap.php sudah tidak dipakai
 * sejak 4.5 (lihat upgrade_450).
 */

use CodeIgniter\Boot;
use Config\Paths;

// Path to the front controller (this file)
define('FCPATH', __DIR__ . DIRECTORY_SEPARATOR);

// Location of the Paths config file.
$pathsPath = FCPATH . '../app/Config/Paths.php';

// Ensure the current directory is pointing to the front controller's directory
if (getcwd() !== FCPATH) {
    chdir(FCPATH);
}

// Load our paths
require $pathsPath;
$paths = new Paths();

// Load the framework bootstrap file.
require $paths->systemDirectory . '/Boot.php';

exit(Boot::bootWeb($paths));
