// For older tests that run slices of the legacy engine in a sandbox: functions that moved out of the engine in step 3,
// under the names the engine still uses for them (it imports them under these names). Pass the result into the
// sandbox so the engine slices find them.
export async function movedEngineCode() {
  const combat = await import('../../src/domain/combat.js')
  const clock = await import('../../src/domain/sessionClock.js')
  const sheet = await import('../../src/domain/characterSheet.js')
  const backup = await import('../../src/domain/backupValidation.js')
  const integrity = await import('../../src/services/backupIntegrity.js')
  const metadata = await import('../../src/services/metadataRepository.js')
  const attachments = await import('../../src/services/attachmentRepository.js')
  const campaignBackup = await import('../../src/services/campaignBackup.js')
  return {
    sorted18: combat.sortByInitiative,
    nextCombat21: combat.findNextCombatant,
    resetTurn23: combat.resetTurnEconomy,
    advanceTurn24: combat.advanceTurn,
    damageCalc23: combat.applyHitPointChange,
    clockTick13: clock.advanceSessionClock,
    timeView13: clock.sessionClockTotals,
    mergePools25: sheet.mergeSlotPools,
    mergeSheet25: sheet.mergeImportedSheet,
    object9: backup.isPlainObject,
    id9: backup.isSafeId,
    safeTree9: backup.isSafeTree,
    validCampaign9: backup.isValidCampaign,
    validDatabase9: backup.isValidDatabase,
    base64Size9: backup.base64ByteLength,
    validateAssets9: backup.validateAttachments,
    assetRefs8: backup.attachmentReferences,
    validPackage8: backup.validateCampaignPackage,
    digestAssets9: integrity.digestAttachments,
    verifyDigests9: integrity.verifyAttachmentDigests,
    metaOpen13: metadata.openMetadataDatabase,
    // The engine calls these under their own names, through its wrappers assetOp, pack and importCampaign.
    // openAssets and downloadBlob aren't here: the tests that need them pass stand-ins.
    attachmentOperation: attachments.attachmentOperation,
    storeAttachments: attachments.storeAttachments,
    createCampaignPackage: campaignBackup.createCampaignPackage,
    readCampaignPackage: campaignBackup.readCampaignPackage,
    importedCampaignName: campaignBackup.importedCampaignName,
  }
}
