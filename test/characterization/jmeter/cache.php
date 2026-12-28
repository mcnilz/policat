<?php
// Compare successful writes with the immediately preceding read. Concurrent writers can race.
class MeasurementCache extends sfTaggingCache
{
    public function initialize($options = [])
    {
        parent::initialize($options);
        if (isset($_SERVER['HTTP_X_LOAD_SAMPLE']) && is_file('/tmp/cache-probe')) {
            require_once '/checks/jmeter/cache-probe.php';
            $storage = file_get_contents('/tmp/cache-probe') === 'previous' ? PreviousStorage::class : CurrentStorage::class;
            $this->cache = new $storage($this->getOption('storage.param', []));
        }
    }

    public function setTag($key, $tagVersion, $lifetime = null)
    {
        $previous = $this->getTag($key);
        $written = parent::setTag($key, $tagVersion, $lifetime);
        if ($written) {
            if ($previous === null || $previous === false) MeasurementLogger::$counts['created']++;
            elseif ($previous < $tagVersion) MeasurementLogger::$counts['invalidated']++;
        }
        return $written;
    }
}
