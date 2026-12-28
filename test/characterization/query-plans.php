<?php
// Only run on the disposable daily-counts fixture, after validating the public totals.
$action = (int)$params['action'];
$first = (int)$params['first'];
$db->exec("UPDATE petition_signing SET language_id='en', subscribe=MOD(id,2), verified=1,
    created_at=IF(status=1,NOW()-INTERVAL 15 DAY,created_at), updated_at=NOW()-INTERVAL 4 DAY
    WHERE widget_id=$first");
$db->exec("INSERT INTO petition_signing (petition_id, campaign_id, widget_id, status, language_id, created_at, updated_at)
    SELECT petition_id, campaign_id, widget_id, status, language_id, created_at, updated_at
    FROM petition_signing WHERE widget_id=$first");
$start = hrtime(true);
$terms = $db->exec("INSERT INTO petition_signing_search (id,keyword)
    SELECT id, CONCAT('park',LPAD(id,6,'0')) FROM petition_signing WHERE widget_id=$first");
$elapsed = round((hrtime(true)-$start)/1e6, 2);
$db->exec("INSERT INTO mail_message (message,due_at,created_at,updated_at)
    SELECT '', UNIX_TIMESTAMP()+IF(MOD(id,5)=0,-60,3600),NOW(),NOW() FROM petition_signing WHERE widget_id=$first");
$db->query('ANALYZE TABLE petition_signing, petition_signing_search, mail_message')->fetchAll();
$db->exec('SET SESSION information_schema_stats_expiry = 0');
$storage = $db->query("SELECT data_length DIV 1024, index_length DIV 1024 FROM information_schema.tables
    WHERE table_schema=DATABASE() AND table_name='petition_signing_search'")->fetch(PDO::FETCH_NUM);
$plans = [];
function observePlan($label, $sql) {
    global $db, $plans;
    $tree = $db->query('EXPLAIN ANALYZE ' . $sql)->fetchColumn();
    $steps = [];
    foreach (explode("\n", $tree) as $line) {
        if (!preg_match('/actual time=([0-9.e+-]+)\\.\\.([0-9.e+-]+) rows=([0-9.e+-]+) loops=(\\d+)/', $line, $actual)) continue;
        preg_match('/cost=[^)]* rows=([0-9.e+-]+)/', $line, $estimate);
        preg_match('/using ([a-z0-9_]+)/i', $line, $key);
        preg_match('/-> (\\w+)/', $line, $op);
        $steps[] = [$op[1] ?? '-', $key[1] ?? '-', $estimate[1] ?? '-', $actual[3], $actual[4], $actual[2]];
    }
    if (!$steps) throw new RuntimeException('Missing plan');
    $plans[$label] = $steps;
}
foreach (['petition' => [$action,2], 'widget' => [$first,3]] as $scope => [$id,$index]) {
    $filter = "WHERE {$scope}_id=$id AND status=2";
    observePlan("$scope total", "SELECT COUNT(*) FROM petition_signing $filter");
    observePlan("$scope daily", "SELECT COUNT(*) FROM petition_signing USE INDEX (signing_{$scope}_count_index$index)
        $filter AND created_at>=NOW()-INTERVAL 1 DAY");
}
$rows = "SELECT * FROM petition_signing WHERE petition_id=$action AND status=2";
foreach (['park','park0001'] as $term) {
    observePlan(strlen($term) === 4 ? 'broad' : 'selective', "$rows AND id IN
        (SELECT id FROM petition_signing_search WHERE keyword LIKE '$term%') ORDER BY id DESC LIMIT 20");
}
observePlan('page', "$rows AND language_id='en' ORDER BY id LIMIT 10000 OFFSET 10000");
$marked = [];
foreach (['data','subscriber'] as $kind) {
    // Of the three action widgets, only the first belongs to the campaign owner.
    $extra = $kind === 'subscriber' ? " AND subscribe=1 AND verified=1 AND widget_id IN ($first)" : '';
    $where = " WHERE petition_id=$action AND status=2 AND download_{$kind}_id IS NULL $extra ORDER BY id LIMIT 100000";
    observePlan($kind, "SELECT id FROM petition_signing" . $where);
    $db->beginTransaction();
    $db->exec("INSERT INTO download (petition_id, filename, type, incremental, created_at, updated_at)
        VALUES ($action,'plan','petition',1,NOW(),NOW())");
    $batch = (int)$db->lastInsertId();
    $update = "UPDATE petition_signing SET download_{$kind}_id=$batch" . $where;
    $plan = $db->query("EXPLAIN " . $update)->fetch(PDO::FETCH_ASSOC);
    $start = hrtime(true);
    $marked[$kind] = $db->exec($update);
    $duration = round((hrtime(true)-$start)/1e6, 2);
    observePlan("$kind marked", "$rows AND download_{$kind}_id=$batch $extra ORDER BY id LIMIT 10000");
    $db->rollBack();
    $plans["$kind update"] = [[$plan['type'], $plan['key'], $plan['rows'], $marked[$kind], 1, $duration]];
}
observePlan('due', 'SELECT * FROM mail_message WHERE due_at<=UNIX_TIMESTAMP() ORDER BY due_at,id LIMIT 100');
observePlan('reminder', 'SELECT id FROM petition_signing WHERE status=1 AND mailed_at IS NULL
    AND updated_at<NOW()-INTERVAL 3 DAY ORDER BY status,mailed_at,updated_at,id LIMIT 1000');
observePlan('cleanup', 'SELECT id FROM petition_signing WHERE status=1 AND created_at<NOW()-INTERVAL 14 DAY
    ORDER BY status,created_at,id LIMIT 1000');
$db->exec("UPDATE petition_signing SET subscribe=2, subscription_requested_at=NOW()-INTERVAL IF(MOD(id,2),4,15) DAY
    WHERE widget_id=$first AND status=2 ORDER BY id LIMIT 5000");
$db->query('ANALYZE TABLE petition_signing')->fetchAll();
$choices = 'SELECT id FROM petition_signing WHERE status=2 AND (subscribe=2 OR (subscribe=1 AND verified=0))';
$order = 'ORDER BY subscription_requested_at,id LIMIT 1000';
observePlan('choice reminder', "$choices AND mailed_at IS NULL AND subscription_requested_at<NOW()-INTERVAL 3 DAY
    AND subscription_requested_at>=NOW()-INTERVAL 14 DAY $order");
observePlan('choice cleanup', "$choices AND subscription_requested_at<NOW()-INTERVAL 14 DAY $order");
return compact('terms','elapsed','plans','storage','marked');
