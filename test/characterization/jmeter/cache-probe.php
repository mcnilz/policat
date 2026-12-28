<?php
// Stretch the two scheduling windows. Only the application's unlock removes files.
trait ConcurrentRead
{
    protected function write($path, $data, $timeout)
    {
        $result = parent::write($path, $data, $timeout);
        if (str_ends_with($path, '_lock.cache')) usleep(10000);
        return $result;
    }

    protected function read($path, $type = self::READ_DATA)
    {
        if (str_ends_with($path, '_lock.cache')) {
            usleep(30000);
            clearstatcache(true, $path);
            if (!is_file($path)) $_SERVER['LOAD_VANISHED'] = true;
        }
        return parent::read($path, $type);
    }
}

class PreviousStorage extends sfFileTaggingCache { use ConcurrentRead; }
class CurrentStorage extends PolicatFileTaggingCache { use ConcurrentRead; }
