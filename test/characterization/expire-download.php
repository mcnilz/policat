<?php
$now = time();
$id = (int)$params['id'];
$age = (int)$params['seconds'];
$db->prepare("UPDATE download SET created_at=? WHERE id=?")->execute([gmdate('Y-m-d H:i:s', $now - $age), $id]);
$db->prepare("UPDATE download_file SET expires_at=? WHERE id=?")->execute([$now + 86400 - $age, $id]);
if ($params['run']) {
    putenv('MAINTENANCE_NOW=' . $now);
    $process = proc_open([PHP_BINARY, '-d', 'disable_functions=time', '-d',
        'auto_prepend_file=/checks/maintenance-clock.php', 'symfony', 'policat:expire-downloads'], [], $pipes);
    if (proc_close($process) !== 0) throw new RuntimeException('Expiration job failed');
}
$file = DownloadTable::getInstance()->find($id);
return ['available' => $file->availableAt($now), 'exists' => $file->fileExists()];
