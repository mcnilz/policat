<?php
if (isset($params['code'])) {
    $db->prepare('UPDATE petition SET kind = ? WHERE id = ?')
        ->execute([Petition::KIND_OPENECI, $params['action']]);
    $db->prepare('UPDATE petition_signing SET ref_hash = ?, mailexport_pending = ? WHERE email = ?')
        ->execute([password_hash($params['code'], PASSWORD_DEFAULT), PetitionSigning::MAILEXPORT_PENDING_DONE, $params['email']]);
    $select = $db->prepare('SELECT id FROM petition_signing WHERE email = ?');
    $select->execute([$params['email']]);
    return $select->fetchColumn();
}
$select = $db->prepare('SELECT mailexport_pending FROM petition_signing WHERE id = ?');
$select->execute([$params['id']]);
$state = (int) $select->fetchColumn();
$others = $db->prepare('SELECT id, mailexport_pending FROM petition_signing WHERE id <> ? ORDER BY id');
$others->execute([$params['id']]);
return [
    'target' => match ($state) {
        PetitionSigning::MAILEXPORT_PENDING_DONE => 'done',
        PetitionSigning::MAILEXPORT_PENDING_YES => 'pending',
        default => 'other',
    },
    'others' => $others->fetchAll(PDO::FETCH_NUM),
];
