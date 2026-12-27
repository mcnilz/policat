<?php $support = StoreTable::getInstance()->findByKey(StoreTable::SUPPORT_URL) ?>
<?php if ($support && $support->getValue()): ?>
  <p class="container text-center"><a href="<?php echo Util::enc($support->getValue()) ?>" rel="noreferrer">Support</a></p>
<?php endif ?>
