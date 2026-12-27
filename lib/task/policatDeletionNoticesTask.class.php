<?php

class policatDeletionNoticesTask extends sfBaseTask {
  protected function configure() {
    $this->namespace = 'policat';
    $this->name = 'deletion-notices';
    $this->briefDescription = 'Process deletion summaries and unresolved tasks';
    $this->addOptions([
      new sfCommandOption('application', null, sfCommandOption::PARAMETER_REQUIRED, 'Application', 'frontend'),
      new sfCommandOption('env', null, sfCommandOption::PARAMETER_REQUIRED, 'Environment', 'prod'),
      new sfCommandOption('limit', null, sfCommandOption::PARAMETER_REQUIRED, 'Maximum owners and tasks per pass', 100),
    ]);
  }

  protected function execute($arguments = [], $options = []) {
    sfContext::createInstance($this->configuration);
    DeletionNotices::run(max(0, min(1000, (int) $options['limit'])));
  }
}
