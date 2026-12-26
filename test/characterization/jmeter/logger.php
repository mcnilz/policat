<?php
class MeasurementLogger extends sfNoCacheTagLogger
{
    static array $counts = ['G'=>0, 'g'=>0, 'D'=>0, 'P'=>0, 'E'=>0, 'v'=>0, 'created'=>0, 'invalidated'=>0];

    protected function doLog($char, $key)
    {
        if (isset(self::$counts[$char])) self::$counts[$char]++;
        return true;
    }
}
