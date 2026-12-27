<?php
$petition = (int) $params['petition'];
if (isset($params['ages'])) {
    $update = $db->prepare('UPDATE petition_signing SET subscription_requested_at=?
        WHERE petition_id=? AND email=? AND subscription_requested_at IS NOT NULL');
    foreach ($params['ages'] as $name => $age) {
        $update->execute([gmdate('Y-m-d H:i:s', $params['now'] - $age), $petition, $name . '@example.test']);
        if (!$update->rowCount()) {
            throw new RuntimeException('Missing outstanding choice');
        }
    }
}
$query = $db->prepare('SELECT s.id, s.status, s.verified, s.subscribe, s.mailed_at IS NOT NULL AS reminded,
    s.subscription_requested_at IS NOT NULL AS outstanding,
    (SELECT COUNT(*) FROM petition_signing_search t WHERE t.id=s.id) AS terms
    FROM petition_signing s WHERE s.petition_id=? ORDER BY s.id');
$query->execute([$petition]);
return array_map(fn($row) => array_map('intval', $row), $query->fetchAll(PDO::FETCH_ASSOC));
