<?php
/*
 * Copyright (c) 2016, webvariants GmbH <?php Co. KG, http://www.webvariants.de
 *
 * This file is released under the terms of the MIT license. You can find the
 * complete text in the attached LICENSE file or online at:
 *
 * http://www.opensource.org/licenses/mit-license.php
 */

class myUser extends sfGuardSecurityUser {

  const CREDENTIAL_SYSTEM = 'system';
  const CREDENTIAL_ADMIN = 'admin';
  const CREDENTIAL_USER = 'user';
  const SESSION_WIDGETVAL_IDCODE = 'widgetval_idcode';
  const SESSION_WIDGETVAL_ON = 'widgetval_on';
  private const SESSION_ACCESS = 'session_access';
  private $accessChecked = false;

  public function getUserId() {
    return $this->getGuardUser()->getId();
  }

  public function getFirstName() {
    return $this->getGuardUser()->getFirstName();
  }

  public function isNotBlocked() {
    return $this->isAuthenticated() && ($this->hasCredential(array(
          self::CREDENTIAL_USER,
          self::CREDENTIAL_ADMIN,
          self::CREDENTIAL_SYSTEM
        ), false));
  }

  public function signIn($user, $remember = false, $con = null) {
    $storage = sfContext::getInstance()->getStorage();
    if ($storage instanceof policatSessionStorage) {
      $storage->needSession();
    }

    parent::signIn($user, $remember, $con);

    $this->setAttribute(self::SESSION_ACCESS, self::accessState($user));
    $this->accessChecked = true;
  }

  private static function accessState(sfGuardUser $user) {
    $roles = $user->getAllPermissionNames();
    sort($roles);
    return hash('sha256', json_encode([$user->getId(), $user->getPassword(), $user->getEmailAddress(),
      $user->getIsSuperAdmin(), $roles], JSON_THROW_ON_ERROR));
  }

  public function isAuthenticated() {
    if (!parent::isAuthenticated()) {
      return false;
    }
    if (!$this->accessChecked) {
      $this->accessChecked = true;
      $user = $this->getGuardUser();
      if (!$user || !$user->getIsActive()
          || !hash_equals(self::accessState($user), (string)$this->getAttribute(self::SESSION_ACCESS))) {
        $this->signOut();
        return false;
      }
    }
    return true;
  }

  public function signOut() {
    parent::signOut();
    $this->user = null;
    $this->getAttributeHolder()->remove(self::SESSION_ACCESS);
    $this->accessChecked = false;
  }

  public function getReferer($default) {
    $target = $default ?: parent::getReferer($default);
    if (!is_string($target)) {
      return '@homepage';
    }
    $origin = sfContext::getInstance()->getRequest()->getUriPrefix();
    if (str_starts_with($target, $origin . '/')) {
      $target = substr($target, strlen($origin));
    }
    if (!str_starts_with($target, '/') || str_starts_with($target, '//')
        || str_contains($target, chr(92)) || preg_match('/[[:cntrl:]]/', $target)) {
      return '@homepage';
    }
    return $target;
  }

  private $__cache_link_campaign = array();

  public function linkCampaign($campaign, $maxlen = null, $text = null, $css_class = '', $hide_if_no_link = false) {
    $guardUser = $this->getGuardUser();

    if (is_object($campaign) && $campaign instanceof sfOutputEscaperIteratorDecorator) {
      $campaign = $campaign->getRawValue();
      /* @var $campaign Campaign */
    }

    if (!$guardUser || !$campaign) {
      return '';
    }

    $context = sfContext::getInstance();

    $name = $campaign->getName();
    if ($text) {
      $name = $text;
    }

    if ($maxlen) {
      $context->getConfiguration()->loadHelpers('Text');
      $short = truncate_text($name, $maxlen, '…');
    } else {
      $short = $name;
    }

    if (!array_key_exists($campaign->getId(), $this->__cache_link_campaign)) {
      $this->__cache_link_campaign[$campaign->getId()] = $guardUser->hasPermission(myUser::CREDENTIAL_ADMIN) || $guardUser->isCampaignMember($campaign);
    }

    if ($this->__cache_link_campaign[$campaign->getId()]) {
      $link = $context->getRouting()->generate('campaign_edit_', array('id' => $campaign->getId()));
    } else {
      $link = null;
    }

    if ($link) {
      printf('<a class="%s" href="%s" title="%s">%s</a>', $css_class, $link, $short !== $name ? Util::enc($name) : '', Util::enc($short));
    } else {
      if (!$hide_if_no_link) {
        printf('<span class="%s" title="%s">%s</span>', $css_class, $short !== $name ? Util::enc($name) : '', Util::enc($short));
      }
    }
  }

  private $__cache_link_petition = array();

  public function linkPetition($petition, $maxlen = null, $text = null, $css_class = '', $hide_if_no_link = false, $route = 'petition_overview') {
    $guardUser = $this->getGuardUser();

    if (is_object($petition) && $petition instanceof sfOutputEscaperIteratorDecorator) {
      $petition = $petition->getRawValue();
      /* @var $petition Petition */
    }

    if (!$guardUser || !$petition) {
      return '';
    }

    $context = sfContext::getInstance();

    $name = $petition->getName();
    if ($text !== null) {
      $name = $text;
    }

    if ($maxlen) {
      $context->getConfiguration()->loadHelpers('Text');
      $short = truncate_text($name, $maxlen, '…');
    } else {
      $short = $name;
    }

    if (!array_key_exists($petition->getId(), $this->__cache_link_petition)) {
      $this->__cache_link_petition[$petition->getId()] = $guardUser->hasPermission(myUser::CREDENTIAL_ADMIN) || $guardUser->isPetitionMember($petition, true);
    }

    if ($this->__cache_link_petition[$petition->getId()]) {
      $link = $context->getRouting()->generate($route, array('id' => $petition->getId()));
    } else {
      $link = null;
    }

    if ($link) {
      printf('<a class="%s" href="%s" title="%s">%s</a>', $css_class, $link, $short !== $name ? Util::enc($name) : '', Util::enc($short));
    } else {
      if (!$hide_if_no_link) {
        printf('<span class="%s" title="%s">%s</span>', $css_class, $short !== $name ? Util::enc($name) : '', Util::enc($short));
      }
    }
  }

  private $__cache_link_widget = array();

  public function linkWidget($widget, $text = null, $css_class = '', $hide_if_no_link = false) {
    $guardUser = $this->getGuardUser();

    if (is_object($widget) && $widget instanceof sfOutputEscaperIteratorDecorator) {
      $widget = $widget->getRawValue();
      /* @var $widget Petition */
    }

    if (!$guardUser || !$widget) {
      return '';
    }

    $context = sfContext::getInstance();

    $name = $widget->getId();
    if (is_string($text)) {
      $name = $text;
    }

    if (!array_key_exists($widget->getId(), $this->__cache_link_widget)) {
      $this->__cache_link_widget[$widget->getId()] = $guardUser->getId() == $widget->getUserId() || $guardUser->hasPermission(myUser::CREDENTIAL_ADMIN) || $guardUser->isPetitionMember($widget->getPetition());
    }

    if ($this->__cache_link_widget[$widget->getId()]) {
      $link = $context->getRouting()->generate('widget_edit', array('id' => $widget->getId()));
    } else {
      $link = null;
    }

    if ($link) {
      printf('<a class="%s" href="%s">%s</a>', $css_class, $link, Util::enc($name));
    } else {
      if (!$hide_if_no_link) {
        printf('<span class="%s">%s</span>', $css_class, Util::enc($name));
      }
    }
  }

}
