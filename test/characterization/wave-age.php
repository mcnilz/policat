<?php
// Move just this scheduled signing beyond the geo worker's two-minute delay.
$age = $db->prepare('UPDATE petition_signing SET updated_at=NOW() - INTERVAL 3 MINUTE
    WHERE petition_id=? AND wave_cron>0');
$age->execute([$params['petition']]);
return $age->rowCount();
