<?php
if (!empty($params['links'])) {
    return array_map(static function ($url) {
        try {
            (new ValidatorUrl())->clean($url);
            return true;
        } catch (sfValidatorError $e) {
            return false;
        }
    }, ['https://example.test/faq?a=1&b=2', 'prefix https://example.test', '//example.test']);
}
$media = $db->query('SELECT title,filename,mimetype FROM media_file')->fetchAll(PDO::FETCH_ASSOC);
$files = glob(sfConfig::get('sf_web_dir') . '/images/action/*/*');
return ['media' => $media, 'files' => count($files)];
