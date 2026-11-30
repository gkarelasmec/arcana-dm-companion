// Which plan step owns which engine code. Hand-written and reviewed by the owner; everything else in the feature map
// is derived from it. A name listed here is assigned to that feature. A name that matches no list or pattern takes
// the features of the code that uses it: one feature means it belongs there, several mean it's shared.
// Names are grouped by what the code does, checked against the code on November 30, 2026, not only by suffix.

const words = text => text.trim().split(/\s+/)

/** @type {{id: string, step: number, title: string, names: string[], patterns?: RegExp[]}[]} */
export const features = [
  {
    id: 'storage',
    step: 3,
    title: 'Rules and storage: saving, backups, validation, assets',
    names: words(`
      storageKey storageOK db demo save completionRevision
      assetDB openAssets assetOp attachments pack saveSnapshot downloadBlob exportCampaign importCampaign
      recovery8 importing8 closure8 rank8 merge8 assetRefs8 validPackage8
      savedRaw9 conflict9 object9 id9 safeTree9 validCampaign9 validDatabase9 base64Size9 validateAssets9 pending9
      digestAssets9 verifyDigests9
      metaDB13 storageError13 metaOpen13 metaRead13 metaWrite13 initialRaw13 saveQueue13
    `),
  },
  {
    id: 'library',
    step: 4,
    title: 'Library, home and sessions',
    names: words(`
      cid sid mainScreen campaignScreen newCampaign setCampaign sessionScreen welcomeScreen newSession openSession
    `),
  },
  {
    id: 'shell',
    step: 5,
    title: 'Shell: navigation, rendering, dialogs, help, search, notifications',
    names: words(`
      route toastTimer toast go render btn modal10Observer
      helpPlace13 help7Leave search7 searchButton7 guide7
      guideMode9 guideSelect9 guideSync9 helpExamples9
      ui10 labelControls10 focusNav10 status10 syncStatus10 skip10 header10
      smart11 smartSerial11 suppress11 picking11 dropdownField11 dropdownHelpTarget11 openDropdownHelp11 smartClose11
      smartPick11 smartDraw11 smartOpen11 smartKey11 enhanceSmart11 meaning11 meanings11 optionMeaning11
      smartOptions12 locationMeaning12 extraMeaning12 guideTypes12 guideFields12
      scrollMemory19 renderedKey19 layout19 screenKey19 panelState19 saveView19 restoreView19 renderDepth19
      island26
    `),
    patterns: [/^help6/],
  },
  {
    id: 'preparation',
    step: 6,
    title:
      'Session Zero and preparation: wizard, workspace, party, relationships, locations, knowledge, story, encounters',
    names: words(`
      zeroSteps moveStep zeroStepTitle zeroStepDescription normalSteps steps fieldHTML stepState reviewHTML
      wizardScreen updateField setStep finalize workspaceScreen
      F opts A M T X N worlds genericEras rules bookGroups safetyInfo adventures relTypes visOptions knowledgeStates
      newPlayerCharacter initZero fields panel opened memberIndex viewMode focusId zoom redraw rowList
      worldFields themeFields rulesHTML tokenArtwork earlierCharacterDetails partyHTML agreementFields
      sessionZeroWeekdays logisticsFields storyHTML legacyRelationHTML discussion narrative checkList
      visibilityFields audiences journalHTML Twrap integrity reviewZero zeroBody readMemberSheet relationHTML
      prepSteps cp zdata roster prep isPrep prepKinds ensurePrep prefields qpanel field2
      identity4 continuity4 party4 graphMode4 graphSelected4 graphCamera4 graphGesture4 storyView4 edges4
      graphNodes4 graphMarkup4 graph4 story4 relationPreview4 npc4 knowledge4 encounter4 enemyDialog4 map4 mapUrls4
      mapDrag4 mapDialog4 review4 prepBody4 returnPrep4 createSession4 edgeDialog4 graphDraw4 graphPoint4
      graphTransform4 graphFit4 graphZoom4
      lastRecorded5 earlier5 actual5 record5 fmt5 labelSession5 previousPlan5 defaultTitle5 prevIds5 planNote5
      reuse5 historyRows5 resourcePlans5 carry5 checks5 checkMarkup5 snapshot5 localDialog5 readHistory5
      variation5 sheetDialog5 containers5 containerDialog5
      xpTable8 budget8 coach8
      knowledgeModel11 sessionZeroWorkspace11 mapLocationModel11 campaignLocations11 startingLocation11
      campaignFrameworkFields11 briefingWritingFields11 characterBriefingHTML11 reviewDashboard11 networkFilters11
      relationshipDossiers11 relationshipFilterModel11 loadRelationshipPortrait11 pendingRelationship11
      editRelationship11 partyManagement11 privateStoryFields11 storyListFields11 antagonistNpcChoices11
      storyRecordActions11 updateStoryRecord11
      sheetReadRun12 activeImports12
    `),
    patterns: [/^nx[A-Z]/, /25$/],
  },
  {
    id: 'resources',
    step: 7,
    title: 'Resources, writing and reports: import, templates, Writing Studio, attachments, PDF and Word, reports',
    names: words(`
      decodePdfString pdfExtract importFiles setWritingFocus
      defs4 lib4 all4 kind4 label4 type4 note4 find4 select4 selected4 add4 opt4 qinput4 qtext4 qchoice4 fileRows4
      upload4 resourceDialog4 library4 planReport4
      reportCenter reportContent reportHTML previewReport reportDocument printReport reports5 report5
      template11 docxMime11 downloadTemplate11 studioConfig11 pathFor11 privateStoryWriting11 writingTarget11
      writingImage11 linkWritingSelection11 saveWritingDocument11 studio11 docText11 parseTemplate11
      resourceFields11 candidates11 addResource11 reviewImport11 previewMarkdown11 editorHistory11 editorSet11
      editorUpdate11 manuscriptLinkPath11 writingResources11 renderManuscriptLinks11 linkManuscript11
      packageIndividualReports11 reportRequest11 privateReportArtwork11 reportWriting11 publishUploadProgress11
      uploadAttachmentInput11 singleUploadProgress11
      preview12 previewURL12 previewBlob12 previewOrigin12 previewRun12 previewImg12 previewScale12 previewBase12
      stage12 status12 name12 dl12 zoomControls12 cleanupPreview12 setZoom12 fitPreview12 openAttachment12
      exportWord18 importReport18 zip18 reportLines18
    `),
  },
  {
    id: 'live',
    step: 8,
    title: 'Audio and live session: launch, clock, scenes, journal, live tools, end of session',
    names: words(`
      profiles13 liveKinds13 snapshotFor13 scenes13 log13 newLive13 clockTick13 timeView13 format13 mode13
      chooseScene13 recover13 launch13 liveQuery13 liveSave13 launchScreen13 beginLaunch13 launchBusy13 launchNow13
      resume13 clockUI13 assetButtons13 privateText13 details13 resources13 card13 nav13 content13 liveScreen13
      report13 finish13 reportScreen13
      audio5 stopAudio5 presets5 presetDialog5 presetHTML18 activatePreset18 audioEpoch8
      phases18 statuses18 knowledge18 state18 snap18 tools18 num18 pc18 party18 record18 undo18 stateLabel18
      rules18 attribution18 modern18 rulesHTML18 worldHTML18 dialog18 pendingRevelations18 revealLinkedSecret18
      saveLinkedCharacterKnowledge18 action18 actualTools18 mergeRows18
    `),
    patterns: [/14$/, /16$/, /17$/],
  },
  {
    id: 'combat',
    step: 9,
    title: 'Combat: initiative, turns, hit points, conditions, resources, spells',
    names: words(`
      conditions18 hpHTML18 combatant18 syncPC18 healthChange18 combatStart18 sorted18 combatHTML18
      resourceActions18 targetOptions18 hpDrag18 hpDraw18 hpPosition18
      condText20 implied20 effective20 conditionCards20
      nextCombat21 tracker21 addCombat21
    `),
    patterns: [/23$/, /24$/],
  },
  {
    id: 'maps',
    step: 10,
    title: 'Maps and Player Screen: canvas, fog, grid, tokens, ruler, presentation',
    names: words(`
      player13 playerOwner13 closePlayer13 openPlayer13
      mapMode18 mapZoomLevel18 mapSelected18 mapRuntime18 mapPublic18 mapSerial18 mapDraft18 mapInfo18
      tokenCatalog18 mapHTML18 loadImage18 mountMap18 mapGrid18 visibleCell18 mapCell18 renderMap18 unitForToken18
      tokenContext18 drawMap18 redrawPublicMap18 presentMap18 syncMapControls18 mapZoom18 wireMap18 addToken18
      tokenAction18 fogAll18
      mapView19 mountSplit19 fogGrid19 fogCell19 fogVisible19 fogRects19 snapPoint19 gridDraw19 rulerValue19 ruler19
      paintRuler19 fogStatus19 settings19
      fogMask20 fogCoverage20 mapConfig21 migrateMapTools26
    `),
    patterns: [/15$/, /22$/],
  },
]
