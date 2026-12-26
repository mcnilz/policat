<?php
$path = '/tmp/intervals.jsonl';
if (!file_exists($path)) return [];
$lines = file($path);
unlink($path);
return array_map('json_decode', $lines);
