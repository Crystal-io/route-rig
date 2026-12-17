export type Lang = 'nl' | 'en';

export const translations = {
  nl: {
    appTitle: 'Chatos Transport',
    appSubtitle: 'Dagstaat container',
    tabNew: 'Nieuw',
    tabHistory: 'Geschiedenis',
    tabStats: 'Statistieken',
    tabSettings: 'Instellingen',

    sectionInfo: '📋 Dagstaat info',
    sectionTrips: '🚛 Acties',
    sectionKm: '⛽ Kilometers & vloeistoffen',
    sectionRemarks: '📝 Opmerkingen',

    fieldDatum: 'Datum',
    fieldWeekNr: 'Week Nr',
    fieldNaam: 'Naam chauffeur',
    fieldKenteken: 'Kenteken',
    fieldMaut: 'Dagtotaal Maut (€)',
    fieldOn: 'ON',
    onJa: 'Ja',
    onNee: 'Nee',

    fieldBeginKm: 'Beginstand km',
    fieldEindKm: 'Eindstand km',
    fieldTotaalKm: 'Totaal gereden:',
    fieldDiesel: 'Diesel (L)',
    fieldAdBleu: 'Ad Bleu (L)',
    fieldOlie: 'Motor olie (L)',

    fieldOpmerkingen: 'Opmerkingen',

    ritLabel: 'Rit',
    fieldPlaatsnaam: 'Plaatsnaam',
    fieldKmStand: 'KM Stand',
    fieldAankomst: 'Aankomsttijd',
    fieldVertrek: 'Vertrektijd',
    fieldPauze: 'Pauze (min)',
    fieldDagTotaal: 'Dag-totaal',
    fieldContainerNr: 'Container NR',
    fieldRitNr: 'Rit Nr',
    fieldWerkzaamheden: 'Werkzaamheden',
    fieldCorrectie: 'Correctie CAO staffel',

    btnAddRow: '+ Rit toevoegen',
    btnSave: '💾 Opslaan',
    btnPdf: '📄 PDF delen / afdrukken',
    btnEmail: '✉️ Verstuur per e-mail',

    alertRequired: 'Vereist',
    alertRequiredMsg: 'Vul de naam van de chauffeur in.',
    alertSaved: 'Opgeslagen',
    alertSavedMsg: 'Dagstaat opgeslagen.',
    alertError: 'Fout',
    alertEmailUnavail: 'Email niet beschikbaar',
    alertEmailUnavailMsg: 'Geen e-mailapp geconfigureerd op dit apparaat.',

    alertDiscardCancel: 'Annuleren',

    mergeDayTitle: 'Dagstaten samenvoegen?',
    mergeDayMsg: (datum: string) =>
      `Voor ${datum} bestaat al een dagstaat. De acties worden samengevoegd tot één dagstaat.`,
    mergeDayOk: 'Samenvoegen',

    draftRestored: 'Concept hersteld',
    draftRestoredMsg: 'Uw vorige concept is hersteld.',

    historyEmpty: 'Nog geen dagstaten opgeslagen.',
    historyEmptyHint: 'Maak een nieuwe dagstaat via het + tabblad.',
    historyRitten: 'ritten',
    historyKmGereden: 'km gereden',
    historySearch: 'Zoeken op naam, kenteken...',
    deleteTitle: 'Verwijderen?',
    deleteMsg: 'verwijderen?',
    deleteCancelBtn: 'Annuleren',
    deleteConfirmBtn: 'Verwijderen',

    settingsTitle: '⚙️ Instellingen',
    settingsProfile: 'Chauffeursgegevens',
    settingsNaam: 'Naam chauffeur',
    settingsKenteken: 'Kenteken',
    settingsEmail: 'Standaard e-mailadres',
    settingsEmailHint: 'Dagstaat wordt naar dit adres gestuurd',
    settingsSaved: 'Instellingen opgeslagen',
    settingsSavedMsg: 'Gegevens worden automatisch ingevuld in nieuwe dagstaten.',
    btnSaveSettings: '💾 Opslaan',

    emailSubject: 'Dagstaat',
    emailBody: (naam: string, datum: string) =>
      `Beste,\n\nIn de bijlage vindt u de dagstaat van ${naam} voor ${datum}.\n\nMet vriendelijke groet,\n${naam}`,

    pdfDialogTitle: 'Dagstaat PDF',

    newEvent: 'Nieuw event',
    alertSelectActivity: 'Selecteer een activiteit',
    alertFillArrival: 'Vul aankomsttijd in',
    alertFillDeparture: 'Vul vertrektijd in',
    containerFormat: '4 letters + 7 cijfers',
    timeArrShort: 'Ank',
    timeDepShort: 'Vtr',
    actStart: 'Start',
    actStop: 'Stop',
    actCouple: 'Koppelen',
    actDecouple: 'Ontkoppelen',
    actPickUp: 'Ophalen',
    actDropOff: 'Afzetten',
    actLoad: 'Laden',
    actUnload: 'Lossen',

    // History detail view
    historyDetailNoEvents: 'Geen acties opgeslagen.',
    historyDone: '✓ Klaar',
    weekLabel: 'Week',
    pdfLoading: 'PDF…',

    // Statistics — period switcher
    statsPeriodDay: '1 dag',
    statsPeriodWeek: 'Week',
    statsPeriodMonth: 'Maand',
    statsPeriodQuarter: '3 maanden',

    // Day-of-week abbreviations (index = getDay(): 0=Zo … 6=Za)
    dowLabels: ['Zo', 'Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za'] as unknown as readonly string[],

    // Statistics — summary cards
    statsTotalKm: 'Totaal km',
    statsAvgHourUnit: 'uur gem/dag',
    statsWorkHours: 'Werkuren',
    statsDagstaten: 'Dagstaten',

    // Statistics — chart titles
    statsKmTitle: '🛣 Km gereden',
    statsHoursTitle: '⏱ Werkuren',
    statsActivitiesTitle: '⚡ Activiteiten verdeling',
    statsPauzeTitle: '☕ Pauze naleving (7 dagen)',
    statsDieselTitle: '⛽ Diesel verbruik',
    statsTodayActionsTitle: '📋 Vandaag — acties',

    // Statistics — misc strings
    statsToday: 'vandaag',
    statsNavToday: 'Vandaag',
    statsEuMaxLabel: '9u EU-max',
    statsHoursNote: 'Rode balk = boven EU daglimiet 9 uur',
    statsPauzeNote: 'Groen = ≥ 45 min pauze · Oranje = pauze te kort',
    statsNoData: 'Geen data',
    statsNoKmData: 'Geen km-data voor deze periode',
    statsNoHoursData: 'Geen uren-data voor deze periode',
    statsNoDataTitle: 'Nog geen data beschikbaar',
    statsNoDataHint: 'Maak dagstaten aan om statistieken te zien.',

    // Month abbreviations (index = month: 0=jan … 11=dec)
    monthNamesShort: ['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'] as unknown as readonly string[],

    // Update banner
    updateReady: '✅ Update klaar — herstart om toe te passen',
    updateRestart: 'Herstart',
    updateAvailable: '🔄 Nieuwe update beschikbaar',
    updateDownload: 'Downloaden',

    // Settings saved button
    settingsSavedBtn: '✓ Opgeslagen',

    // Form screen
    formDoneEditing: '✓ Klaar met bewerken',
    formLastAction: 'Laatste actie',
    formDayDone: 'Dag voltooid ✓',
    formHistoryToggle: (n: number) => `Geschiedenis (${n})`,
    sectionKmHint: 'km: automatisch uit acties',

    // Break picker
    breakNone: 'Geen pauze',
    breakCustomPlaceholder: 'Eigen minuten',

    // Odometer input
    odometerPrev: (km: string) => `Vorige: ${km}`,
    odometerSame: '= gelijk aan vorige',
    odometerTooLow: (diff: number) => `${diff} km — moet hoger zijn`,
    odometerTooHigh: (diff: number, max: number) => `+${diff} km — max sprong is ${max}`,

    // History list card actions
    actionMail: 'Mail',

    // Settings — name placeholder
    settingsNaamPlaceholder: 'Voornaam Achternaam',

    // Statistics — diesel stat card label
    statsDieselLabel: 'Diesel',

    // Day-rule guard when editing a past event
    alertStartFirstOnly: 'Start kan alleen de eerste actie van de dag zijn',
    alertStopLastOnly: 'Stop kan alleen de laatste actie van de dag zijn',
  },

  en: {
    appTitle: 'Chatos Transport',
    appSubtitle: 'Daily container log',
    tabNew: 'New',
    tabHistory: 'History',
    tabStats: 'Statistics',
    tabSettings: 'Settings',

    sectionInfo: '📋 Daily log info',
    sectionTrips: '🚛 Events',
    sectionKm: '⛽ Mileage & fluids',
    sectionRemarks: '📝 Remarks',

    fieldDatum: 'Date',
    fieldWeekNr: 'Week No.',
    fieldNaam: 'Driver name',
    fieldKenteken: 'License plate',
    fieldMaut: 'Daily toll total (€)',
    fieldOn: 'ON',
    onJa: 'Yes',
    onNee: 'No',

    fieldBeginKm: 'Start odometer',
    fieldEindKm: 'End odometer',
    fieldTotaalKm: 'Total driven:',
    fieldDiesel: 'Diesel (L)',
    fieldAdBleu: 'Ad Blue (L)',
    fieldOlie: 'Engine oil (L)',

    fieldOpmerkingen: 'Remarks',

    ritLabel: 'Trip',
    fieldPlaatsnaam: 'Location',
    fieldKmStand: 'Odometer',
    fieldAankomst: 'Arrival time',
    fieldVertrek: 'Departure time',
    fieldPauze: 'Break (min)',
    fieldDagTotaal: 'Day total',
    fieldContainerNr: 'Container No.',
    fieldRitNr: 'Trip No.',
    fieldWerkzaamheden: 'Activity',
    fieldCorrectie: 'CAO correction',

    btnAddRow: '+ Add trip',
    btnSave: '💾 Save',
    btnPdf: '📄 Share PDF / Print',
    btnEmail: '✉️ Send by email',

    alertRequired: 'Required',
    alertRequiredMsg: 'Please fill in the driver name.',
    alertSaved: 'Saved',
    alertSavedMsg: 'Daily log saved.',
    alertError: 'Error',
    alertEmailUnavail: 'Email not available',
    alertEmailUnavailMsg: 'No email app configured on this device.',

    alertDiscardCancel: 'Cancel',

    mergeDayTitle: 'Merge daily logs?',
    mergeDayMsg: (datum: string) =>
      `There is already a daily log for ${datum}. The events will be merged into one log.`,
    mergeDayOk: 'Merge',

    draftRestored: 'Draft restored',
    draftRestoredMsg: 'Your previous draft has been restored.',

    historyEmpty: 'No daily logs saved yet.',
    historyEmptyHint: 'Create a new log via the + tab.',
    historyRitten: 'trips',
    historyKmGereden: 'km driven',
    historySearch: 'Search by name, plate...',
    deleteTitle: 'Delete?',
    deleteMsg: 'delete?',
    deleteCancelBtn: 'Cancel',
    deleteConfirmBtn: 'Delete',

    settingsTitle: '⚙️ Settings',
    settingsProfile: 'Driver details',
    settingsNaam: 'Driver name',
    settingsKenteken: 'License plate',
    settingsEmail: 'Default email address',
    settingsEmailHint: 'Daily log will be sent to this address',
    settingsSaved: 'Settings saved',
    settingsSavedMsg: 'Details will be pre-filled in new daily logs.',
    btnSaveSettings: '💾 Save',

    emailSubject: 'Daily log',
    emailBody: (naam: string, datum: string) =>
      `Dear,\n\nPlease find attached the daily log for ${naam} on ${datum}.\n\nKind regards,\n${naam}`,

    pdfDialogTitle: 'Daily Log PDF',

    newEvent: 'New event',
    alertSelectActivity: 'Select an activity',
    alertFillArrival: 'Fill in arrival time',
    alertFillDeparture: 'Fill in departure time',
    containerFormat: '4 letters + 7 digits',
    timeArrShort: 'Arr',
    timeDepShort: 'Dep',
    actStart: 'Start',
    actStop: 'Stop',
    actCouple: 'Couple',
    actDecouple: 'Decouple',
    actPickUp: 'Pick up',
    actDropOff: 'Drop off',
    actLoad: 'Load',
    actUnload: 'Unload',

    // History detail view
    historyDetailNoEvents: 'No events saved.',
    historyDone: '✓ Done',
    weekLabel: 'Week',
    pdfLoading: 'PDF…',

    // Statistics — period switcher
    statsPeriodDay: '1 day',
    statsPeriodWeek: 'Week',
    statsPeriodMonth: 'Month',
    statsPeriodQuarter: '3 months',

    // Day-of-week abbreviations (index = getDay(): 0=Sun … 6=Sat)
    dowLabels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as unknown as readonly string[],

    // Statistics — summary cards
    statsTotalKm: 'Total km',
    statsAvgHourUnit: 'hrs avg/day',
    statsWorkHours: 'Work hours',
    statsDagstaten: 'Work logs',

    // Statistics — chart titles
    statsKmTitle: '🛣 Km driven',
    statsHoursTitle: '⏱ Work hours',
    statsActivitiesTitle: '⚡ Activity breakdown',
    statsPauzeTitle: '☕ Break compliance (7 days)',
    statsDieselTitle: '⛽ Fuel consumption',
    statsTodayActionsTitle: '📋 Today — events',

    // Statistics — misc strings
    statsToday: 'today',
    statsNavToday: 'Today',
    statsEuMaxLabel: '9h EU-max',
    statsHoursNote: 'Red bar = exceeds EU daily limit of 9h',
    statsPauzeNote: 'Green = ≥ 45 min break · Orange = break too short',
    statsNoData: 'No data',
    statsNoKmData: 'No km data for this period',
    statsNoHoursData: 'No hours data for this period',
    statsNoDataTitle: 'No data available yet',
    statsNoDataHint: 'Create work logs to see statistics.',

    // Month abbreviations (index = month: 0=Jan … 11=Dec)
    monthNamesShort: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'] as unknown as readonly string[],

    // Update banner
    updateReady: '✅ Update ready — restart to apply',
    updateRestart: 'Restart',
    updateAvailable: '🔄 New update available',
    updateDownload: 'Download',

    // Settings saved button
    settingsSavedBtn: '✓ Saved',

    // Form screen
    formDoneEditing: '✓ Done editing',
    formLastAction: 'Last action',
    formDayDone: 'Day done ✓',
    formHistoryToggle: (n: number) => `History (${n})`,
    sectionKmHint: 'km: auto from events',

    // Break picker
    breakNone: 'No break',
    breakCustomPlaceholder: 'Custom minutes',

    // Odometer input
    odometerPrev: (km: string) => `Prev: ${km}`,
    odometerSame: '= same as previous',
    odometerTooLow: (diff: number) => `${diff} km — must be higher`,
    odometerTooHigh: (diff: number, max: number) => `+${diff} km — max jump is ${max}`,

    // History list card actions
    actionMail: 'Mail',

    // Settings — name placeholder
    settingsNaamPlaceholder: 'First name Last name',

    // Statistics — diesel stat card label
    statsDieselLabel: 'Diesel',

    // Day-rule guard when editing a past event
    alertStartFirstOnly: 'Start can only be the day\'s first event',
    alertStopLastOnly: 'Stop can only be the day\'s last event',
  },
} as const;

export type T = typeof translations[Lang];

export function getActLabel(act: string, t: T): string {
  switch (act) {
    case 'start':    return t.actStart;
    case 'stop':     return t.actStop;
    case 'couple':   return t.actCouple;
    case 'decouple': return t.actDecouple;
    case 'pick up':  return t.actPickUp;
    case 'drop off': return t.actDropOff;
    case 'load':     return t.actLoad;
    case 'unload':   return t.actUnload;
    default: return act;
  }
}
