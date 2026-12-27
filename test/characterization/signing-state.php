<?php
$db->exec('START TRANSACTION READ ONLY');
$scope = [$params['petition'], $params['widget']];
$query = $db->prepare('
    SELECT p.validation_required, COALESCE(q.emails_remaining, 0) AS remaining
    FROM petition p JOIN widget w ON w.petition_id=p.id AND w.campaign_id=p.campaign_id
    JOIN campaign c ON c.id=p.campaign_id LEFT JOIN quota q ON q.id=c.quota_id
    WHERE p.id=? AND w.id=?');
$query->execute($scope);
$state = $query->fetch(PDO::FETCH_ASSOC);
if (!$state) {
    throw new RuntimeException('Unknown widget');
}

$query = $db->prepare('
    SELECT id, status, verified, subscribe, COALESCE(quota_emails, 0) AS charged,
           (quota_id IS NOT NULL OR quota_thank_you_id IS NOT NULL) AS quota
    FROM petition_signing WHERE petition_id=? AND (? OR widget_id=?) ORDER BY id');
$query->execute([$params['petition'], (int) !empty($params['allWidgets']), $params['widget']]);
$state['rows'] = $query->fetchAll(PDO::FETCH_ASSOC);
$keywords = $db->prepare('SELECT keyword FROM petition_signing_search WHERE id=?');
foreach ($state['rows'] as &$row) {
    $row = array_map('intval', $row);
    $keywords->execute([$row['id']]);
    $terms = $keywords->fetchAll(PDO::FETCH_COLUMN);
    $row['terms'] = count($terms);
    if (isset($params['terms'])) {
        $row['matched'] = count(array_intersect($terms, $params['terms']));
    }
}
$state['queued'] = (int)$db->query('SELECT COUNT(*) FROM mail_message')->fetchColumn();
return $state;
