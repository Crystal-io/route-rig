export type Lang = 'nl' | 'en';

export const translations = {
  nl: {
    appTitle: 'Chatos Transport',
    appSubtitle: 'Dagstaat container',
    tabNew: 'Nieuw',
    tabHistory: 'Geschiedenis',
    tabStats: 'Statistieken',
    tabSettings: 'Instellingen',
    btnNew: '+ Nieuw',

    sectionInfo: '📋 Dagstaat info',
    sectionTrips: '🚛 Ritten',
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

    fieldOpmerkingen: 'Opmerkingen werknemer',
    fieldOverige: 'Overige correcties en opmerkingen',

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

    alertDiscardTitle: 'Formulier wissen?',
    alertDiscardMsg: 'Het huidige formulier wordt leeggemaakt. Doorgaan?',
    alertDiscardOk: 'Ja, wissen',
    alertDiscardCancel: 'Annuleren',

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
    actPickUp: 'Laden',
    actDropOff: 'Lossen',
  },

  en: {
    appTitle: 'Chatos Transport',
    appSubtitle: 'Daily container log',
    tabNew: 'New',
    tabHistory: 'History',
    tabStats: 'Statistics',
    tabSettings: 'Settings',
    btnNew: '+ New',

    sectionInfo: '📋 Daily log info',
    sectionTrips: '🚛 Trips',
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

    fieldOpmerkingen: 'Employee remarks',
    fieldOverige: 'Other corrections & remarks',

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

    alertDiscardTitle: 'Clear form?',
    alertDiscardMsg: 'The current form will be cleared. Continue?',
    alertDiscardOk: 'Yes, clear',
    alertDiscardCancel: 'Cancel',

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
    default: return act;
  }
}
