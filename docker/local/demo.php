<?php
// The base installer creates the administrator with a locally generated password.
function createDemoCampaign(sfGuardUser $user): void
{
    Doctrine_Core::loadData('/app/data/demo/garden.yml', true);
    $campaign = CampaignTable::getInstance()->createQuery('c')->fetchOne();
    $campaign->setDataOwner($user);
    $campaign->save();

    $rights = new CampaignRights();
    $rights->setCampaign($campaign);
    $rights->setUser($user);
    $rights->setActive(1);
    $rights->setMember(1);
    $rights->setAdmin(1);
    $rights->save();

    foreach ($campaign->getPetition() as $action) {
        $action->setStartAt(gmdate('Y-m-d', strtotime('-1 week')));
        $action->setEndAt(gmdate('Y-m-d', strtotime('+1 year')));
        $action->save();

        $membership = new PetitionRights();
        $membership->setPetition($action);
        $membership->setUser($user);
        $membership->setActive(1);
        $membership->setMember(1);
        $membership->setAdmin(0);
        $membership->save();
    }

    // Complete the circular reference after Doctrine has assigned widget IDs.
    foreach (WidgetTable::getInstance()->findAll() as $widget) {
        $widget->setUser($user);
        $widget->save();
        $text = $widget->getPetitionText();
        $text->setDefaultWidget($widget);
        $text->save();
    }

    foreach (PetitionSigningTable::getInstance()->findAll() as $signing) {
        prepareDemoSigning($signing);
    }
}

function prepareDemoSigning(PetitionSigning $signing): void
{
    $signing->setEmailHash(UtilEmailHash::hash($signing->getEmail()));
    $signing->setValidationData(PetitionSigning::genCode());
    $signing->setDeleteCode(SupporterLink::withdrawalId());
    $signing->save();
    PetitionSigningSearchTable::getInstance()->savePetitionSigning($signing, false);
}
