<?php
$db->exec('START TRANSACTION READ ONLY');
$query = $db->prepare('
    SELECT p.campaign_id, SUM(IF(s.status=1,1,0)), SUM(IF(s.status=2,1,0)), SUM(IF(s.verified=1,1,0))
    FROM petition p JOIN widget w ON w.petition_id=p.id AND w.campaign_id=p.campaign_id
    LEFT JOIN petition_signing s ON s.petition_id=p.id AND s.widget_id=w.id
    WHERE p.id=? AND w.id=? GROUP BY p.campaign_id');
$query->execute([$params['petition'], $params['widget']]);
[$campaign, $pending, $counted, $verified] = $query->fetch(PDO::FETCH_NUM);
return ['campaign' => (int)$campaign, 'counts' => [(int)$pending, (int)$counted, (int)$verified]];
