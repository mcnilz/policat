<?php
if (isset($params['tokens'])) {
    $db->exec("UPDATE petition SET last_signings=3");
    foreach (PetitionSigningTable::getInstance()->findAll() as $row) {
        $row->setEmailHash(UtilEmailHash::hash($row->getEmail()));
        $row->save();
    }
    foreach ($params['tokens'] as $name => $value) {
        $token = new PetitionApiToken();
        $token->setPetitionId($name === 'other' ? $params['other'] : $params['action']);
        $token->setToken($value);
        $token->setName($name);
        $token->setStatus(['counter'=>1, 'names'=>3, 'hashes'=>4, 'both'=>5, 'other'=>5][$name]);
        $token->save();
    }
}
if (!empty($params['revoke'])) {
    $db->exec("UPDATE petition_api_token SET status=2 WHERE name='both'");
}
return hash('sha256', serialize($db->query('SELECT * FROM api_token_offset ORDER BY id')->fetchAll(PDO::FETCH_NUM)));
