<?php

class PolicatFileTaggingCache extends sfFileTaggingCache
{
    protected function read($path, $type = self::READ_DATA)
    {
        try {
            return parent::read($path, $type);
        } catch (sfCacheException $error) {
            // Invalidation can unlink the entry between is_file() and fopen().
            clearstatcache(true, $path);
            if (is_file($path)) {
                throw $error;
            }
            return [self::READ_TIMEOUT => 0, self::READ_LAST_MODIFIED => null, self::READ_DATA => null];
        }
    }
}
