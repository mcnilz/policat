<?php
// Compare durable effects only. No raw fields leave this process.
$state = [];
foreach (['download', 'petition_signing', 'petition_signing_search', 'campaign_rights', 'petition_rights', 'widget'] as $table) {
    $rows = $db->query("SELECT * FROM $table ORDER BY 1, 2")->fetchAll(PDO::FETCH_NUM);
    $state[$table] = hash('sha256', serialize($rows));
}
return $state;
