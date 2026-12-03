<?php
/**
 * Plugin Name: Olo Lottie
 * Plugin URI: https://olotheme.com
 * Description: Visual Lottie animation editor for WordPress with a Gutenberg block and shortcode.
 * Version: 1.4.2
 * Update URI: https://olotheme.com/olo-lottie/
 * Tested up to: 7.1
 * Author: Claudio Vinco
 * Author URI: https://clod.eu
 * Text Domain: olo-lottie
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * License: GPLv2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 */

if (!defined('ABSPATH')) {
    exit;
}

define('OLO_LOTTIE_VERSION', '1.4.2');

// Aggiornamenti da olotheme.com (1.4.2): OLO Store dice se c'è una versione nuova.
require_once __DIR__ . '/includes/class-olo-lottie-updater.php';
Olo_Lottie_Updater::init();
define('OLO_LOTTIE_PATH', plugin_dir_path(__FILE__));
define('OLO_LOTTIE_URL', plugin_dir_url(__FILE__));

require_once OLO_LOTTIE_PATH . 'includes/class-admin.php';
require_once OLO_LOTTIE_PATH . 'includes/class-rest-api.php';
require_once OLO_LOTTIE_PATH . 'includes/class-block.php';

new Olo_Lottie_Admin();
new Olo_Lottie_Rest_Api();
new Olo_Lottie_Block();

// Register custom post type for animations
add_action('init', function () {
    register_post_type('olo_lottie', [
        'labels' => [
            'name' => __('Lottie Animations', 'olo-lottie'),
            'singular_name' => __('Lottie Animation', 'olo-lottie'),
        ],
        'public' => false,
        'show_ui' => false,
        'supports' => ['title'],
        'capability_type' => 'post',
    ]);
});
