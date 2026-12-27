<?php
switch ($params['step']) {
    case 'setup':
        $admin = $db->query('SELECT id FROM sf_guard_user WHERE is_super_admin=1')->fetchColumn();
        $insert = $db->prepare('INSERT INTO store(key_,value) VALUES (?,?)');
        foreach ([
            StoreTable::CONTACT_USER => $admin,
            StoreTable::BILLING_CURRENCY => 'EUR',
            StoreTable::BILLING_BILL => 'Invoice #PRICE-BRUTTO#',
        ] as $key => $value) {
            $insert->execute([$key, $value]);
        }
        return true;
    case 'order':
        $db->exec("INSERT INTO country_tax(country,tax_no_vat,tax_vat) VALUES ('DE',19,0)");
        $tax = CountryTaxTable::taxForCountryVat('DE', false);
        $db->prepare("INSERT INTO orders(user_id,country,tax,created_at,updated_at)
            SELECT id,'DE',?,NOW(),NOW() FROM sf_guard_user WHERE is_super_admin=1")->execute([$tax]);
        $db->exec("INSERT INTO quota(name,price,days,emails,emails_remaining,campaign_id,order_id,user_id,created_at,updated_at)
            SELECT 'Local package',100,30,500,500,c.id,o.id,o.user_id,NOW(),NOW() FROM campaign c CROSS JOIN orders o");
        return (int) $db->query('SELECT id FROM orders')->fetchColumn();
    case 'state':
        return $db->query('SELECT o.status AS payment, q.status AS package, q.emails_remaining,
            IFNULL(c.quota_id=q.id,0) AS activated, (SELECT COUNT(*) FROM ticket) AS tickets
            FROM orders o JOIN quota q ON q.order_id=o.id JOIN campaign c ON c.id=q.campaign_id')->fetch(PDO::FETCH_ASSOC);
    case 'invoice':
        return $db->query('SELECT price,tax,price_brutto FROM bill')->fetch(PDO::FETCH_ASSOC);
    case 'contact':
        return (int) $db->query("SELECT COUNT(*) FROM ticket t JOIN sf_guard_user u ON t.to_id=u.id
            WHERE u.is_super_admin=1 AND t.text LIKE '%Local contact probe%'")->fetchColumn();
    case 'source':
        $query = $db->prepare('SELECT last_ref FROM widget WHERE id=?');
        $query->execute([$params['widget']]);
        return $query->fetchColumn();
    case 'copy':
        $query = $db->prepare('SELECT COUNT(*) FROM widget w JOIN widget source ON source.id=w.origin_widget_id
            WHERE source.id=? AND w.petition_id=? AND w.user_id <=> source.user_id AND w.data_owner=source.data_owner AND LENGTH(w.email_validation_subject)=0');
        $query->execute([$params['widget'], $params['destination']]);
        return (int) $query->fetchColumn();
    case 'offset':
        $db->prepare("INSERT INTO petition_api_token(petition_id,name,token,created_at,updated_at)
            VALUES (?,'Probe',?,NOW(),NOW())")->execute([$params['petition'], bin2hex(random_bytes(32))]);
        $db->exec("INSERT INTO api_token_offset(petition_api_token_id,country,addnum,created_at,updated_at)
            SELECT id,'DE',7,NOW(),NOW() FROM petition_api_token");
        return PetitionTable::getInstance()->find($params['petition'])->getCount(0, true);
    case 'donation':
        $action = PetitionTable::getInstance()->find($params['petition']);
        $action->setDonateUrl($params['default']);
        $action->setDonateWidgetEdit($params['edit']);
        $action->save();
        $widget = WidgetTable::getInstance()->find($params['widget']);
        $text = $widget->getPetitionText();
        $text->setDonateUrl($params['translation']);
        $text->setDonateText($params['translation'] ? 'Translated appeal' : null);
        $text->save();
        $widget->setDonateUrl('https://example.test/owner');
        $widget->setDonateText('Owner appeal');
        $widget->save();
        return true;
}
