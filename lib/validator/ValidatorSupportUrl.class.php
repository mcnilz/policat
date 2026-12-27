<?php

class ValidatorSupportUrl extends sfValidatorString {
  protected function doClean($value) {
    $url = parent::doClean($value);
    if (!filter_var($url, FILTER_VALIDATE_URL)
        || !in_array(strtolower(parse_url($url, PHP_URL_SCHEME)), ['http', 'https'], true)
        || parse_url($url, PHP_URL_USER) !== null || str_contains($url, '\\')) {
      throw new sfValidatorError($this, 'invalid');
    }
    return $url;
  }
}
