<?php

// Swift catches some recipient rejections internally. Keep only the SMTP class,
// never the server text or recipient addresses.
final class MailResponses implements Swift_Events_ResponseListener {
  private $code;
  public function __construct(public readonly Swift_Transport $transport) {
  }

  public function reset() {
    $this->code = 0;
  }

  public function responseReceived(Swift_Events_ResponseEvent $evt) {
    if (!$evt->isValid()) {
      $this->code = max($this->code, (int) substr($evt->getResponse(), 0, 3));
    }
  }

  public function code() {
    return $this->code;
  }
}
