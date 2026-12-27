<?php
/*
 * Copyright (c) 2016, webvariants GmbH <?php Co. KG, http://www.webvariants.de
 *
 * This file is released under the terms of the MIT license. You can find the
 * complete text in the attached LICENSE file or online at:
 *
 * http://www.opensource.org/licenses/mit-license.php
 */

class UtilCSRF {


  public static function gen(...$scope) {
    $payload = json_encode([session_id(), $scope], JSON_THROW_ON_ERROR);
    return hash_hmac('sha256', $payload, sfConfig::get('app_frontend_csrf_secret'));
  }

}
