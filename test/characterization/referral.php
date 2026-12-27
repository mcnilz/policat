<?php
if (isset($params['email'])) {
    $signing = PetitionSigningTable::getInstance()->findOneByEmail($params['email']);
    $signing->setMailexportPending(PetitionSigning::MAILEXPORT_PENDING_DONE);
    $code = $signing->addRefCode();
    $signing->save();
    return ['id' => $signing->getId(), 'code' => $code];
}
$select = $db->prepare('SELECT ref_shown, mailexport_pending FROM petition_signing WHERE id = ?');
$select->execute([$params['id']]);
[$shown, $state] = $select->fetch(PDO::FETCH_NUM);
$others = $db->prepare('SELECT id, mailexport_pending FROM petition_signing WHERE id <> ? ORDER BY id');
$others->execute([$params['id']]);
return [
    'shown' => (bool) $shown,
    'target' => match ((int) $state) {
        PetitionSigning::MAILEXPORT_PENDING_DONE => 'done',
        PetitionSigning::MAILEXPORT_PENDING_YES => 'pending',
        default => 'other',
    },
    'others' => $others->fetchAll(PDO::FETCH_NUM),
];
