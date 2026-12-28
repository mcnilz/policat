<?php
$action = (int)$params['action'];
$first = (int)$params['first'];
$second = (int)$params['second'];
if (!empty($params['seed'])) {
    $db->exec("UPDATE petition SET addnum=5 WHERE id=$action");
    // Four groups of 2500. Recent counted, recent pending and two older counted groups.
    $db->exec("INSERT INTO petition_signing (petition_id, campaign_id, widget_id, status, created_at, updated_at)
        WITH digits AS (SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3
            UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7
            UNION ALL SELECT 8 UNION ALL SELECT 9)
        SELECT $action, p.campaign_id, $first, IF(a.d % 2 = 1 AND b.d < 5,1,2),
            NOW() - INTERVAL IF(b.d < 5,23,25) HOUR, NOW()
        FROM digits a CROSS JOIN digits b CROSS JOIN digits c CROSS JOIN digits e
        JOIN petition p ON p.id=$action");
    return $db->query("SELECT DISTINCT index_name FROM information_schema.statistics
        WHERE table_schema=DATABASE() AND table_name='petition_signing'
        AND index_name REGEXP '^signing_(petition_count_index2|widget_count_index3)(_idx)?$'")->fetchAll(PDO::FETCH_COLUMN);
}
sfContext::createInstance($config);
return [
    (int)$db->query("SELECT cron_signings24 FROM petition WHERE id=$action")->fetchColumn(),
    (int)$db->query("SELECT cron_signings24 FROM widget WHERE id=$first")->fetchColumn(),
    (int)$db->query("SELECT cron_signings24 FROM widget WHERE id=$second")->fetchColumn(),
    (int)PetitionTable::getInstance()->find($action)->getCount(60, true),
];
