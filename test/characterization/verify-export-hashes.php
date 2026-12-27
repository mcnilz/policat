<?php
// The pairs contain only synthetic fixture addresses and the corresponding exported hashes.
foreach ($params['pairs'] as [$email, $hash]) {
    if (!password_verify($email, $hash)) {
        return false;
    }
}
return true;
