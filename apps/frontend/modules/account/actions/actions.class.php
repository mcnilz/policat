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
 * account actions.
 *
 * @property Invitation $invitation
 *
 * @package    policat
 * @subpackage account
 * @author     Martin
 */
class accountActions extends policatActions {

  /**
   * Executes register action
   *
   * @param sfWebRequest $request A request object
   */
  public function executeRegister(sfWebRequest $request) {
    if (!LocalFormProtection::registrationEnabled())
      return $this->notFound();

    $this->getResponse()->setHttpHeader('Cache-Control', 'private, no-store');
    if ($request->isMethod('get') && $request->getGetParameter('check')) {
      return $this->renderPartial('account/captcha', []);
    }

    $this->invitation = InvitationTable::getInstance()->findByIdCode($request->getParameter('invitation'));

    $user = new sfGuardUser();

    $this->form = new RegisterForm($user);

    if ($request->getGetParameter('widgetval')) {
      $storage = sfContext::getInstance()->getStorage();
      if ($storage instanceof policatSessionStorage) {
        $storage->needSession();
      }
      $this->getUser()->setAttribute(myUser::SESSION_WIDGETVAL_ON, 1);
    }

    if ($request->isMethod('post')) {
      if (!LocalFormProtection::accepts($request, 'register')) {
        return $this->ajax()->htmlPartial('.registration-check', 'account/captcha', [])->alert('Check your answer or wait ten minutes, then reload the page.', 'Error', null, null, false, 'error')->render();
      }

      $this->form->bind($request->getPostParameter($this->form->getName()));

      if ($this->form->isValid()) {
        $user->setIsActive(false);

        $user = $this->form->updateObject();
        $user->setUsername($user->getEmailAddress());

        $user->setValidationKind(sfGuardUserTable::VALIDATION_KIND_REGISTER_LINK);
        $user->randomValidationCode();

        $user->save();
        $user->addPermissionByName(myUser::CREDENTIAL_USER);

        $subject = 'validate register';
        $body = "#VALIDATION-URL#";

        $store = StoreTable::getInstance()->findByKeyAndLanguageWithFallback(StoreTable::REGISTER_MAIL, $user->getLanguageId());
        if ($store) {
          $subject = $store->getField('subject');
          $body = $store->getField('body');
        }

        $subst_escape = array(
            '#VALIDATION-URL#' => $this->generateUrl('register_validation', array('id' => $user->getId(), 'code' => $user->getValidationCode()), true),
            '#USER-NAME#' => $user->getFullName()
        );

        UtilMail::send('Register', 'User-' . $user->getId(), null, $user->getEmailAddress(), $subject, $body, null, null, $subst_escape, null, array(), true);

        if ($this->invitation) {
          $this->invitation->setRegisterUser($user);
          $this->invitation->save();
        }

        $mail = StoreTable::getInstance()->getValueCached(StoreTable::EMAIL_ADDRESS);
        return $this->ajax()
            ->form($this->form)
            ->attr('#register_form input, #register_form select, #register_form button', 'disabled', 'disabled')
            ->modal('#login_modal', 'hide')
            ->hide('#register_form')
            ->show('#login_form')
            ->scroll()
            ->info("To activate your user account, you have to verify your email address. "
              . "Look for the verification email in your inbox and click the link in the email. A confirmation "
              . "message will appear in your web browser. Didn't get the email? Check your spam folder to make "
              . "sure it didn't end up there. Add the email address $mail to your address book.", 'Account created.', '.register-success', 'append')->render();
      } else {
        return $this->ajax()->htmlPartial('.registration-check', 'account/captcha', [])->form($this->form)->render();
      }
    }

    $this->includeSelectFilter();
  }

  public function executeRegisterValidation(sfWebRequest $request) {
    if (!LocalFormProtection::registrationEnabled())
      return $this->notFound();

    $id = $request->getParameter('id');
    $code = $request->getParameter('code');

    if ($this->getUser()->isAuthenticated() && $this->getGuardUser()->getId() == $id) {
      return $this->redirect($this->generateUrl('dashboard'));
    }

    $user = sfGuardUserTable::getInstance()->getByRegisterValidationByLink($id, $code, false);

    if ($user) {
      $user->setIsActive(true);
      $user->setValidationKind(sfGuardUserTable::VALIDATION_KIND_NONE);
      $user->save();
      $widgets_connected = WidgetTable::getInstance()->updateByEmailToUser($user);

      $invitation = $user->getInvitation();
      if ($invitation) {
        $invitation->applyToUser($user);
      }

      $this->user = $user;
      $this->widgets_connected = $widgets_connected;
    }
  }

  public function executeInvitation(sfWebRequest $request) {
    $this->invitation = InvitationTable::getInstance()->findByIdCode($request->getParameter('code'));

    $this->form = new BaseForm();
    $this->form->getWidgetSchema()->setNameFormat('transferinvitation[%s]');

    if ($request->isMethod('POST') && $this->invitation) {
      $this->form->bind($request->getParameter($this->form->getName()));

      if ($this->form->isValid()) {
        $this->invitation->applyToUser($this->getGuardUser());
        $this->redirect('dashboard');
      } else {
        $this->redirect('homepage');
      }
    }
  }

  public function executeAjaxSignin($request) {
    /* @var $request sfWebRequest */
    if (!$request->isXmlHttpRequest())
      $this->redirect('@sf_guard_signin');

    $user = $this->getUser();
    if ($user->isAuthenticated())
      return $this->redirect('@homepage');

    $class = sfConfig::get('app_sf_guard_plugin_signin_form', 'sfGuardFormSignin');
    $this->form = new $class();

    if ($request->isMethod('post')) {
      $this->form->bind($request->getParameter('signin'));
      if ($this->form->isValid()) {
        $values = $this->form->getValues();
        $this->getUser()->signin($values['user'], array_key_exists('remember', $values) ? $values['remember'] : false);
        if ($this->getUser()->getAttribute(myUser::SESSION_WIDGETVAL_ON) && $this->getUser()->getAttribute(myUser::SESSION_WIDGETVAL_IDCODE)) {
          $signinUrl = $this->generateUrl('widgetval', array('code' => $this->getUser()->getAttribute(myUser::SESSION_WIDGETVAL_IDCODE)));
          $this->getUser()->setAttribute(myUser::SESSION_WIDGETVAL_IDCODE, null);
          $this->getUser()->setAttribute(myUser::SESSION_WIDGETVAL_ON, null);
        }
        if (!isset($signinUrl)) {
          if (($request instanceof sfWebRequest) && ($request->getPostParameter('target'))) {
            if ($request->getPostParameter('target') == 'dashboard') {
              if ($this->getUser()->hasCredential(myUser::CREDENTIAL_ADMIN)) {
                $signinUrl = $this->generateUrl('admin', array(), true);
              } else {
                $signinUrl = $this->generateUrl('dashboard', array(), true);
              }
            }
          } elseif (($request instanceof sfWebRequest) && ($request->getPostParameter('href'))) {
            $signinUrl = $request->getPostParameter('href');
          } else {
            $signinUrl = sfConfig::get('app_sf_guard_plugin_success_signin_url', $user->getReferer($request->getReferer()));
          }
        }
        return $this->ajax()->redirect($signinUrl ? $signinUrl : $this->generateUrl('homepage'))->render();
      } else {
//        return $this->dom()->form($this->form)->render();
        return
            $this->ajax()
            ->alert('Wrong user name or password.', 'Error', '#login_modal .modal-body', null, true)
            ->render();
      }
    } else {

      return $this->ajax()->appendComponent('body', 'account', 'ajaxSignin')->modal('#login_modal')->render();
    }
  }

  public function executeProfile(sfWebRequest $request) {
    $user = $this->getGuardUser();
    $this->form = new ProfileForm($user);

    if ($request->isMethod('post')) {
      $this->form->bind($request->getPostParameter($this->form->getName()));

      if ($this->form->isValid()) {
        $user = $this->form->updateObject();
        $user->setUsername($user->getEmailAddress());
        $user->save();

        return $this->ajax()->redirectRotue('dashboard')->render();
      } else {
        return $this->ajax()->form($this->form)->render();
      }
    }

    $this->includeSelectFilter();
  }

  public function executeUnblock(sfWebRequest $request) {
    if ($this->getUser()->isNotBlocked())
      return $this->ajax()->redirectRotue('dashboard')->render();

    if (TicketTable::getInstance()->checkOpenUnblockTicketForUser($this->getGuardUser()))
      return $this->ajax()->alert('There is already a pending ticket for your request.', 'Sorry.')->render();

    $form = new UnblockForm();

    if ($request->isMethod('post')) {
      $form->bind($request->getParameter($form->getName()));
      if ($form->isValid()) {
        $ticket = TicketTable::getInstance()->generate(array(
            TicketTable::CREATE_AUTO_FROM => true,
            TicketTable::CREATE_CHECK_DUPLICATE => true,
            TicketTable::CREATE_KIND => TicketTable::KIND_USER_UNBLOCK,
            TicketTable::CREATE_TEXT => $form->getValue('reason')
        ));

        if ($ticket) {
          $ticket->save();

          return $this->ajax()
              ->modal('#unblock_modal', 'hide')
              ->remove('#unblock_modal')
              ->alert('Message sent.')
              ->render();
        } else {
          return $this->ajax()->alert('There is already a pending ticket for your request.', 'Sorry')->render();
        }
      } else
        return $this->ajax()->form($form)->render();
    }

    return $this->ajax()
        ->appendPartial('body', 'unblock', array('form' => $form))
        ->modal('#unblock_modal')
        ->render();
  }

  public function executeForgotten($request) {
    $this->getResponse()->setHttpHeader('Cache-Control', 'private, no-store');
    /* @var $request sfWebRequest */
    if (!$request->isXmlHttpRequest())
      $this->redirect404();

    $user = $this->getUser();
    if ($user->isAuthenticated())
      return $this->redirect('@homepage');

    $form = new sfGuardRequestForgotPasswordForm();

    if ($request->isMethod('post')) {
      $form->bind($request->getParameter($form->getName()));
      if ($form->isValid() && $form->user->getIsActive() && LocalFormProtection::registrationEnabled()) {
        $con = Doctrine_Manager::connection();
        $con->beginTransaction();
        try {
          $con->execute('SELECT id FROM sf_guard_user WHERE id = ? FOR UPDATE', [$form->user->id])->closeCursor();
          $this->_deleteOldUserForgotPasswordRecords($form->user->id);
          $code = bin2hex(random_bytes(32));
          $forgotPassword = new sfGuardForgotPassword();
          $forgotPassword->user_id = $form->user->id;
          $forgotPassword->unique_key = hash('sha256', $code);
          $forgotPassword->expires_at = gmdate('Y-m-d H:i:s', time() + 86400);
          $forgotPassword->save();

          $subject = 'password forgotten';
          $body = "#VALIDATION-URL#";

          $store = StoreTable::getInstance()->findByKeyAndLanguageWithFallback(StoreTable::PASSWORD_FORGOTTEN_MAIL, $form->user->getLanguageId());
          if ($store) {
            $subject = $store->getField('subject');
            $body = $store->getField('body');
          }

          $subst_escape = array(
              '#VALIDATION-URL#' => $this->generateUrl('password_reset', array('id' => $form->user->getId(), 'code' => $code), true),
              '#USER-NAME#' => $form->user->getFullName()
          );

          UtilMail::send('Password', 'User-' . $form->user->getId(), null, $form->user->getEmailAddress(), $subject, $body, null, null, $subst_escape, null, array(), true);
          $con->commit();
        } catch (Throwable $e) {
          $con->rollback();
          throw $e;
        }
      }

      return $this->ajax()
        ->remove('#forgotten_modal .alert')
        ->attr('#forgotten_modal input, #forgotten_modal button', 'disabled', 'disabled')
        ->alert('Request accepted. Check your mail now.', '', '#forgotten_modal .modal-body', 'append')
        ->render();
    } else {

      $form->getWidgetSchema()->setFormFormatterName('bootstrap');

      return $this->ajax()
          ->remove('#forgotten_modal')
          ->appendPartial('body', 'forgotten', array('form' => $form))
          ->modal('#login_modal', 'hide')
          ->modal('#forgotten_modal')
          ->focus('#forgot_password_email_address')
          ->render();
    }
  }

  public function executeReset(sfWebRequest $request) {
    $this->getResponse()->setHttpHeader('Cache-Control', 'private, no-store');
    $this->getResponse()->setHttpHeader('Referrer-Policy', 'no-referrer');
    if (!LocalFormProtection::registrationEnabled())
      return $this->notFound();

    $id = $request->getParameter('id');
    $code = $request->getParameter('code');

    if ($this->getUser()->isAuthenticated() && $this->getGuardUser()->getId() == $id) {
      return $this->redirect($this->generateUrl('dashboard'));
    }

    $user = sfGuardUserTable::getInstance()->getByPasswordForgottenCode($id, $code);

    if ($user) {
      $this->user = $user;
      $form = new sfGuardChangeUserPasswordForm($user);
      $form->setValidator('password', new ValidatorPassword(['required' => true, 'min_length' => 10, 'max_length' => 100]));
      $this->form = $form;

      if ($request->isMethod('post')) {
        $form->bind($request->getParameter($form->getName()));
        if ($form->isValid()) {
          $con = Doctrine_Manager::connection();
          $con->beginTransaction();
          try {
            $con->execute('SELECT id FROM sf_guard_user WHERE id = ? FOR UPDATE', [$user->getId()])->closeCursor();
            $used = $con->exec('DELETE FROM sf_guard_forgot_password WHERE user_id = ? AND unique_key = ? AND expires_at > UTC_TIMESTAMP()',
              [$user->getId(), hash('sha256', $code)]);
            if (!$used) {
              $con->rollback();
              return $this->notFound();
            }
            $form->save();
            $con->commit();
          } catch (Throwable $e) {
            $con->rollback();
            throw $e;
          }
          $login_url = $this->generateUrl('ajax_signin');
          return $this->ajax()
              ->form($form)
              ->attr('#reset_form input, #reset_form button', 'disabled', 'disabled')
              ->alert('Password changed. You may <a class="ajax_link" href="' . $login_url . '">login</a> now', '', '#reset_form .form-actions', 'before', true)
              ->render();
        } else {
          return $this->ajax()->form($form)->render();
        }
      }
    }
  }

  private function _deleteOldUserForgotPasswordRecords($id) {
    Doctrine_Core::getTable('sfGuardForgotPassword')
      ->createQuery('p')
      ->delete()
      ->where('p.user_id = ?', $id)
      ->execute();
  }

}
