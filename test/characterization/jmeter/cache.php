<?php
// Compare successful writes with the immediately preceding read. Concurrent writers can race.
class MeasurementCache extends sfTaggingCache
{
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
