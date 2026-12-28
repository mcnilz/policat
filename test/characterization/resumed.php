<?php
$widget = (int)$params['widget'];
if (!empty($params['withdraw'])) {
    $signing = PetitionSigningTable::getInstance()->findOneByEmail('batch1@example.test');
    $connection = Doctrine_Manager::connection();
    $connection->beginTransaction();
    $signing->withdrawSubscription();
    $connection->commit();
    return true;
}
return $db->exec("INSERT INTO petition_signing (petition_id, campaign_id, widget_id, petition_text_id,
    language_id, country, status, subscribe, verified, fullname, email, bounce_error, bounce_related_to, created_at, updated_at)
    WITH RECURSIVE seq AS (SELECT 0 n UNION ALL SELECT n+1 FROM seq WHERE n<100)
    SELECT w.petition_id,w.campaign_id,w.id,w.petition_text_id,IF(n=0,'de','en'),NULL,2,1,1,
        CONCAT('Batch',n),CONCAT('batch',n,'@example.test'),'Temporary failure','newsletter',NOW(),NOW()
    FROM (SELECT a.n*101+b.n n FROM seq a CROSS JOIN seq b) numbers
    JOIN widget w ON w.id=$widget WHERE n<=10001 ORDER BY n");
