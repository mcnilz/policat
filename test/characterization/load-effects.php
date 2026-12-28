<?php
// Return counts in fixture order. Never return addresses or database identifiers.
$db->exec('START TRANSACTION READ ONLY');
$query = $db->prepare('SELECT COUNT(*) AS signings, COUNT(IF(status=1,1,NULL)) AS pending,
    COUNT(IF(status=2,1,NULL)) AS counted, COUNT(IF(verified=1,1,NULL)) AS verified,
    COALESCE(SUM((SELECT COUNT(*) FROM mail_participation m WHERE m.signing_id=s.id)),0) AS queued
    FROM petition_signing s WHERE widget_id=? AND email=?');
$effects = [];
foreach ($params['rows'] as $row) {
    $query->execute([$row['widget'], $row['email']]);
    $effects[] = array_map('intval', $query->fetch(PDO::FETCH_ASSOC));
}
return $effects;
