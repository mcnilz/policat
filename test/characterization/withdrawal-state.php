<?php
$state = require __DIR__ . '/signing-state.php';
$state['terms'] = (int)$db->query('SELECT COUNT(*) FROM petition_signing_search')->fetchColumn();
$query = $db->prepare('
    SELECT t.to_id=c.data_owner_id AS correct_owner, t.text=? AS contains_identity
    FROM ticket t JOIN widget w ON w.id=t.widget_id JOIN campaign c ON c.id=w.campaign_id
    WHERE t.kind=20 AND w.id=?');
$query->execute([$params['identity'], $params['widget']]);
$state['tickets'] = array_map(fn($row) => array_map('intval', $row), $query->fetchAll(PDO::FETCH_ASSOC));
return $state;
