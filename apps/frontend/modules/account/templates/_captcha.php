<label hidden aria-hidden="true">Website <input autocomplete="off" tabindex="-1" name="contact_website"></label>
<?php if ($challenge = LocalFormProtection::challenge('register')): ?>
  <input type="hidden" name="check_ticket" value="<?php echo $challenge['ticket'] ?>">
  <label class="local-question"><?php echo $challenge['question'] ?>
    <input required inputmode="numeric" name="check_answer" autocomplete="off">
  </label>
<?php endif ?>
