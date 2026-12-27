<?php

final class SharingChannels {
  const LABELS = ['facebook' => 'Facebook', 'whatsapp' => 'WhatsApp', 'twitter' => 'Twitter', 'mailto' => 'Email'];
  const CENTRAL = 'sharing';

  private static function selection($key) {
    $store = StoreTable::getInstance()->findByKey($key);
    return $store ? $store->getField('channels', array_keys(self::LABELS)) : array_keys(self::LABELS);
  }

  public static function available() {
    return array_intersect_key(self::LABELS, array_flip(self::selection(self::CENTRAL)));
  }

  public static function enabled($petitionId) {
    return array_intersect_key(self::available(), array_flip(self::selection('sharing_' . $petitionId)));
  }

  public static function save($petitionId, $channels) {
    $store = StoreTable::getInstance()->findByKey('sharing_' . $petitionId, true);
    $store->setField('channels', (array) $channels);
    $store->save();
  }
}
