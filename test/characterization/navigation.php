<?php
$db->prepare('INSERT INTO store(key_, value) VALUES (?, ?)')->execute([StoreTable::MENU_LOGIN, '1']);
return true;
