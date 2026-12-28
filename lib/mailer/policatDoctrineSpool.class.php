<?php

/**
 * policatDoctrineSpool is a spool that uses Doctrine.
 *
 * Example schema:
 *
 *  MailMessage:
 *   actAs: { Timestampable: ~ }
 *   columns:
 *     message: { type: clob, notnull: true }
 *
 * @package    symfony
 * @subpackage mailer
 * @author     Fabien Potencier <fabien.potencier@symfony-project.com>
 * @version    SVN: $Id$
 */
class policatDoctrineSpool extends Swift_ConfigurableSpool
{
  protected
    $model = null,
    $column = null,
    $method = null;

  /**
   * Constructor.
   *
   * @param string The Doctrine model to use to store the messages (MailMessage by default)
   * @param string The column name to use for message storage (message by default)
   * @param string The method to call to retrieve the query to execute (optional)
   */
  public function __construct($model = 'MailMessage', $column = 'message', $method = 'createQuery')
  {
    $this->model = $model;
    $this->column = $column;
    $this->method = $method;
  }

  /**
   * Tests if this Transport mechanism has started.
   *
   * @return boolean
   */
  public function isStarted()
  {
    return true;
  }

  /**
   * Starts this Transport mechanism.
   */
  public function start()
  {
  }

  /**
   * Stops this Transport mechanism.
   */
  public function stop()
  {
  }

  /**
   * Stores a message in the queue.
   *
   * @param Swift_Mime_SimpleMessage $message The message to store
   */
  public function queueMessage(Swift_Mime_SimpleMessage $message)
  {
    $started = hrtime(true);
    $object = new $this->model;

    if (!$object instanceof Doctrine_Record)
    {
      throw new InvalidArgumentException('The mailer message object must be a Doctrine_Record object.');
    }

    $object->{$this->column} = serialize($message);
    if ($message instanceof ParticipationMessage) {
      $message->enqueue($object);
    } else {
      $object->save();
    }

    Telemetry::mail('enqueue', $started);
    $object->free(true);
  }

  private const RETRY_SECONDS = [60, 300, 900, 3600, 14400];
  private $responses;

  public function flushQueue(Swift_Transport $transport, &$failedRecipients = null)
  {
    $table = Doctrine_Core::getTable($this->model);
    $pdo = $table->getConnection()->getDbh();
    $started = time();
    $messages = $table->{$this->method}()->limit($this->getMessageLimit())->execute();
    if (!$this->responses || $this->responses->transport !== $transport) {
      $this->responses = new MailResponses($transport);
      $transport->registerPlugin($this->responses);
    }

    $count = 0;
    $lifetimes = [];
    foreach ($messages as $row) {
      if ($this->getTimeLimit() && time() - $started >= $this->getTimeLimit()) {
        break;
      }
      $id = $row->getId();
      $attempt = $row->getAttempts() + 1;
      $message = unserialize($row->{$this->column});
      SupporterLink::dispatch($message, time(), $lifetimes);
      $this->responses->reset();
      $start = hrtime(true);
      try {
        if (!$transport->isStarted()) {
          $transport->start();
        }
      } catch (Swift_TransportException $error) {
        // No envelope was submitted. A connection failure can safely be retried.
        $this->failure($pdo, $id, $attempt, $error->getCode() ?: 421, $start, true);
        continue;
      }

      if (($message instanceof ParticipationMessage && !$message->eligible($pdo))
          || ($message instanceof TicketNoticeMessage && !$message->isOpen($pdo))
          || !MailSuppression::filterRecipients($message)) {
        $start = hrtime(true);
        $cancel = $pdo->prepare('DELETE FROM mail_message WHERE id = ? AND due_at IS NOT NULL');
        $cancel->execute([$id]);
        if ($cancel->rowCount()) Telemetry::mail('cancel', $start);
        continue;
      }

      // Persist uncertainty before crossing the transport boundary. A competing
      // worker with a stale snapshot cannot claim a later attempt.
      $start = hrtime(true);
      if (!$this->claim($pdo, $id, $attempt)) {
        continue;
      }
      Telemetry::mail('claim', $start);
      $start = hrtime(true);
      $failed = [];
      try {
        $sent = $transport->send($message, $failed);
      } catch (Swift_TransportException $error) {
        $this->failure($pdo, $id, $attempt, $error->getCode(), $start);
        try {
          $transport->stop();
        } catch (Swift_TransportException $ignored) {
          // A disconnect cannot change the delivery outcome.
        }
        continue;
      }
      $count += $sent;
      if ($failed) {
        $failedRecipients = array_merge((array) $failedRecipients, $failed);
      }
      if ($sent > 0 && !$failed) {
        Telemetry::mail('send', $start);
        $pdo->prepare('DELETE FROM mail_message WHERE id = ?')->execute([$id]);
      } elseif (!$sent) {
        $this->failure($pdo, $id, $attempt, $this->responses->code(), $start);
      } else {
        Telemetry::mail('uncertain', $start);
      }
      // Partial acceptance stays uncertain. Retrying the whole envelope could
      // duplicate deliveries to recipients who already accepted it.
    }
    $messages->free();
    return $count;
  }

  private function claim(PDO $pdo, $id, $attempt) {
    $claim = $pdo->prepare("UPDATE mail_message SET outcome = 'uncertain', due_at = NULL,
        attempts = attempts + 1, updated_at = UTC_TIMESTAMP()
        WHERE id = ? AND attempts = ? AND due_at <= UNIX_TIMESTAMP()");
    $claim->execute([$id, $attempt - 1]);
    return $claim->rowCount() === 1;
  }

  private function failure(PDO $pdo, $id, $attempt, $code, $start, $beforeSend = false) {
    if ($code < 400 || $code >= 600) {
      if (!$beforeSend) Telemetry::mail('uncertain', $start);
      return;
    }
    $delay = $code < 500 ? (self::RETRY_SECONDS[$attempt - 1] ?? null) : null;
    $outcome = $code >= 500 ? 'permanent' : ($delay ? 'temporary' : 'exhausted');
    $condition = $beforeSend ? 'due_at <= UNIX_TIMESTAMP()' : "outcome = 'uncertain' AND message <> ''";
    $update = $pdo->prepare("UPDATE mail_message SET outcome = ?, due_at = UNIX_TIMESTAMP() + ?,
        attempts = ?, updated_at = UTC_TIMESTAMP() WHERE id = ? AND attempts = ? AND $condition");
    $update->execute([$outcome, $delay, $attempt, $id, $beforeSend ? $attempt - 1 : $attempt]);
    if ($update->rowCount()) Telemetry::mail($outcome, $start);
  }
}
