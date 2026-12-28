<?php

/*
 * Copyright (c) 2016, webvariants GmbH <?php Co. KG, http://www.webvariants.de
 *
 * This file is released under the terms of the MIT license. You can find the
 * complete text in the attached LICENSE file or online at:
 *
 * http://www.opensource.org/licenses/mit-license.php
 */

class policatSendEmailsTask extends sfBaseTask {

  /**
   * @see sfTask
   */
  protected function configure() {
    $this->addOptions(array(
        new sfCommandOption('status', null, sfCommandOption::PARAMETER_NONE, 'Report aggregate delivery outcomes without sending'),
        new sfCommandOption('application', null, sfCommandOption::PARAMETER_OPTIONAL, 'The application name', 'frontend'),
        new sfCommandOption('env', null, sfCommandOption::PARAMETER_REQUIRED, 'The environment', 'prod'),
        new sfCommandOption('message-limit', null, sfCommandOption::PARAMETER_OPTIONAL, 'The maximum number of messages to send', 100),
        new sfCommandOption('time-limit', null, sfCommandOption::PARAMETER_OPTIONAL, 'The time limit for sending messages (in seconds)', 5),
        new sfCommandOption('repeats', null, sfCommandOption::PARAMETER_OPTIONAL, 'Repeat sending n-times to get continous mail flow.', 11),
    ));

    $this->namespace = 'policat';
    $this->name = 'send-emails';

    $this->briefDescription = 'Sends emails stored in a queue';

    $this->detailedDescription = '';
  }

  protected function execute($arguments = array(), $options = array()) {
    sfContext::createInstance($this->configuration);

    if ($options['status']) {
      $this->reportStatus();
      return;
    }
    $spool = $this->getMailer()->getSpool();
    $spool->setMessageLimit($options['message-limit']);
    $spool->setTimeLimit($options['time-limit']);

    $start_time = time();

    $last_time = $start_time + $options['time-limit'] * ($options['repeats'] - 1);
    $i = 0;
    $sum = 0;
    do {
      $i++;
      $sent = $this->getMailer()->flushQueue();
      $sum += $sent;
      if ($sent) {
        $this->logSection('emails', sprintf('[%s] sent %s emails', $i, $sent));
      }
      $time = time();
      $diff = $time - $start_time;

      $wait = ($options['time-limit'] - $diff) % $options['time-limit'];
      if ($wait < 0) {
        $wait = $wait + $options['time-limit'];
      }
      if ($wait === 0) {
        $wait = $options['time-limit'];
      }

      if ($wait + $time <= $last_time) {
        sleep($wait);
      } else {
        break;
      }
    } while (time() <= $last_time);

    if (!$sum) {
      $this->logSection('emails', sprintf('No emails sent.'));
    }

  }

  private function reportStatus() {
    $pdo = Doctrine_Manager::connection()->getDbh();
    $uncertain = 0;
    foreach ($pdo->query('SELECT outcome, COUNT(*) AS total FROM mail_message GROUP BY outcome') as $row) {
      if ($row['outcome'] === 'uncertain') $uncertain = (int) $row['total'];
      if (in_array($row['outcome'], ['ready', 'temporary', 'permanent', 'exhausted', 'uncertain'], true)) {
        $this->logSection('emails', sprintf('%s: %d', $row['outcome'], $row['total']));
      }
    }
    Telemetry::queueStatus($pdo, $uncertain);
  }
}
