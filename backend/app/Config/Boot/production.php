<?php

/*
 * This file is loaded for the production environment.
 * Jangan tampilkan error ke pengguna; tulis ke log.
 */

error_reporting(E_ALL & ~E_DEPRECATED);
ini_set('display_errors', '0');

defined('SHOW_DEBUG_BACKTRACE') || define('SHOW_DEBUG_BACKTRACE', false);
defined('CI_DEBUG') || define('CI_DEBUG', false);
