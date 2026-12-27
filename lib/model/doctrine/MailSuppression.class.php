<?php

class MailSuppression extends BaseMailSuppression {
  private static function keyFor($address) {
    $secret = PetitionSigning::getSecretHash();
    if (!$secret) {
      throw new LogicException('Missing installation signing secret');
    }
    return hash_hmac('sha256', "mail-suppression:" . strtolower(trim($address)), $secret);
  }

  public static function record($address) {
    Doctrine_Manager::connection()->getDbh()->prepare(
      'INSERT INTO mail_suppression (address_key) VALUES (?) ON DUPLICATE KEY UPDATE address_key = address_key'
    )->execute([self::keyFor($address)]);
  }

  public static function filterRecipients(Swift_Mime_SimpleMessage $message) {
    $lookup = Doctrine_Manager::connection()->getDbh()->prepare(
      'SELECT 1 FROM mail_suppression WHERE address_key = ?'
    );
    $remaining = 0;
    foreach (['To', 'Cc', 'Bcc'] as $header) {
      $recipients = (array) $message->{'get' . $header}();
      foreach ($recipients as $address => $name) {
        $lookup->execute([self::keyFor($address)]);
        if ($lookup->fetchColumn()) {
          unset($recipients[$address]);
        }
      }
      if ($recipients !== (array) $message->{'get' . $header}()) {
        $message->{'set' . $header}($recipients);
      }
      $remaining += count($recipients);
    }
    return $remaining > 0;
  }
}
