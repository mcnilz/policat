<?php include_partial('dashboard/admin_tabs', array('active' => 'store')) ?>
<?php if (count($missing)): ?>
  <div class="alert alert-warning" role="alert">
    <strong>Complete the English site content before publishing.</strong>
    <ul class="mb-0">
      <?php foreach ($missing as $page => $fields): ?>
        <?php foreach ($fields as $field): ?>
          <li><a href="<?php echo url_for('store_edit', array('key' => $page)) ?>"><?php echo $list[$page]['name'] ?> — English <?php echo $field ?></a></li>
        <?php endforeach ?>
      <?php endforeach ?>
    </ul>
  </div>
<?php endif ?>
<div class="row">
  <div class="col-md-2">
    <div class="nav flex-column nav-pills" id="v-pills-tab" role="tablist" aria-orientation="vertical">
      <?php foreach ($list as $key => $entry): ?>
        <?php if (isset($entry['i18n'])): ?>
          <a class="nav-link" href="<?php echo url_for('store_language', array('key' => $key)) ?>"><?php echo $entry['name'] ?></a>
        <?php else: ?>
          <a class="nav-link" href="<?php echo url_for('store_edit', array('key' => $key)) ?>"><?php echo $entry['name'] ?></a>
        <?php endif ?>
      <?php endforeach; ?>
    </div>
  </div>
</div>
