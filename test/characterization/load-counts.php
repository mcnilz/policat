<?php
$cases = $params['cases'];
$counts = [];
foreach ($cases as $params) {
    $counts[] = (require __DIR__ . '/counts.php')['counts'];
}
return $counts;
