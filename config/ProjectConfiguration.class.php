<?php
/*
 * Copyright (c) 2016, webvariants GmbH <?php Co. KG, http://www.webvariants.de
 *
 * This file is released under the terms of the MIT license. You can find the
 * complete text in the attached LICENSE file or online at:
 *
 * http://www.opensource.org/licenses/mit-license.php
 */

// Only the explicit application providers may export signals.
putenv('OTEL_PHP_AUTOLOAD_ENABLED=false');
require_once __DIR__ . '/../lib/vendor/autoload.php'; // from composer
require_once __DIR__ . '/../lib/telemetry/Telemetry.php';
if (!class_exists('Memcache')) {
  // PHP 7 support for memcache is back! see https://pecl.php.net/package/memcache version 4 🙂
  require_once __DIR__ . '/../lib/memcacheshim/memcacheshim.php';
}
class Doctrine extends Doctrine_Core {}

sfCoreAutoload::register();

// force use of patched sfCultureInfo
require_once __DIR__ . '/../lib/i18n/sfCultureInfo.class.php';

class ProjectConfiguration extends sfProjectConfiguration {

  public static function protectResponses($widget = false) {
    header_register_callback(static function () use ($widget) {
      $public = $widget && http_response_code() === 200
        && in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)
        && empty($_SERVER['HTTP_COOKIE']) && empty($_SERVER['HTTP_AUTHORIZATION'])
        && preg_match('~^/api/js/widget/[1-9][0-9]*$~D', $_SERVER['REQUEST_URI'])
        && !preg_grep('/^Set-Cookie:/i', headers_list());
      header('Cache-Control: ' . ($public ? 'public, max-age=10' : 'private, no-store'));
      header('Referrer-Policy: no-referrer');
      header('X-Content-Type-Options: nosniff');
    });
  }

  public function setup() {
    date_default_timezone_set('Etc/UTC');
    $this->enablePlugins([
        'sfDoctrinePlugin',
        'sfDoctrineGuardPlugin',
        'sfFormExtraPlugin',
        'sfCacheTaggingPlugin',
    ]);
    sfConfig::set('doctrine_model_builder_options', array('baseClassName' => 'myDoctrineRecord'));

    $this->getEventDispatcher()->connect('doctrine.filter_model_builder_options', function($_, $options) {
      $options['baseClassName'] = 'myDoctrineRecord';
      return $options;
    });
  }

}
