<?php
$state = require __DIR__ . '/signing-state.php';
$state['orphans'] = (int)$db->query('
    SELECT COUNT(*) FROM petition_signing_search t
    LEFT JOIN petition_signing s ON s.id=t.id WHERE s.id IS NULL')->fetchColumn();
return $state;
