<?php
// The isolated schema rejects the final transition after thank-you mail was queued.
if ($params['enabled']) {
    $db->exec('ALTER TABLE petition_signing ADD CONSTRAINT stop_confirmation CHECK (verified = 0)');
} else {
    $db->exec('ALTER TABLE petition_signing DROP CHECK stop_confirmation');
}
return true;
