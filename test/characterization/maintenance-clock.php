<?php
// Loaded only in the two disposable CLI processes with PHP's time() disabled.
function time(): int
{
    return (int)getenv('MAINTENANCE_NOW');
}
