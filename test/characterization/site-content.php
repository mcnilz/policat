<?php
foreach ([
    [StoreTable::TERMS_CONTENT, 'de', 'Deutscher Beispieltext'],
    [StoreTable::TERMS_TITLE, 'en', 'Example terms'],
    [StoreTable::TERMS_CONTENT, 'en', '   '],
] as [$key, $language, $value]) {
    $entry = new Store();
    $entry->setKey($key);
    $entry->setLanguageId($language);
    $entry->setValue($value);
    $entry->save();
}
return true;
