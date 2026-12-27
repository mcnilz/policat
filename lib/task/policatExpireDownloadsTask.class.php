<?php

class policatExpireDownloadsTask extends sfBaseTask {
  protected function configure() {
    $this->namespace = 'policat';
    $this->name = 'expire-downloads';
    $this->briefDescription = 'Remove expired export files while preserving increment history';
    $this->addOptions([
      new sfCommandOption('application', null, sfCommandOption::PARAMETER_REQUIRED, 'Application', 'frontend'),
      new sfCommandOption('env', null, sfCommandOption::PARAMETER_REQUIRED, 'Environment', 'prod'),
      new sfCommandOption('limit', null, sfCommandOption::PARAMETER_REQUIRED, 'Files per run', 1000),
    ]);
  }

  protected function execute($arguments = [], $options = []) {
    new sfDatabaseManager($this->configuration);
    DownloadFile::expire(time(), max(0, min(1000, (int) $options['limit'])));
  }
}
