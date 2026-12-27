<?php
// Observe the production handoff query without configuring a provider.
$probe = new class extends MailExport {
    public function formSetup(Petition $petition, MailExportSettingForm $form) {}
    public function getName() { return 'Local probe'; }
    public function export(Petition $petition, $verbose = false) {
        return $this->queryPendingSignings($petition)
            ->select('ps.fullname')->orderBy('ps.fullname')->execute([], Doctrine_Core::HYDRATE_SINGLE_SCALAR);
    }
};
$id = (int) $params['id'];
if ($params['confirm']) {
    $db->prepare('UPDATE petition_signing SET verified=1 WHERE petition_id=? AND fullname=?')
        ->execute([$id, 'Fixturefernwaiting']);
}
$db->beginTransaction();
try {
    $db->prepare('UPDATE petition_signing SET mailexport_pending=? WHERE petition_id=?')
        ->execute([PetitionSigning::MAILEXPORT_PENDING_YES, $id]);
    return (array) $probe->export(PetitionTable::getInstance()->find($id));
} finally {
    $db->rollBack();
}
