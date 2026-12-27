<?php
require 'config/ProjectConfiguration.class.php';
$config = ProjectConfiguration::getApplicationConfiguration('frontend', 'prod', false);
sfContext::createInstance($config);

class QueueTestTransport extends Swift_SmtpTransport {
    public function start() {
        if ($_SERVER['argv'][1] === 'before') {
            exit(73);
        }
        parent::start();
    }

    public function send(Swift_Mime_SimpleMessage $message, &$failedRecipients = null) {
        $mode = $_SERVER['argv'][1];
        if ($mode === 'permanent') {
            throw new Swift_TransportException('Rejected', 550);
        }
        if ($mode === 'temporary' || $mode === 'retry') {
            throw new Swift_TransportException('Unavailable', 451);
        }
        if ($mode === 'overlap') {
            usleep(500000);
        }
        $count = parent::send($message, $failedRecipients);
        if ($mode === 'uncertain') {
            exit(73);
        }
        return $count;
    }
}

$spool = new policatDoctrineSpool('MailMessage', 'messagePlain', 'getSpooledMessages');
$spool->setMessageLimit(5);
$spool->setTimeLimit(5);
$spool->flushQueue(new QueueTestTransport('mail', 1025));
