<?php

/*
 * Copyright (c) 2016, webvariants GmbH <?php Co. KG, http://www.webvariants.de
 *
 * This file is released under the terms of the MIT license. You can find the
 * complete text in the attached LICENSE file or online at:
 *
 * http://www.opensource.org/licenses/mit-license.php
 */

/**
 * api (V2) actions.
 *
 * @package    policat
 * @subpackage api_v2
 * @author     Martin
 */
class api_v2_incommingActions extends policatActions {

  /**
   * Bounce
   *
   * @param sfRequest $request A request object
   */
  public function executeBounce(sfWebRequest $request) {
    $response = $this->getResponse();
    if ($response instanceof sfWebResponse) {
      $response->addCacheControlHttpHeader('no-cache');
    }

    $this->checkAuthToken();

    $time = time();
    $data = $this->getJsonRequestData(false);

    $config = $this->getBounceConfig();
    if (!$config || !$data) {
      return $this->renderJson(array('status' => 'no data'));
    }

    if ($config['grouping']) {
      foreach ($data as $data_i) {
        if (is_array($data_i)) {
          $this->handleBounceData($data_i, $config, $time);
        }
      }
    } else {
      $this->handleBounceData($data, $config, $time);
    }

    return $this->renderJson(array('status' => 'ok'));
  }

  /**
   * Block
   *
   * @param sfRequest $request A request object
   */
  public function executeBlocked(sfWebRequest $request) {
    $response = $this->getResponse();
    if ($response instanceof sfWebResponse) {
      $response->addCacheControlHttpHeader('no-cache');
    }

    $this->checkAuthToken();

    $time = time();
    $data = $this->getJsonRequestData(false);

    $config = $this->getBlockedConfig();
    if (!$config || !$data) {
      return $this->renderJson(array('status' => 'no data'));
    }

    if ($config['grouping']) {
      foreach ($data as $data_i) {
        if (is_array($data_i)) {
          $this->handleBlockedData($data_i, $config, $time);
        }
      }
    } else {
      $this->handleBlockedData($data, $config, $time);
    }

    return $this->renderJson(array('status' => 'ok'));
  }

  private function isMatch($config, $data, $required = false) {
    if ($config['match'] && is_array($config['match'])) {
      foreach ($config['match'] as $key => $value) {
        if (!array_key_exists($key, $data) || $data[$key] !== $value) {
          return false;
        }
      }

      return true;
    }

    return !$required;
  }

  private function handleBounceData($data, $config, $time, $match_required = false) {
    if (!$this->isMatch($config, $data, $match_required)) {
      return false;
    }

    $emailField = $config['email'];
    if (!$emailField) {
      return false;
    }

    $email = array_key_exists($emailField, $data) && is_string($data[$emailField]) ? $data[$emailField] : null;
    $id = $config['id'] && array_key_exists($config['id'], $data) && is_string($data[$config['id']]) ? $data[$config['id']] : null;
    $campaign = $config['campaign'] && array_key_exists($config['campaign'], $data) && is_string($data[$config['campaign']]) ? $data[$config['campaign']] : null;
    $blocked = $config['blocked'] && array_key_exists($config['blocked'], $data) && is_scalar($data[$config['blocked']]) ? $data[$config['blocked']] : null;
    $hard_bounce = $config['hard_bounce'] && array_key_exists($config['hard_bounce'], $data) && is_scalar($data[$config['hard_bounce']]) ? $data[$config['hard_bounce']] : null;
    $error_related_to = $config['error_related_to'] && array_key_exists($config['error_related_to'], $data) && is_scalar($data[$config['error_related_to']]) ? $data[$config['error_related_to']] : null;
    $error = $config['error'] && array_key_exists($config['error'], $data) && is_scalar($data[$config['error']]) ? $data[$config['error']] : null;

    return $this->persist($config, $id, $email, $campaign, $blocked, $hard_bounce, $error_related_to, $error, $time);
  }

  private function handleBlockedData($data, $config, $time, $match_required = false) {
    if (!$this->isMatch($config, $data, $match_required)) {
      return false;
    }

    $emailField = $config['email'];
    if (!$emailField) {
      return false;
    }

    $email = array_key_exists($emailField, $data) && is_string($data[$emailField]) ? $data[$emailField] : null;
    $id = $config['id'] && array_key_exists($config['id'], $data) && is_string($data[$config['id']]) ? $data[$config['id']] : null;
    $campaign = $config['campaign'] && array_key_exists($config['campaign'], $data) && is_string($data[$config['campaign']]) ? $data[$config['campaign']] : null;
    $blocked = true;
    $hard_bounce = false;
    $error_related_to = $config['error_related_to'] && array_key_exists($config['error_related_to'], $data) && is_scalar($data[$config['error_related_to']]) ? $data[$config['error_related_to']] : null;
    $error = $config['error'] && array_key_exists($config['error'], $data) && is_scalar($data[$config['error']]) ? $data[$config['error']] : null;

    return $this->persist($config, $id, $email, $campaign, $blocked, $hard_bounce, $error_related_to, $error, $time);
  }

  private function persist($config, $id, $email, $campaign, $blocked, $hard_bounce, $error_related_to, $error, $time) {
    $campaign_prefix = $config['campaign_prefix'];
    if ($campaign_prefix) {
      if (!$campaign || strpos($campaign, $campaign_prefix . '-') !== 0) {
        return false;
      }

      $campaign = substr($campaign, strlen($campaign_prefix) + 1);
    }

    $hard_bounce = filter_var($hard_bounce, FILTER_VALIDATE_BOOLEAN);
    $this->parse($id, $idKey, $idNumber);
    switch ($idKey) {
      case 'Signing':
        $this->recordSigningBounce($idNumber, $email, $blocked, $hard_bounce, $error_related_to, $error, $time);
        break;

      case 'Targets':
        $petition = PetitionTable::getInstance()->find($idNumber);
        if ($hard_bounce && $petition && !$petition->isGeoKind() && $petition->isEmailKind()) {
          $targets = $petition->getEmailTargets();
          if (is_string($targets)) {
            $targets = json_decode($targets, true);
          }
          foreach ((array) $targets as $key => $value) {
            $address = is_int($key) ? $value : $key;
            if (is_string($address) && $this->equalEmail($address, $email)) {
              MailSuppression::record($address);
              break;
            }
          }
        }
        break;

      case 'Contact':
        $contact = ContactTable::getInstance()->findOneById($idNumber);
        /* @var $contact Contact */
        if ($contact && $contact->getId()) {
          if (!$this->equalEmail($contact->getEmail(), $email)) {
            break;
          }

          if ($hard_bounce) {
            MailSuppression::record($email);
          }
          $contact->setBounce(1);
          $contact->setBounceAt(gmdate('Y-m-d H:i:s', $time));
          $contact->setBounceBlocked($blocked ? 1 : 0);
          $contact->setBounceHard($hard_bounce ? 1 : 0);
          $contact->setBounceRelatedTo($error_related_to);
          $contact->setBounceError($error);
          $contact->save();
          /* @var $contact Contact */

          $ticket = TicketTable::getInstance()->generate(array(
              TicketTable::CREATE_TARGET_LIST => $contact->getMailingList(),
              TicketTable::CREATE_KIND => TicketTable::KIND_TARGET_LIST_BOUNCE,
              TicketTable::CREATE_CHECK_DUPLICATE => true,
          ));
          if ($ticket) {
            $ticket->save();
            $ticket->notifyAdmin();
          }
        }

        break;
    }

    switch ($campaign) {
      case 'Testmail':
        $store_entry = StoreTable::getInstance()->findByKey(StoreTable::INTERNAL_LAST_TESTING_BOUNCE, true);
        $store_entry->setValue(date('Y-m-d H:i:s') . " $email, blocked: $blocked, hard: $hard_bounce, related: $error_related_to, error: $error");
        $store_entry->save();
        break;
    }

    return true;
  }

  private function recordSigningBounce($id, $email, $blocked, $hard, $related, $error, $time) {
    $table = PetitionSigningTable::getInstance();
    $con = $table->getConnection();
    $con->beginTransaction();
    try {
      $con->execute('SELECT id FROM petition_signing WHERE id = ? FOR UPDATE', [$id])->closeCursor();
      $signing = $table->find($id);
      if ($signing && $this->equalEmail($signing->getEmail(), $email)) {
        if ($hard) {
          MailSuppression::record($email);
        }
        $setting = StoreTable::getInstance()->findByKey(StoreTable::EMAIL_DELETE_HARD_BOUCNE_IMMEDIATELY);
        if ($hard && $signing->getVerified() != PetitionSigning::VERIFIED_YES && $setting && $setting->getValue()) {
          $petition = $signing->getPetitionId();
          $signing->delete();
          $con->exec('UPDATE petition SET deleted_hard_bounces = deleted_hard_bounces + 1 WHERE id = ?', [$petition]);
        } elseif (!$signing->getBounceHard()) {
          $signing->setBounce(1);
          $signing->setBounceAt(gmdate('Y-m-d H:i:s', $time));
          $signing->setBounceBlocked($blocked ? 1 : 0);
          $signing->setBounceHard($hard ? 1 : 0);
          $signing->setBounceRelatedTo($related);
          $signing->setBounceError($error);
          $signing->save();
        }
      }
      $con->commit();
    } catch (Throwable $e) {
      $con->rollback();
      throw $e;
    }
  }

  private function parse($subject, &$key, &$number) {
    if (preg_match('/^([a-zA-Z-]+)-(\d+)$/', (string) $subject, $matches)) {
      $key = $matches[1];
      $number = $matches[2];
    } else {
      $key = null;
      $number = null;
    }
  }

  private function checkAuthToken() {
    $token = $this->getToken();
    if (!$token) {
      $this->forward403('Missing auth config.');
    }

    $auth_user = array_key_exists('PHP_AUTH_USER', $_SERVER) ? $_SERVER['PHP_AUTH_USER'] : null;
    $auth_password = array_key_exists('PHP_AUTH_PW', $_SERVER) ? $_SERVER['PHP_AUTH_PW'] : null;

    if ($auth_user !== 'token' || !is_string($auth_password) || !hash_equals($token, $auth_password)) {
      $this->forward403();
    }
  }

  private function getToken() {
    $api = sfConfig::get('app_mail_api');
    if (!is_array($api) || !array_key_exists('token', $api) || !is_string($api['token'])) {
      return false;
    }

    return $api['token'];
  }

  private function getBounceConfig() {
    $api = sfConfig::get('app_mail_api');
    if (!is_array($api) || !array_key_exists('bounce', $api) || !is_array($api['bounce'])) {
      return false;
    }

    $bounce = $api['bounce'];

    foreach (array('match', 'token', 'grouping', 'email', 'id', 'campaign', 'campaign_prefix', 'blocked', 'hard_bounce', 'error_related_to', 'error') as $field) {
      if (!array_key_exists($field, $bounce)) {
        $bounce[$field] = null;
      }
    }

    return $bounce;
  }

  private function getBlockedConfig() {
    $api = sfConfig::get('app_mail_api');
    if (!is_array($api) || !array_key_exists('blocked', $api) || !is_array($api['blocked'])) {
      return false;
    }

    $block = $api['blocked'];

    foreach (array('match', 'token', 'grouping', 'email', 'id', 'campaign', 'campaign_prefix', 'error_related_to', 'error') as $field) {
      if (!array_key_exists($field, $block)) {
        $block[$field] = null;
      }
    }

    return $block;
  }

  private function equalEmail($a, $b) {
    return is_string($b) && trim($b) !== '' && strcasecmp(trim($a), trim($b)) === 0;
  }

  /**
   * Mixed
   *
   * @param sfRequest $request A request object
   */
  public function executeMixed(sfWebRequest $request) {
    $response = $this->getResponse();
    if ($response instanceof sfWebResponse) {
      $response->addCacheControlHttpHeader('no-cache');
    }

    $this->checkAuthToken();

    $time = time();
    $data = $this->getJsonRequestData(false);
    if (!$data) {
      return $this->renderJson(array('status' => 'no data'));
    }

    $config_bounce = $this->getBounceConfig();
    $config_blocked = $this->getBlockedConfig();

    foreach ($data as $data_i) {
      if (is_array($data_i)) {
        if ($config_bounce) {
          $this->handleBounceData($data_i, $config_bounce, $time, true);
        }
        if ($config_blocked) {
          $this->handleBlockedData($data_i, $config_blocked, $time, true);
        }
      }
    }


    return $this->renderJson(array('status' => 'ok'));
  }

}
