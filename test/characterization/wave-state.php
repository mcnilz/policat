<?php
$state = require __DIR__ . '/signing-state.php';
foreach ([
    'schedule' => 'SELECT wave_pending, wave_cron, wave_sent FROM petition_signing WHERE petition_id=?',
    'contacts' => 'SELECT c.wave, c.contact_id FROM petition_signing_contact c
        JOIN petition_signing s ON s.id=c.petition_signing_id WHERE s.petition_id=? ORDER BY c.wave',
    'waves' => 'SELECT w.wave, w.status, w.contact_num FROM petition_signing_wave w
        JOIN petition_signing s ON s.id=w.petition_signing_id WHERE s.petition_id=? ORDER BY w.wave',
] as $key => $sql) {
    $query = $db->prepare($sql);
    $query->execute([$params['petition']]);
    $state[$key] = array_map(fn($values) => array_map('intval', $values), $query->fetchAll(PDO::FETCH_NUM));
}
return $state;
