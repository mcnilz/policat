<?php

final class PrivacyLabel {
  const STANDARD = 'I accept the _privacy policy_';

  public static function preview($language, $inherited = null) {
    $language = $language ?: 'en';
    if ($inherited) {
      return array('placeholder' => $inherited, 'data-label-source' => "Action translation ($language)");
    }

    $text = self::STANDARD;
    $source = "Standard ($language)";
    if ($language !== 'en') {
      $file = Language::i18nPathWidget() . '/' . $language . '/messages.xml';
      $catalog = is_file($file) ? simplexml_load_file($file, 'SimpleXMLElement', LIBXML_NONET) : false;
      $targets = $catalog ? $catalog->xpath('//trans-unit[source="' . self::STANDARD . '"]/target') : array();
      $translated = trim((string) ($targets[0] ?? ''));
      if ($translated !== '') {
        $text = $translated;
      } else {
        $source = "English fallback ($language)";
      }
    }
    return array('placeholder' => $text, 'data-label-source' => $source);
  }
}
