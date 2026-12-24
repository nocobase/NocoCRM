import fileUi from '../extensions/nocobase-file-component-ui/locales/de-DE.js';
import type { AppResource } from './en-US.js';
import { crmDeDE } from './crm/de-DE.js';
import { withNotificationConditions } from './crm/notification-conditions.js';
import settingsDeDE from './settings/de-DE.js';
import databaseExplorer from './database-explorer/de-DE.js';

// The pages in de-DE: the template's copy (./system/) and the CRM's own
// (./crm/de-DE.ts), with the same keys as ./en-US.ts. The template ships no
// de-DE, so its copy is translated here; a template upgrade that adds keys
// fails the type check until they are translated.
const deDE: AppResource = {
  ...fileUi,
  'auth.passwordResetSuccess':
    'Ihr Passwort wurde zurückgesetzt. Melden Sie sich mit Ihrem neuen Passwort an.',
  'auth.requestNewResetLink': 'Neuen Link zum Zurücksetzen anfordern',
  'network.offline': 'Sie sind offline. Prüfen Sie Ihre Netzwerkverbindung.',
  'network.unstable':
    'Die Netzwerkverbindung ist instabil, Seiten werden vorübergehend nicht automatisch aktualisiert. Verbindung wird wiederhergestellt …',
  'network.retry': 'Jetzt erneut versuchen',
  'network.showMore': 'Vollständigen Hinweis anzeigen',
  'network.showLess': 'Weniger anzeigen',
  'navigation.contentFailed': 'Diese Navigation kann nicht geladen werden.',
  // The template's Database Explorer copy, translated in ./database-explorer/.
  databaseExplorer,
  taskProgress: {
    queued: 'Wartet auf den Start',
    running: 'Läuft',
    completed: 'Abgeschlossen',
    failed: 'Fehlgeschlagen',
    canceled: 'Abgebrochen',
    count: '{{processed}} von {{total}}',
    processed: '{{processed}} verarbeitet',
    background: 'Es läuft weiter, wenn Sie diese Seite verlassen.',
  },
  pendingFeedback: {
    working: 'Wird bearbeitet…',
    longWait: 'Das dauert länger als gewöhnlich. Sie können weiter warten.',
  },
  listFeedback: {
    loading: 'Wird geladen',
    empty: 'Noch keine Daten',
    noResults: 'Keine Ergebnisse',
    forbidden: 'Zugriff verweigert',
    unauthenticated: 'Sitzung abgelaufen',
    failed: 'Liste konnte nicht geladen werden',
    refreshFailed:
      'Aktualisierung fehlgeschlagen; frühere Daten werden angezeigt',
    retry: 'Erneut versuchen',
    retrying: 'Wird erneut versucht…',
    clear: 'Filter zurücksetzen',
    signIn: 'Anmelden',
  },
  formFeedback: {
    required: 'Füllen Sie dieses Feld aus.',
    invalidValue: 'Prüfen Sie diesen Wert.',
    field:
      'Dieser Wert wurde abgelehnt. Prüfen Sie ihn und versuchen Sie es erneut.',
    invalid: 'Prüfen Sie die markierten Felder und versuchen Sie es erneut.',
    failed:
      'Speichern nicht möglich. Ihre Eingaben bleiben erhalten. Versuchen Sie es erneut.',
    network:
      'Keine Verbindung möglich. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut. Ihre Eingaben bleiben erhalten.',
    denied:
      'Mit Ihrem aktuellen Zugriff können Sie dieses Formular nicht senden. Ihre Eingaben bleiben erhalten.',
  },
  'deviceApproval.title': 'Gerät autorisieren',
  'deviceApproval.description':
    'Eine Befehlszeile oder ein anderes Gerät möchte sich in Ihrem Namen anmelden. Genehmigen Sie dies nur, wenn Sie die Anmeldung selbst gestartet haben.',
  'deviceApproval.enterCode': 'Geben Sie den Code ein, den Ihr Gerät anzeigt.',
  'deviceApproval.codeLabel': 'Code',
  'deviceApproval.continue': 'Weiter',
  'deviceApproval.checking': 'Code wird geprüft…',
  'deviceApproval.confirm':
    'Prüfen Sie, ob dieser Code mit dem auf Ihrem Gerät angezeigten übereinstimmt.',
  'deviceApproval.client': 'Angefordert von {{client}}',
  'deviceApproval.approve': 'Genehmigen',
  'deviceApproval.approving': 'Wird genehmigt…',
  'deviceApproval.deny': 'Ablehnen',
  'deviceApproval.denying': 'Wird abgelehnt…',
  'deviceApproval.approved':
    'Gerät genehmigt. Kehren Sie zum Terminal zurück, um fortzufahren; Sie können diese Seite schließen.',
  'deviceApproval.denied':
    'Anfrage abgelehnt. Das Gerät wurde nicht angemeldet; Sie können diese Seite schließen.',
  'deviceApproval.expired':
    'Dieser Code ist abgelaufen. Starten Sie die Anmeldung auf Ihrem Gerät erneut.',
  'deviceApproval.invalid':
    'Dieser Code ist ungültig. Vergleichen Sie ihn mit Ihrem Gerät und versuchen Sie es erneut.',
  'deviceApproval.notYours':
    'Dieser Code wird bereits von einem anderen Konto genehmigt.',
  'deviceApproval.error': 'Etwas ist schiefgelaufen. Versuchen Sie es erneut.',
  'deviceApproval.retry': 'Erneut versuchen',
  'deviceApproval.otherCode': 'Anderen Code eingeben',
  'auth.welcome': 'Willkommen zurück',
  'auth.loginDescription':
    'Melden Sie sich mit Benutzername oder E-Mail und Passwort an.',
  'auth.registerTitle': 'Konto erstellen',
  'auth.registerDescription': 'Erstellen Sie ein Konto, um loszulegen.',
  'auth.registrationAccepted': 'Registrierungsanfrage gesendet',
  'auth.registrationGuidance':
    'Versuchen Sie, sich mit dem gesendeten Benutzernamen und Passwort anzumelden. Gibt es für diese E-Mail-Adresse bereits ein Konto, werden die neuen Angaben nicht übernommen. Melden Sie sich mit Ihrem ursprünglichen Konto an oder setzen Sie Ihr Passwort zurück. Folgen Sie vor der Anmeldung allen Bestätigungsanweisungen der Anwendung.',
  'auth.forgotTitle': 'Passwort vergessen',
  'auth.forgotDescription':
    'Geben Sie Ihre E-Mail-Adresse ein. Falls das Konto existiert, senden wir einen Link zum Zurücksetzen.',
  'auth.passwordResetUnavailable':
    'Das Zurücksetzen des Passworts durch Benutzer ist nicht aktiviert. Wenden Sie sich an einen Administrator, um Ihr Passwort zurückzusetzen.',
  'auth.capabilityLoadFailed':
    'Es konnte nicht geprüft werden, ob das Zurücksetzen des Passworts verfügbar ist.',
  'auth.retry': 'Erneut versuchen',
  'auth.loading': 'Wird geladen',
  'auth.resetDescription': 'Wählen Sie ein neues Passwort für Ihr Konto.',
  'auth.resetTitle': 'Passwort zurücksetzen',
  'auth.identifier': 'Benutzername oder E-Mail',
  'auth.password': 'Passwort',
  'auth.signIn': 'Anmelden',
  'auth.signingIn': 'Anmeldung läuft…',
  'auth.hidePassword': 'Passwort ausblenden',
  'auth.showPassword': 'Passwort anzeigen',
  'auth.forgotLink': 'Passwort vergessen?',
  'auth.noAccount': 'Noch kein Konto?',
  'auth.signUp': 'Registrieren',
  'auth.createAccount': 'Konto erstellen',
  'auth.creatingAccount': 'Konto wird erstellt…',
  'auth.name': 'Name',
  'auth.username': 'Benutzername',
  'auth.email': 'E-Mail',
  'auth.confirmPassword': 'Passwort bestätigen',
  'auth.existingAccount': 'Sie haben bereits ein Konto?',
  'auth.passwordMismatch': 'Die Passwörter stimmen nicht überein.',
  'auth.resetting': 'Wird zurückgesetzt…',
  'auth.newPassword': 'Neues Passwort',
  'auth.confirmNewPassword': 'Neues Passwort bestätigen',
  'auth.invalidResetLink':
    'Dieser Link zum Zurücksetzen des Passworts ist ungültig oder abgelaufen.',
  'auth.backToSignIn': 'Zurück zur Anmeldung',
  'auth.sendResetLink': 'Link zum Zurücksetzen senden',
  'auth.sending': 'Wird gesendet…',
  'auth.resetSent':
    'Falls das Konto existiert, wurde ein Link zum Zurücksetzen gesendet.',
  'auth.rememberPassword': 'Passwort wieder eingefallen?',
  'auth.methods': 'Anmeldemethoden',
  'auth.or': 'Oder weiter mit',
  'auth.continueWith': 'Weiter mit {provider}',
  'auth.about': 'Über diese Anwendung',
  'auth.platform': 'KI-native Anwendungsplattform',
  // The template's brand line (its zh-CN keeps it in English too).
  'auth.marketingTitleFirst': 'AI + NocoBase',
  'auth.marketingTitleSecond': 'Build reliable business systems',
  'auth.marketingDescription':
    'Geben Sie der KI ein flexibles Frontend-Framework, um jedes Erlebnis zu gestalten, während NocoBase die Daten, Berechtigungen und Governance darunter absichert.',
  'auth.frontend': 'KI-natives Frontend',
  'auth.frontendDescription':
    'Oberflächen frei auf einem flexiblen Framework gestalten.',
  'auth.foundation': 'NocoBase-Fundament',
  'auth.foundationDescription':
    'Zuverlässige Daten, Zugriffskontrolle und Governance.',
  'auth.extensible': 'Erweiterbar',
  'auth.extensibleDescription':
    'Anpassen über Konfiguration, Erweiterungspunkte, Plugins oder das Übernehmen einzelner Quelldateien.',
  'auth.marketingFooter': 'Freiheit oben. Verlässlichkeit unten.',
  'status.loading': 'Wird geladen',
  'status.loadingPage': 'Seite wird geladen',
  'status.denied': 'Zugriff verweigert',
  'status.pageFailed': 'Seite konnte nicht geladen werden',
  'status.retry': 'Erneut versuchen',
  'status.refreshing': 'Wird aktualisiert',
  'status.reloadPage': 'Seite neu laden',
  'status.retryFailedDescription':
    'Sie konnte weiterhin nicht geladen werden. Ein Neuladen der ganzen Seite kann helfen; nicht gespeicherte Änderungen auf dieser Seite gehen dabei möglicherweise verloren.',
  'navigation.brandHome': 'NocoCRM-Startseite',
  'routeOverlay.close': 'Schließen',
  'routeOverlay.discardTitle': 'Änderungen verwerfen?',
  'routeOverlay.discardDescription':
    'Ihre Änderungen wurden nicht gespeichert und gehen verloren.',
  'routeOverlay.keepEditing': 'Weiter bearbeiten',
  'routeOverlay.discard': 'Verwerfen',
  'status.deniedDescription': 'Sie haben keine Berechtigung für {{label}}.',
  'status.deniedPage': 'Sie haben keine Berechtigung für diese Seite.',
  'status.routeFailedDescription':
    'Route {{label}} aus {{packageName}} konnte nicht geladen werden.',
  // The template's brand line, which its own zh-CN keeps in English too.
  shell: {
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'Build with AI. Build on NocoBase.',
    basedOnTemplate: 'Basiert auf der Vorlage {{name}} v{{version}}',
  },
  appearance: {
    saveFailed:
      'Ihre Einstellung konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.',
    title: 'Darstellung',
    mode: 'Farbmodus',
    preset: 'Design',
    light: 'Hell',
    dark: 'Dunkel',
    system: 'System',
    themes: {
      default: 'Großzügig',
      compact: 'Kompakt',
    },
  },
  app: {
    title: 'NocoCRM',
  },
  actions: {
    close: 'Schließen',
    done: 'Fertig',
    save: 'Speichern',
    cancel: 'Abbrechen',
    confirm: 'Bestätigen',
    language: 'Sprache',
  },
  notices: {
    serverLocaleFallback:
      'Der Server unterstützt diese Sprache nicht, daher werden Servermeldungen auf Englisch angezeigt.',
    languageChangeFailed:
      'Die Sprache konnte nicht geändert werden. Bitte versuchen Sie es erneut.',
  },
  account: {
    signOutFailed: 'Abmelden nicht möglich. Bitte versuchen Sie es erneut.',
    openMenu: 'Kontomenü öffnen',
    fallback: 'Konto',
    signOut: 'Abmelden',
    signingOut: 'Wird abgemeldet…',
  },
  listToolbar: {
    filters: 'Filter',
    filtersApplied: 'Filter ({{count}} aktiv)',
    removeFilter: 'Filter {{name}} entfernen',
    clear: 'Filter zurücksetzen',
    keyword: 'Stichwort',
    noMatches: 'Keine Treffer',
    searchPeople: 'Personen suchen',
  },
  navigation: {
    home: 'Übersicht',
    resources: 'Ressourcen',
    open: 'Navigation öffnen',
    close: 'Navigation schließen',
    expand: 'Navigation ausklappen',
    collapse: 'Navigation einklappen',
    toggle: 'Navigation aus- oder einklappen',
    label: 'Anwendungsnavigation',
    description: 'Zu einer Seite dieser Anwendung wechseln.',
    breadcrumb: 'Brotkrumennavigation',
    breadcrumbMore: 'Zwischenebenen anzeigen',
    back: 'Zurück',
    backTo: 'Zurück zu {{label}}',
    moreActions: 'Weitere Aktionen',
  },
  dataTable: {
    noResults: 'Keine Ergebnisse.',
    sortAscending: 'Aufsteigend',
    sortDescending: 'Absteigend',
    sort: 'Sortieren',
    sortBy: 'Sortieren nach',
    filters: 'Filter',
    filtersApplied: 'Filter ({{count}})',
    selectPage: 'Alle auf dieser Seite auswählen',
    hideColumn: 'Ausblenden',
    view: 'Ansicht',
    toggleColumns: 'Spalten ein-/ausblenden',
    selectedCount: '{{selected}} von {{total}} Zeile(n) ausgewählt.',
    rowsPerPage: 'Zeilen pro Seite',
    pageOf: 'Seite {{page}} von {{pageCount}}',
    firstPage: 'Zur ersten Seite',
    previousPage: 'Zur vorherigen Seite',
    nextPage: 'Zur nächsten Seite',
    lastPage: 'Zur letzten Seite',
  },
  datePicker: {
    placeholder: 'Datum auswählen',
    rangePlaceholder: 'Zeitraum auswählen',
    clear: 'Löschen',
  },
  flowDiagram: {
    controls: 'Diagrammsteuerung',
    fitView: 'Einpassen',
    fullscreen: 'Vollbild',
    exitFullscreen: 'Vollbild beenden',
    escapeHint: 'Zum Beenden Esc drücken',
    leavesTo: 'Führt zu',
    arrivesFrom: 'Kommt von',
    otherRoutes: 'Weitere Wege',
    minimap: 'Diagrammübersicht',
    configure: 'Konfigurieren',
    overview: 'Diagrammübersicht',
    actualSize: 'Originalgröße',
    states: 'Zustände',
    transitions: 'Übergänge',
    configurable: 'Parameter',
    current: 'Aktuell',
    visited: 'Durchlaufen',
    initial: 'Anfang',
    final: 'Ende',
    state: 'Zustand',
    zoomOut: 'Verkleinern',
    zoomIn: 'Vergrößern',
    fit: 'Einpassen',
    empty: 'Keine Zustände vorhanden.',
    loading: 'Diagramm wird angeordnet…',
    failed: 'Dieses Diagramm kann nicht angeordnet werden.',
    nodeHelp:
      'Drücken Sie die Eingabe- oder Leertaste, um einen Zustand auszuwählen.',
    edgeHelp:
      'Drücken Sie die Eingabe- oder Leertaste, um einen Übergang auszuwählen.',
  },
  loginActivity: {
    heading: 'Vom ersten Lead bis zum unterschriebenen Abschluss.',
    description:
      'Ihr KI-Vertriebsteam fasst bei jedem Lead und jeder Verkaufschance nach, bereitet jedes Meeting und jede Genehmigung vor – und Sie entscheiden.',
    phases: {
      lead: 'Lead',
      deal: 'Verkaufschance',
      won: 'Abgeschlossen',
    },
    participants: {
      rep: 'Sophie Bennett',
      leadAgent: 'KI-Nachfassen (Lead)',
      prepAgent: 'KI-Aufgabenvorbereitung',
      dealAgent: 'KI-Nachfassen (Verkaufschance)',
      approvalAgent: 'KI-Genehmigungsprüfung',
      manager: 'Daniel Brooks',
      customer: 'Emma Walsh',
    },
    capabilities: {
      capture: 'KI-Erfassung',
      followUp: 'KI-Nachfassen',
      pipeline: 'Pipeline',
      prep: 'Aufgabenvorbereitung',
      mail: 'E-Mail',
      approval: 'Genehmigungen',
    },
    timeline: 'Verlauf',
    lead: {
      kind: 'Lead',
      title: 'Emma Walsh / Northwind Logistics',
      need: 'Flottendisposition, 200 Lkw · aus einer E-Mail',
      grade: 'Bewertung A',
    },
    deal: {
      kind: 'Verkaufschance',
      title: 'Flottendispositionsplattform (Enterprise)',
      company: 'Northwind Logistics',
      amount: '48.000 $',
      owner: 'Sophie Bennett',
      won: 'Gewonnen',
    },
    leadStatuses: {
      new: 'Neu',
      working: 'In Bearbeitung',
      converted: 'Konvertiert',
    },
    stages: {
      qualification: 'Qualifizierung',
      proposal: 'Angebot',
      negotiation: 'Verhandlung',
      won: 'Gewonnen',
    },
    steps: {
      captured: {
        who: 'KI',
        what: 'hat den Lead aus einer E-Mail erfasst',
      },
      leadFollowUp: {
        who: 'KI-Nachfassen',
        what: 'Bewertung A, heute um 15 Uhr anrufen',
      },
      converted: {
        who: 'Sophie Bennett',
        what: 'hat den Lead in eine Verkaufschance konvertiert',
      },
      prepared: {
        who: 'KI',
        what: 'hat die Demo für morgen mit den eigenen Routen des Kunden vorbereitet',
      },
      replied: {
        who: 'Emma Walsh',
        what: 'Könnten wir 60 Tage nach Rechnungsstellung zahlen?',
      },
      dealFollowUp: {
        who: 'KI-Nachfassen',
        what: 'weiter zur Verhandlung; 60 Tage brauchen eine Genehmigung',
      },
      reviewed: {
        who: 'KI-Prüfung',
        what: 'unter Auflagen genehmigen',
      },
      approved: {
        who: 'Daniel Brooks',
        what: 'hat das Zahlungsziel von 60 Tagen genehmigt',
      },
      won: {
        who: 'Sophie Bennett',
        what: 'der unterschriebene Vertrag ist zurück',
      },
    },
  },
  // The template's Settings copy, translated in ./settings/.
  settings: {
    ...settingsDeDE,
    // The CRM's own settings category (client/pages/settings/routes.ts);
    // the built-in ones are titled by @nocobase/app-client.
    categories: { business: 'Geschäftskonfiguration' },
    // The Users list's description (the list is a copy ejected from the Users plugin,
    // client/overrides/@nocobase/app-plugin-users/pages/users/users.tsx, its other
    // wording the plugin's): it says what a new account starts with.
    usersDescription: 'Konten, Zugriff und aktive Sitzungen verwalten.',
  },
  // Application change: the Agents plugin's panel greets with the Chat Agent's name, a model's; the CRM's assistant has
  // a name of its own (crm.agentPreset.agentName).
  overrides: {
    '@nocobase/app-plugin-agents': {
      chat: { emptyTitle: 'Was kann der Vertriebsexperte für Sie tun?' },
    },
  },
  // Each notification's conditions as one sentence (./crm/notification-conditions.ts).
  crm: withNotificationConditions(crmDeDE),
};

export default deDE;
